/**
 * Browser side of "Play together": one WebSocket to the Railway server, with automatic reconnect.
 *
 * It holds the latest room snapshot the server sent and tells listeners when it changes. Board
 * actions are sent with a running number (`seq`), so the screen can show a move at once and fall
 * back to the server's board when the server disagrees. It never touches storage directly (the
 * seat goes through `multiplayer-seat-repository`).
 */
import type { Move } from "../../game/engine";
import {
  parseServerMessage,
  type ClientMessage,
  type ErrorCode,
  type RoomSettings,
  type RoomSnapshot,
} from "../../game/multiplayer/protocol";
import { multiplayerSeatRepository } from "../../storage/multiplayer-seat-repository";

/** Connection status shown to the player. */
export type ConnectionStatus = "connecting" | "open" | "reconnecting" | "offline";

/** Why the player is no longer in a room. */
export type ClosedReason = "left" | "removed" | "expired" | "shutdown" | "host-closed" | "you-closed";

/** Everything the screens need from the connection. */
export interface RoomClientState {
  status: ConnectionStatus;
  /** Latest room snapshot, while the player holds a seat. */
  room?: RoomSnapshot;
  /** The player's own id in the room. */
  playerId?: string;
  /** Last refusal from the server (cleared on the next successful change). */
  error?: ErrorCode;
  /** Set once the player is out of the room. */
  closed?: ClosedReason;
  /** Server clock minus this browser's clock, so timers agree across devices. */
  clockOffset: number;
  /** A saved seat could not be taken back (the room closed while the player was away). */
  resumeFailed?: boolean;
}

/** A live co-op drag from another player. */
export interface RemoteDrag {
  playerId: string;
  vehicleId: string;
  at: number;
}

/** Delay before each reconnect attempt, in ms; the last value repeats. */
const BACKOFF_MS = [500, 1_000, 2_000, 4_000, 8_000];
/** App-level ping: keeps idle proxies from dropping the socket and measures the round trip shown as ping. */
const PING_MS = 5_000;

/** One connection to the multiplayer server. */
export class RoomClient {
  private readonly url: string;
  private socket: WebSocket | undefined;
  private state: RoomClientState = { status: "connecting", clockOffset: 0 };
  private readonly listeners = new Set<(state: RoomClientState) => void>();
  private readonly dragListeners = new Set<(drag: RemoteDrag) => void>();
  /** Messages waiting for the socket to open. */
  private queue: string[] = [];
  private attempt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  private disposed = false;
  private seq = 0;
  /** This player (the host) asked to close the room. */
  private closing = false;
  /** When the last ping left, to time its pong. */
  private pingSentAt: number | undefined;
  /** Last measured round trip, reported with the next ping. */
  private rtt: number | undefined;

  /**
   * @param url - WebSocket address of the server (`wss://…/ws`).
   */
  constructor(url: string) {
    this.url = url;
    this.connect();
  }

  /**
   * Current state.
   *
   * @returns The state.
   */
  getState(): RoomClientState {
    return this.state;
  }

  /**
   * Listens for state changes.
   *
   * @param listener - Called with every new state.
   * @returns A function that stops listening.
   */
  subscribe(listener: (state: RoomClientState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Listens for other players' live drags (co-op).
   *
   * @param listener - Called for each drag update.
   * @returns A function that stops listening.
   */
  onDrag(listener: (drag: RemoteDrag) => void): () => void {
    this.dragListeners.add(listener);
    return () => this.dragListeners.delete(listener);
  }

  /** The seat this tab holds, if any (to resume a room after a reload). */
  get hasSeat(): boolean {
    return multiplayerSeatRepository.loadSeat() !== undefined;
  }

  /**
   * Opens a new room.
   *
   * @param name - Nickname.
   */
  create(name: string): void {
    this.update({ error: undefined, closed: undefined });
    this.send({ type: "create", name });
  }

  /**
   * Joins a room.
   *
   * @param code - Room code.
   * @param name - Nickname.
   */
  join(code: string, name: string): void {
    this.update({ error: undefined, closed: undefined });
    this.send({ type: "join", code, name });
  }

  /** Host: closes the room for everyone. The guests are told the host closed it. */
  close(): void {
    this.closing = true;
    this.send({ type: "close" });
  }

  /** Leaves the room for good. */
  leave(): void {
    this.send({ type: "leave" });
    multiplayerSeatRepository.clearSeat();
    multiplayerSeatRepository.clearInvite();
    this.update({ room: undefined, playerId: undefined, closed: "left" });
  }

  /**
   * Host: changes the settings.
   *
   * @param settings - New settings.
   */
  setSettings(settings: RoomSettings): void {
    this.send({ type: "settings", settings });
  }

  /**
   * Host: removes a player.
   *
   * @param playerId - Who.
   */
  kick(playerId: string): void {
    this.send({ type: "kick", playerId });
  }

  /** Host: starts the match. */
  start(): void {
    this.send({ type: "start" });
  }

  /** Host: ends the match early. */
  end(): void {
    this.send({ type: "end" });
  }

  /** Host: back to the lobby after a match. */
  again(): void {
    this.send({ type: "again" });
  }

  /**
   * Sends a board action and returns its number.
   *
   * @param action - Move, undo, redo or restart.
   * @returns The action's `seq`.
   */
  act(action: { type: "move"; move: Move } | { type: "undo" } | { type: "redo" } | { type: "restart" }): number {
    this.seq += 1;
    this.send({ ...action, seq: this.seq } as ClientMessage);
    return this.seq;
  }

  /** Asks for a hint (VS: spends one; co-op: opens a vote). */
  hint(): void {
    this.send({ type: "hint" });
  }

  /**
   * Answers the open co-op vote.
   *
   * @param voteId - Which vote.
   * @param yes - The answer.
   */
  vote(voteId: number, yes: boolean): void {
    this.send({ type: "vote", voteId, yes });
  }

  /**
   * Co-op: presses a car (asks for its lock).
   *
   * @param vehicleId - The car.
   */
  grab(vehicleId: string): void {
    this.send({ type: "grab", vehicleId });
  }

  /**
   * Co-op: reports where the held car is being dragged.
   *
   * @param vehicleId - The car.
   * @param at - Row or column along its lane (fractional).
   */
  drag(vehicleId: string, at: number): void {
    // Only over an open socket: a stale drag queued for later would be meaningless.
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify({ type: "drag", vehicleId, at }));
  }

  /**
   * Co-op: tells the others which car this player has selected.
   *
   * @param vehicleId - The selected car, or `null` for none.
   */
  focus(vehicleId: string | null): void {
    this.send({ type: "focus", vehicleId });
  }

  /**
   * Co-op: lets go of a car.
   *
   * @param vehicleId - The car.
   */
  release(vehicleId: string): void {
    this.send({ type: "release", vehicleId });
  }

  /** Clears the last error shown. */
  clearError(): void {
    this.update({ error: undefined });
  }

  /** Closes the connection for good (the screen unmounted). The seat stays saved for a return. */
  dispose(): void {
    this.disposed = true;
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    this.socket?.close();
    this.listeners.clear();
    this.dragListeners.clear();
  }

  // ------------------------------------------------------------ internals

  /** Opens the socket and wires its events. */
  private connect(): void {
    if (this.disposed) return;
    let socket: WebSocket;
    try {
      socket = new WebSocket(this.url);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.socket = socket;
    socket.addEventListener("open", () => {
      this.attempt = 0;
      this.update({ status: "open" });
      // A seat from before the drop (or a reload) is taken back first, before anything queued.
      const seat = multiplayerSeatRepository.loadSeat();
      if (seat) socket.send(JSON.stringify({ type: "resume", ...seat }));
      for (const text of this.queue) socket.send(text);
      this.queue = [];
      clearInterval(this.pingTimer);
      this.ping();
      this.pingTimer = setInterval(() => this.ping(), PING_MS);
    });
    socket.addEventListener("message", (event) => {
      if (typeof event.data === "string") this.receive(event.data);
    });
    socket.addEventListener("close", () => {
      clearInterval(this.pingTimer);
      if (this.socket !== socket) return;
      this.socket = undefined;
      if (this.disposed) return;
      this.scheduleRetry();
    });
  }

  /** Sends a keep-alive with the last measured round trip, and times its answer. */
  private ping(): void {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    this.pingSentAt = performance.now();
    this.socket.send(JSON.stringify({ type: "ping", ...(this.rtt !== undefined ? { rtt: Math.round(this.rtt) } : {}) }));
  }

  /** Tries again after a growing pause. */
  private scheduleRetry(): void {
    this.update({ status: this.attempt >= 3 ? "offline" : "reconnecting" });
    const delay = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)]!;
    this.attempt += 1;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.connect(), delay);
  }

  /**
   * Handles one frame from the server.
   *
   * @param raw - Frame text.
   */
  private receive(raw: string): void {
    const message = parseServerMessage(raw);
    if (!message) return;
    switch (message.type) {
      case "welcome":
        multiplayerSeatRepository.saveSeat({ code: message.code, playerId: message.playerId, token: message.token });
        // The invite (if any) has been used: it is now a seat.
        multiplayerSeatRepository.clearInvite();
        this.update({ playerId: message.playerId, closed: undefined, error: undefined });
        return;
      case "room":
        this.update({
          room: message.room,
          playerId: message.room.self?.playerId ?? this.state.playerId,
          clockOffset: message.room.now - Date.now(),
        });
        return;
      case "error":
        // A seat that no longer exists (the room closed while away) is forgotten quietly.
        if (message.code === "no-room" && multiplayerSeatRepository.loadSeat() && !this.state.room) {
          multiplayerSeatRepository.clearSeat();
          this.update({ resumeFailed: true });
          return;
        }
        this.update({ error: message.code });
        return;
      case "closed":
        multiplayerSeatRepository.clearSeat();
        multiplayerSeatRepository.clearInvite();
        // The host who closed the room is told it in their own words, not as if someone else did.
        this.update({ room: undefined, playerId: undefined, closed: this.closing && message.reason === "host-closed" ? "you-closed" : message.reason });
        this.closing = false;
        return;
      case "drag":
        for (const listener of this.dragListeners) listener(message);
        return;
      case "pong":
        if (this.pingSentAt !== undefined) {
          this.rtt = performance.now() - this.pingSentAt;
          this.pingSentAt = undefined;
        }
        return;
    }
  }

  /**
   * Sends a message now, or once the socket opens.
   *
   * @param message - The message.
   */
  private send(message: ClientMessage): void {
    const text = JSON.stringify(message);
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(text);
    else if (message.type !== "ping") this.queue.push(text);
  }

  /**
   * Merges a change into the state and tells the listeners.
   *
   * @param patch - Changed fields.
   */
  private update(patch: Partial<RoomClientState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener(this.state);
  }
}

/**
 * Reads the server address from the build settings.
 *
 * @returns The WebSocket URL, or `undefined` when this build has no multiplayer server.
 */
export function getMultiplayerUrl(): string | undefined {
  const url = (import.meta.env.VITE_MULTIPLAYER_URL as string | undefined)?.trim();
  return url ? url : undefined;
}
