/**
 * The multiplayer hub: keeps the rooms, routes each browser message to its room and sends every
 * player a fresh snapshot after a change. It knows nothing about WebSockets (a {@link Peer} is just
 * "something that can send text"), so it is tested with fake connections.
 *
 * Nothing is stored on disk and nothing is logged about players: rooms, nicknames and network
 * addresses live only in this process's memory and disappear with it.
 */
import type { Move } from "../src/game/engine";
import { Room, type HintJob, type RoomDeps } from "../src/game/multiplayer/room-core";
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  parseClientMessage,
  type ClientMessage,
  type ErrorCode,
  type ServerMessage,
} from "../src/game/multiplayer/protocol";
import { AddressCounter, TokenBucket } from "./limits";

/** One browser connection, as the hub sees it. */
export interface Peer {
  /** Network address (memory only; used for the rooms-per-address limit). */
  readonly address: string;
  send(text: string): void;
  /** Closes the connection. */
  close(): void;
  /** Set by the hub once the peer holds a seat. */
  seat?: { code: string; playerId: string };
  /** Set by the hub when the peer connects. */
  bucket?: TokenBucket;
}

/** What the hub needs from outside. */
export interface HubOptions {
  now(): number;
  /** Random number in [0, 1) used for room codes. */
  random(): number;
  /** Builds the dependencies of a new room. */
  roomDeps(): RoomDeps;
  /** Works out the first move of a shortest solution, or `null`. */
  solveHint(job: HintJob): Promise<Move | null>;
  /** Most rooms on the server at once. */
  maxRooms: number;
  /** Most rooms one address may have open. */
  maxRoomsPerAddress: number;
}

/** Burst and sustained rate of messages per connection (a live drag sends about 15 a second). */
const BUCKET_CAPACITY = 60;
const BUCKET_PER_SECOND = 40;

/** Routes messages between browsers and rooms. */
export class Hub {
  private readonly options: HubOptions;
  private readonly rooms = new Map<string, Room>();
  /** Open connections per room, keyed by player id. */
  private readonly peers = new Map<string, Map<string, Peer>>();
  /** Address that created each room, for the per-address limit. */
  private readonly owners = new Map<string, string>();
  private readonly roomsPerAddress: AddressCounter;
  /** Rooms with a change not yet sent; flushed once per turn of the event loop. */
  private readonly dirty = new Set<string>();
  private flushQueued = false;

  /**
   * @param options - See {@link HubOptions}.
   */
  constructor(options: HubOptions) {
    this.options = options;
    this.roomsPerAddress = new AddressCounter(options.maxRoomsPerAddress);
  }

  /** Number of open rooms (for the health check). */
  get roomCount(): number {
    return this.rooms.size;
  }

  /**
   * Registers a new connection.
   *
   * @param peer - The connection.
   */
  open(peer: Peer): void {
    peer.bucket = new TokenBucket(BUCKET_CAPACITY, BUCKET_PER_SECOND, this.options.now());
  }

  /**
   * Handles one frame from a browser.
   *
   * @param peer - Who sent it.
   * @param raw - Frame text.
   */
  message(peer: Peer, raw: string): void {
    const now = this.options.now();
    if (peer.bucket && !peer.bucket.take(now)) {
      this.send(peer, { type: "error", code: "rate-limited" });
      return;
    }
    const message = parseClientMessage(raw);
    if (!message) {
      this.send(peer, { type: "error", code: "bad-message" });
      return;
    }
    this.route(peer, message, now);
  }

  /**
   * Handles a closed connection: the player keeps their seat for the grace period.
   *
   * @param peer - The connection that closed.
   */
  close(peer: Peer): void {
    const seat = peer.seat;
    if (!seat) return;
    const peers = this.peers.get(seat.code);
    // Only the player's current connection counts (a reconnect may already have replaced it).
    if (peers?.get(seat.playerId) !== peer) return;
    peers.delete(seat.playerId);
    this.rooms.get(seat.code)?.disconnect(seat.playerId, this.options.now());
    this.markDirty(seat.code);
  }

  /** Moves time forward in every room and forgets rooms that are over. */
  tick(): void {
    const now = this.options.now();
    for (const [code, room] of this.rooms) {
      if (room.tick(now)) this.markDirty(code);
      this.runJobs(code, room);
      if (room.isExpired(now)) this.closeRoom(code, "expired");
    }
  }

  /** Tells every player the server is going away (deploy or restart). */
  shutdown(): void {
    for (const code of [...this.rooms.keys()]) this.closeRoom(code, "shutdown");
  }

  // ------------------------------------------------------------ routing

  /**
   * Dispatches a valid message.
   *
   * @param peer - Sender.
   * @param message - The message.
   * @param now - Server time.
   */
  private route(peer: Peer, message: ClientMessage, now: number): void {
    switch (message.type) {
      case "ping": {
        this.send(peer, { type: "pong" });
        const seat = peer.seat;
        const room = seat ? this.rooms.get(seat.code) : undefined;
        if (seat && room && message.rtt !== undefined && room.setPing(seat.playerId, message.rtt)) this.markDirty(seat.code);
        return;
      }
      case "create":
        this.create(peer, message.name, now);
        return;
      case "join":
        this.join(peer, message.code, message.name, now);
        return;
      case "resume":
        this.resume(peer, message.code, message.playerId, message.token, now);
        return;
      default:
        break;
    }
    const seat = peer.seat;
    const room = seat ? this.rooms.get(seat.code) : undefined;
    if (!seat || !room || !room.has(seat.playerId)) {
      this.send(peer, { type: "error", code: "no-room" });
      return;
    }
    const { playerId, code } = seat;
    switch (message.type) {
      case "leave":
        room.leave(playerId, now);
        this.detach(peer, "left");
        break;
      case "settings":
        this.answer(peer, room.updateSettings(playerId, message.settings, now));
        break;
      case "kick": {
        const outcome = room.kick(playerId, message.playerId, now);
        this.answer(peer, outcome);
        const target = this.peers.get(code)?.get(message.playerId);
        if (outcome.ok && target) this.detach(target, "removed");
        break;
      }
      case "start":
        this.answer(peer, room.start(playerId, now));
        break;
      case "end":
        this.answer(peer, room.end(playerId, now));
        break;
      case "close": {
        // The host closes the room: everyone, the host included, is sent out and the room is forgotten.
        const outcome = room.close(playerId);
        if (outcome.ok) this.closeRoom(code, "host-closed");
        else this.answer(peer, outcome);
        return;
      }
      case "again":
        this.answer(peer, room.again(playerId, now));
        break;
      case "move":
        room.act(playerId, message.seq, { type: "move", move: message.move }, now);
        break;
      case "undo":
      case "redo":
      case "restart": {
        const outcome = room.act(playerId, message.seq, { type: message.type }, now);
        if (!outcome.ok && outcome.code === "vote-open") this.answer(peer, outcome);
        break;
      }
      case "hint":
        this.answer(peer, room.requestHint(playerId, now));
        break;
      case "vote":
        room.vote(playerId, message.voteId, message.yes, now);
        break;
      case "grab":
        room.grab(playerId, message.vehicleId, now);
        break;
      case "drag":
        // A live drag is relayed straight to the others and not stored; the snapshot is not resent.
        if (room.drag(playerId, message.vehicleId, now)) {
          this.relay(code, playerId, { type: "drag", playerId, vehicleId: message.vehicleId, at: message.at });
        }
        return;
      case "release":
        if (!room.release(playerId, message.vehicleId)) return;
        break;
      case "focus":
        // Only a real change is worth a snapshot to everyone.
        if (!room.setFocus(playerId, message.vehicleId)) return;
        break;
    }
    this.runJobs(code, room);
    this.markDirty(code);
  }

  /**
   * Opens a new room with the sender as host.
   *
   * @param peer - Sender.
   * @param name - Their nickname.
   * @param now - Server time.
   */
  private create(peer: Peer, name: string, now: number): void {
    if (this.rooms.size >= this.options.maxRooms) {
      this.send(peer, { type: "error", code: "server-busy" });
      return;
    }
    if (!this.roomsPerAddress.acquire(peer.address)) {
      this.send(peer, { type: "error", code: "too-many-rooms" });
      return;
    }
    const code = this.newCode();
    const room = new Room(code, this.options.roomDeps(), now);
    const joined = room.join(name, now);
    if (!joined.ok) {
      this.roomsPerAddress.release(peer.address);
      this.send(peer, { type: "error", code: joined.code });
      return;
    }
    this.rooms.set(code, room);
    this.peers.set(code, new Map());
    this.owners.set(code, peer.address);
    this.seat(peer, code, joined.playerId, joined.token);
  }

  /**
   * Seats the sender in an existing room.
   *
   * @param peer - Sender.
   * @param code - Room code.
   * @param name - Their nickname.
   * @param now - Server time.
   */
  private join(peer: Peer, code: string, name: string, now: number): void {
    const room = this.rooms.get(code);
    if (!room) {
      this.send(peer, { type: "error", code: "no-room" });
      return;
    }
    const joined = room.join(name, now);
    if (!joined.ok) {
      this.send(peer, { type: "error", code: joined.code });
      return;
    }
    this.seat(peer, code, joined.playerId, joined.token);
  }

  /**
   * Gives a player their seat back on a new connection.
   *
   * @param peer - The new connection.
   * @param code - Room code.
   * @param playerId - Their id.
   * @param token - Their secret.
   * @param now - Server time.
   */
  private resume(peer: Peer, code: string, playerId: string, token: string, now: number): void {
    const room = this.rooms.get(code);
    if (!room || !room.resume(playerId, token, now).ok) {
      this.send(peer, { type: "error", code: "no-room" });
      return;
    }
    // The same player on an older connection (another tab, a half-dead socket) is let go quietly.
    const old = this.peers.get(code)?.get(playerId);
    if (old && old !== peer) {
      delete old.seat;
      old.close();
    }
    this.seat(peer, code, playerId, token);
  }

  /**
   * Binds a connection to a seat and greets it.
   *
   * @param peer - The connection.
   * @param code - Room code.
   * @param playerId - Player id.
   * @param token - Their secret (sent only to them).
   */
  private seat(peer: Peer, code: string, playerId: string, token: string): void {
    // A connection holds one seat: an old one is given up first.
    if (peer.seat && (peer.seat.code !== code || peer.seat.playerId !== playerId)) {
      const previous = this.rooms.get(peer.seat.code);
      previous?.leave(peer.seat.playerId, this.options.now());
      this.peers.get(peer.seat.code)?.delete(peer.seat.playerId);
      this.markDirty(peer.seat.code);
    }
    peer.seat = { code, playerId };
    this.peers.get(code)?.set(playerId, peer);
    this.send(peer, { type: "welcome", code, playerId, token });
    this.markDirty(code);
  }

  /**
   * Unbinds a connection from its seat and tells it why.
   *
   * @param peer - The connection.
   * @param reason - Why the player is out.
   */
  private detach(peer: Peer, reason: "left" | "removed"): void {
    const seat = peer.seat;
    if (!seat) return;
    this.peers.get(seat.code)?.delete(seat.playerId);
    delete peer.seat;
    this.send(peer, { type: "closed", reason });
    this.markDirty(seat.code);
  }

  /**
   * Sends a refusal back to the sender; success needs no reply (the snapshot shows it).
   *
   * @param peer - Sender.
   * @param outcome - What the room said.
   */
  private answer(peer: Peer, outcome: { ok: true } | { ok: false; code: ErrorCode }): void {
    if (!outcome.ok) this.send(peer, { type: "error", code: outcome.code });
  }

  // ------------------------------------------------------------ hints

  /**
   * Starts the solver for every hint a room asked for. The search runs in slices off the event
   * loop; its answer goes back to the room, which drops it if the board has moved on.
   *
   * @param code - Room code.
   * @param room - The room.
   */
  private runJobs(code: string, room: Room): void {
    for (const job of room.takeJobs()) {
      void this.options
        .solveHint(job)
        .catch(() => null)
        .then((move) => {
          // The room may have closed while the solver worked.
          if (this.rooms.get(code) !== room) return;
          room.deliverHint(job, move, this.options.now());
          this.markDirty(code);
        });
    }
  }

  // ------------------------------------------------------------ sending

  /**
   * Notes that a room changed; snapshots go out once at the end of this turn of the event loop,
   * so a burst of messages sends one update instead of many.
   *
   * @param code - Room code.
   */
  private markDirty(code: string): void {
    this.dirty.add(code);
    if (this.flushQueued) return;
    this.flushQueued = true;
    queueMicrotask(() => this.flush());
  }

  /** Sends every changed room's snapshot to each of its connected players. */
  private flush(): void {
    this.flushQueued = false;
    const now = this.options.now();
    for (const code of this.dirty) {
      const room = this.rooms.get(code);
      const peers = this.peers.get(code);
      if (!room || !peers) continue;
      for (const [playerId, peer] of peers) {
        if (room.has(playerId)) this.send(peer, { type: "room", room: room.snapshot(playerId, now) });
      }
    }
    this.dirty.clear();
  }

  /**
   * Sends a message to everyone in a room except one player.
   *
   * @param code - Room code.
   * @param except - Player who should not get it.
   * @param message - The message.
   */
  private relay(code: string, except: string, message: ServerMessage): void {
    for (const [playerId, peer] of this.peers.get(code) ?? []) {
      if (playerId !== except) this.send(peer, message);
    }
  }

  /**
   * Sends one message.
   *
   * @param peer - Receiver.
   * @param message - The message.
   */
  private send(peer: Peer, message: ServerMessage): void {
    peer.send(JSON.stringify(message));
  }

  /**
   * Closes a room and tells everyone still connected.
   *
   * @param code - Room code.
   * @param reason - Why it closed.
   */
  private closeRoom(code: string, reason: "expired" | "shutdown" | "host-closed"): void {
    for (const peer of this.peers.get(code)?.values() ?? []) {
      delete peer.seat;
      this.send(peer, { type: "closed", reason });
    }
    this.rooms.delete(code);
    this.peers.delete(code);
    this.dirty.delete(code);
    const owner = this.owners.get(code);
    if (owner !== undefined) this.roomsPerAddress.release(owner);
    this.owners.delete(code);
  }

  /**
   * Draws a room code nobody is using.
   *
   * @returns A fresh code.
   */
  private newCode(): string {
    for (;;) {
      let code = "";
      for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[Math.floor(this.options.random() * CODE_ALPHABET.length)];
      if (!this.rooms.has(code)) return code;
    }
  }
}
