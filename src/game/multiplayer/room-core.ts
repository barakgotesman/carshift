/**
 * The rules of one "Play together" room, as pure code: joining, the host, settings, the playlist,
 * VS progress, the shared co-op board, car locks, votes, hints and the end of a match.
 *
 * No network, timers or randomness live here: the caller passes the time and injects ids and
 * random numbers, so every rule is unit-tested without a server (the same split as
 * `api/_lib/hint-gift-core.ts`). The Railway server (`server/`) wraps it with WebSockets.
 *
 * Moves are checked with the gameplay engine and history reducer, so multiplayer can never play
 * by different rules than the single-player game.
 */
import { isObstacleId, isSolved, serializeState, type LevelDefinition, type Move } from "../engine";
import { createSession, levelAtState, reduceSession, type SessionState } from "../../features/gameplay/session";
import {
  DEFAULT_SETTINGS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MAX_PLAYLIST,
  VOTE_SECONDS,
  cleanName,
  type CoopView,
  type ErrorCode,
  type FeedEvent,
  type LevelResult,
  type PublicPlayer,
  type RoomPhase,
  type RoomSettings,
  type RoomSnapshot,
} from "./protocol";

/** A player who lost their connection keeps the host role this long before it moves on. */
export const HOST_HANDOVER_MS = 15_000;
/** A player who lost their connection keeps their seat this long. */
export const SEAT_GRACE_MS = 60_000;
/** A co-op car lock with no drag for this long is released, so a frozen phone cannot block a car. */
export const LOCK_IDLE_MS = 10_000;
/** Pause on a solved co-op board before the next level opens. */
export const COOP_NEXT_DELAY_MS = 3_500;
/** The 3-2-1 countdown before a match. */
export const COUNTDOWN_MS = 3_000;
/** A lobby with no activity closes after this long. */
export const LOBBY_IDLE_MS = 30 * 60_000;
/** Longest life of a room, whatever happens in it. */
export const MAX_ROOM_AGE_MS = 3 * 60 * 60_000;
/** Feed lines kept (older ones drop off). */
const FEED_MAX = 40;
/** Undo history kept per board; moves past it are refused, which bounds memory. */
const HISTORY_MAX = 600;

/** What the room needs from outside: ids, secrets, randomness and the level pack. */
export interface RoomDeps {
  newId(): string;
  newToken(): string;
  /** A number in [0, 1), like `Math.random`. */
  random(): number;
  /** Bundled levels, in play order. */
  levels: readonly LevelDefinition[];
  /** Shortest solution of each bundled level (sorts "easiest first"). */
  optimals: Readonly<Record<string, number>>;
}

/** A hint the solver must work out; the server runs it and answers with {@link Room.deliverHint}. */
export interface HintJob {
  target: { kind: "vs"; playerId: string } | { kind: "coop" };
  levelIndex: number;
  /** Arrangement the hint is for; a board that moved on in the meantime gets nothing. */
  key: string;
  /** The level with its vehicles at the current arrangement, ready for the solver. */
  level: LevelDefinition;
  /** Who asked (for the feed). */
  by: string;
}

/** Result of an action: done, or refused with a reason. */
export type Outcome = { ok: true } | { ok: false; code: ErrorCode };

const OK: Outcome = { ok: true };
const fail = (code: ErrorCode): Outcome => ({ ok: false, code });

/** Everything the room knows about one player. */
interface PlayerRecord {
  id: string;
  name: string;
  color: number;
  /** Secret that lets this player take their seat back after a dropped connection. */
  token: string;
  joinedAt: number;
  connected: boolean;
  disconnectedAt?: number;
  left: boolean;
  /** Last board action number applied for this player. */
  seq: number;
  // VS progress (unused in co-op).
  levelIndex: number;
  session?: SessionState;
  levelStartedAt: number;
  results: LevelResult[];
  finishMs?: number;
  hintsLeft: number;
  hint?: { move: Move; key: string };
  /** Last round trip their browser reported, in ms. */
  pingMs?: number;
}

/** The shared co-op board. */
interface CoopRecord {
  levelIndex: number;
  session: SessionState;
  levelStartedAt: number;
  locks: Map<string, { playerId: string; at: number }>;
  /** Selected car of each player (player id → vehicle id). */
  focus: Map<string, string>;
  hintsLeft: number;
  hint?: { move: Move; key: string };
  vote?: { id: number; kind: "hint" | "restart"; by: string; yes: Set<string>; no: Set<string>; endsAt: number };
  results: LevelResult[];
  solvedAt?: number;
}

/**
 * Fisher-Yates shuffle with an injected random source.
 *
 * @param items - Items to shuffle (not mutated).
 * @param random - Number source in [0, 1).
 * @returns A shuffled copy.
 */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** One multiplayer room. Mutable on purpose: the server owns exactly one instance per code. */
export class Room {
  readonly code: string;
  private readonly deps: RoomDeps;
  private readonly levelsById: Map<string, LevelDefinition>;
  private readonly createdAt: number;
  private lastActivity: number;
  private hostId = "";
  private phase: RoomPhase = "lobby";
  private settings: RoomSettings = DEFAULT_SETTINGS;
  private playlist: string[] = [];
  private readonly players: PlayerRecord[] = [];
  private feed: FeedEvent[] = [];
  private feedId = 0;
  private voteId = 0;
  private startsAt: number | undefined;
  private endsAt: number | undefined;
  private endedAt: number | undefined;
  private coop: CoopRecord | undefined;
  private jobs: HintJob[] = [];
  /** Hints being solved right now, so a second press does not start a second search. */
  private readonly solving = new Set<string>();

  /**
   * @param code - The room code.
   * @param deps - Ids, randomness and levels.
   * @param now - Server time in ms.
   */
  constructor(code: string, deps: RoomDeps, now: number) {
    this.code = code;
    this.deps = deps;
    this.levelsById = new Map(deps.levels.map((level) => [level.id, level]));
    this.createdAt = now;
    this.lastActivity = now;
  }

  // ---------------------------------------------------------------- seats

  /**
   * Adds a player. The first one becomes the host.
   *
   * @param rawName - Typed nickname.
   * @param now - Server time.
   * @returns The new player's id and secret, or why they cannot join.
   */
  join(rawName: string, now: number): { ok: true; playerId: string; token: string } | { ok: false; code: ErrorCode } {
    const name = cleanName(rawName);
    if (!name) return { ok: false, code: "bad-name" };
    // A VS match cannot take new racers once it has started; co-op welcomes help at any time.
    if (this.phase === "finished" || (this.phase !== "lobby" && this.settings.mode === "vs")) {
      return { ok: false, code: "match-started" };
    }
    const seated = this.seated();
    if (seated.length >= MAX_PLAYERS) return { ok: false, code: "room-full" };
    const player: PlayerRecord = {
      id: this.deps.newId(),
      name: this.uniqueName(name),
      color: this.freeColor(),
      token: this.deps.newToken(),
      joinedAt: now,
      connected: true,
      left: false,
      seq: 0,
      levelIndex: 0,
      levelStartedAt: now,
      results: [],
      hintsLeft: 0,
    };
    this.players.push(player);
    if (!this.hostId) this.hostId = player.id;
    else this.log({ kind: "joined", player: player.name }, now);
    this.touch(now);
    return { ok: true, playerId: player.id, token: player.token };
  }

  /**
   * Gives a seat back to a player whose connection dropped.
   *
   * @param playerId - Their id.
   * @param token - The secret handed out when they joined.
   * @param now - Server time.
   * @returns Whether the seat is theirs again.
   */
  resume(playerId: string, token: string, now: number): Outcome {
    const player = this.players.find((p) => p.id === playerId && !p.left);
    if (!player || player.token !== token) return fail("no-room");
    player.connected = true;
    delete player.disconnectedAt;
    // The room lost its host while everyone was away: whoever comes back first takes it.
    if (!this.has(this.hostId)) {
      this.hostId = player.id;
      this.log({ kind: "host", player: player.name }, now);
    }
    this.touch(now);
    return OK;
  }

  /**
   * Marks a player's connection as lost. Their seat is kept for {@link SEAT_GRACE_MS}.
   *
   * @param playerId - Who dropped.
   * @param now - Server time.
   */
  disconnect(playerId: string, now: number): void {
    const player = this.find(playerId);
    if (!player || !player.connected) return;
    player.connected = false;
    player.disconnectedAt = now;
    this.releaseLocksOf(playerId);
    // A missing voter changes the majority, so the vote is counted again.
    this.settleVote(now);
  }

  /**
   * Takes a player out of the room for good (they chose to leave, or their seat expired).
   *
   * @param playerId - Who leaves.
   * @param now - Server time.
   */
  leave(playerId: string, now: number): void {
    const player = this.find(playerId);
    if (!player || player.left) return;
    this.removePlayer(player, now, "left");
  }

  /**
   * Lets the host remove a player.
   *
   * @param by - The host.
   * @param targetId - Who is removed.
   * @param now - Server time.
   * @returns Whether it happened.
   */
  kick(by: string, targetId: string, now: number): Outcome {
    if (by !== this.hostId) return fail("not-host");
    const target = this.find(targetId);
    if (!target || target.left || target.id === by) return fail("bad-message");
    this.removePlayer(target, now, "removed");
    return OK;
  }

  // ------------------------------------------------------------- settings

  /**
   * Changes the room settings (host only, lobby only).
   *
   * @param by - Who asks.
   * @param settings - New settings (already shape-checked by the protocol).
   * @param now - Server time.
   * @returns Whether they were accepted.
   */
  updateSettings(by: string, settings: RoomSettings, now: number): Outcome {
    if (by !== this.hostId) return fail("not-host");
    if (this.phase !== "lobby") return fail("match-started");
    // Hand-picked levels must all be bundled levels; duplicates are dropped, order is kept.
    const levelIds = [...new Set(settings.levelIds)].filter((id) => this.levelsById.has(id)).slice(0, MAX_PLAYLIST);
    if (levelIds.length !== new Set(settings.levelIds).size) return fail("bad-settings");
    this.settings = { ...settings, levelIds, bands: [...new Set(settings.bands)] };
    this.touch(now);
    return OK;
  }

  // ---------------------------------------------------------------- match

  /**
   * Builds the playlist and starts the countdown (host only).
   *
   * @param by - Who asks.
   * @param now - Server time.
   * @returns Whether the match is starting.
   */
  start(by: string, now: number): Outcome {
    if (by !== this.hostId) return fail("not-host");
    if (this.phase !== "lobby") return fail("match-started");
    // A match needs company: at least two players who are here right now.
    if (this.connectedIds().length < MIN_PLAYERS) return fail("need-players");
    const playlist = this.buildPlaylist();
    if (playlist.length === 0) return fail("bad-settings");
    this.playlist = playlist;
    this.phase = "countdown";
    this.startsAt = now + COUNTDOWN_MS;
    this.endsAt = this.settings.timeLimitMin > 0 ? this.startsAt + this.settings.timeLimitMin * 60_000 : undefined;
    this.endedAt = undefined;
    const first = this.levelAt(0);
    for (const player of this.seated()) this.resetProgress(player, first, this.startsAt);
    this.coop =
      this.settings.mode === "coop"
        ? {
            levelIndex: 0,
            session: createSession(first),
            levelStartedAt: this.startsAt,
            locks: new Map(),
            focus: new Map(),
            // The host chose the team's shared hint stock in the lobby.
            hintsLeft: this.settings.hintsPerPlayer,
            results: [],
          }
        : undefined;
    this.touch(now);
    return OK;
  }

  /**
   * Ends a match early (host only).
   *
   * @param by - Who asks.
   * @param now - Server time.
   * @returns Whether it ended.
   */
  end(by: string, now: number): Outcome {
    if (by !== this.hostId) return fail("not-host");
    if (this.phase !== "playing" && this.phase !== "countdown") return fail("bad-message");
    this.finish(now, "ended");
    return OK;
  }

  /**
   * Tells whether a player may close the room for everyone (only the host may).
   *
   * @param by - Who asks.
   * @returns The outcome; the server then sends everyone out and forgets the room.
   */
  close(by: string): Outcome {
    return by === this.hostId ? OK : fail("not-host");
  }

  /**
   * Takes everyone back to the lobby after a match (host only). Players who left are dropped.
   *
   * @param by - Who asks.
   * @param now - Server time.
   * @returns Whether the room is back in the lobby.
   */
  again(by: string, now: number): Outcome {
    if (by !== this.hostId) return fail("not-host");
    if (this.phase !== "finished") return fail("bad-message");
    this.phase = "lobby";
    this.playlist = [];
    this.coop = undefined;
    this.startsAt = this.endsAt = this.endedAt = undefined;
    for (let i = this.players.length - 1; i >= 0; i--) if (this.players[i]!.left) this.players.splice(i, 1);
    this.touch(now);
    return OK;
  }

  // ---------------------------------------------------------------- board

  /**
   * Applies a board action from a player: their own board in VS, the shared one in co-op.
   * An illegal action is ignored but still acknowledged, so the player's screen falls back
   * to the server's board.
   *
   * @param playerId - Who acts.
   * @param seq - The client's number for this action.
   * @param action - What they did. In co-op, "restart" opens a vote instead.
   * @param now - Server time.
   * @returns Whether it was applied (or a vote was opened).
   */
  act(
    playerId: string,
    seq: number,
    action: { type: "move"; move: Move } | { type: "undo" } | { type: "redo" } | { type: "restart" },
    now: number,
  ): Outcome {
    const player = this.find(playerId);
    if (!player || player.left || this.phase !== "playing") return fail("bad-message");
    player.seq = Math.max(player.seq, seq);
    this.touch(now);
    return this.coop ? this.actCoop(player, action, now) : this.actVs(player, action, now);
  }

  /**
   * Asks for a hint. VS spends from the player's own match allowance; co-op opens a vote.
   *
   * @param playerId - Who asks.
   * @param now - Server time.
   * @returns Whether the request went through.
   */
  requestHint(playerId: string, now: number): Outcome {
    const player = this.find(playerId);
    if (!player || player.left || this.phase !== "playing") return fail("bad-message");
    this.touch(now);
    if (!this.coop) {
      const session = player.session;
      if (!session || player.finishMs !== undefined) return fail("bad-message");
      const key = serializeState(session.present);
      // The hint already on the board is never charged twice.
      if (player.hint?.key === key) return OK;
      if (player.hintsLeft <= 0) return fail("no-hints");
      this.queueHint({ kind: "vs", playerId }, player.levelIndex, session, player.name);
      return OK;
    }
    const coop = this.coop;
    if (coop.solvedAt !== undefined) return fail("bad-message");
    if (coop.hint?.key === serializeState(coop.session.present)) return OK;
    if (coop.hintsLeft <= 0) return fail("no-hints");
    return this.openVote(player, "hint", now);
  }

  /**
   * Hands the room the next hint jobs to solve (each is returned once).
   *
   * @returns Jobs queued since the last call.
   */
  takeJobs(): HintJob[] {
    const jobs = this.jobs;
    this.jobs = [];
    return jobs;
  }

  /**
   * Stores a solved hint, if its board has not moved on in the meantime. Only a delivered hint
   * costs one from the allowance.
   *
   * @param job - The job that was solved.
   * @param move - The solver's first move, or `null` when no hint was found.
   * @param now - Server time.
   * @returns Whether the room changed.
   */
  deliverHint(job: HintJob, move: Move | null, now: number): boolean {
    this.solving.delete(this.jobKey(job.target));
    if (!move || this.phase !== "playing") return false;
    if (job.target.kind === "vs") {
      const player = this.find(job.target.playerId);
      if (!player?.session || player.levelIndex !== job.levelIndex) return false;
      if (serializeState(player.session.present) !== job.key || player.hintsLeft <= 0) return false;
      player.hintsLeft -= 1;
      player.hint = { move, key: job.key };
      this.log({ kind: "hint", player: player.name, level: job.levelIndex + 1 }, now);
      return true;
    }
    const coop = this.coop;
    if (!coop || coop.levelIndex !== job.levelIndex || coop.solvedAt !== undefined) return false;
    if (serializeState(coop.session.present) !== job.key || coop.hintsLeft <= 0) return false;
    coop.hintsLeft -= 1;
    coop.hint = { move, key: job.key };
    this.log({ kind: "hint", player: job.by, level: job.levelIndex + 1 }, now);
    return true;
  }

  /**
   * Records a vote in the open co-op vote.
   *
   * @param playerId - Who votes.
   * @param voteId - Which vote (a late answer to an older vote is ignored).
   * @param yes - Their answer.
   * @param now - Server time.
   * @returns Whether the vote was counted.
   */
  vote(playerId: string, voteId: number, yes: boolean, now: number): Outcome {
    const player = this.find(playerId);
    const vote = this.coop?.vote;
    if (!player || player.left || !vote || vote.id !== voteId) return fail("bad-message");
    (yes ? vote.yes : vote.no).add(playerId);
    (yes ? vote.no : vote.yes).delete(playerId);
    this.touch(now);
    this.settleVote(now);
    return OK;
  }

  /**
   * Locks a co-op car to a player while they hold it, so nobody else can drag it.
   *
   * @param playerId - Who presses the car.
   * @param vehicleId - Which car.
   * @param now - Server time.
   * @returns Whether the car is now theirs.
   */
  grab(playerId: string, vehicleId: string, now: number): boolean {
    const coop = this.coop;
    const player = this.find(playerId);
    if (!coop || !player || player.left || this.phase !== "playing" || coop.solvedAt !== undefined) return false;
    if (isObstacleId(vehicleId) || !this.levelAt(coop.levelIndex).vehicles.some((v) => v.id === vehicleId)) return false;
    const holder = coop.locks.get(vehicleId);
    if (holder && holder.playerId !== playerId) return false;
    // One car at a time per player: pressing another lets go of the first.
    this.releaseLocksOf(playerId);
    coop.locks.set(vehicleId, { playerId, at: now });
    // Holding a car is also looking at it.
    coop.focus.set(playerId, vehicleId);
    this.touch(now);
    return true;
  }

  /**
   * Notes that a player is still dragging their car (keeps the lock alive).
   *
   * @param playerId - Who drags.
   * @param vehicleId - Their car.
   * @param now - Server time.
   * @returns Whether the drag may be shown to the others.
   */
  drag(playerId: string, vehicleId: string, now: number): boolean {
    const lock = this.coop?.locks.get(vehicleId);
    if (!lock || lock.playerId !== playerId) return false;
    lock.at = now;
    return true;
  }

  /**
   * Records which car a co-op player has selected, so the others can see where they are looking.
   *
   * @param playerId - The player.
   * @param vehicleId - Their selected car, or `null` for none.
   * @returns Whether it changed.
   */
  setFocus(playerId: string, vehicleId: string | null): boolean {
    const coop = this.coop;
    const player = this.find(playerId);
    if (!coop || !player || player.left || this.phase !== "playing") return false;
    if (vehicleId === null) return coop.focus.delete(playerId);
    if (!this.levelAt(coop.levelIndex).vehicles.some((v) => v.id === vehicleId)) return false;
    if (coop.focus.get(playerId) === vehicleId) return false;
    coop.focus.set(playerId, vehicleId);
    return true;
  }

  /**
   * Lets go of a car.
   *
   * @param playerId - Who held it.
   * @param vehicleId - The car.
   * @returns Whether a lock was released.
   */
  release(playerId: string, vehicleId: string): boolean {
    const coop = this.coop;
    const lock = coop?.locks.get(vehicleId);
    if (!coop || !lock || lock.playerId !== playerId) return false;
    coop.locks.delete(vehicleId);
    return true;
  }

  /**
   * Stores the round trip a player's browser measured to the server.
   *
   * @param playerId - The player.
   * @param rtt - Round trip in ms.
   * @returns Whether the shown value changed enough to be worth sending to everyone.
   */
  setPing(playerId: string, rtt: number): boolean {
    const player = this.find(playerId);
    if (!player || player.left) return false;
    const ms = Math.round(Math.min(9_999, Math.max(0, rtt)));
    // Small wobble is not news: only a change of 15 ms or more is broadcast.
    const changed = player.pingMs === undefined || Math.abs(player.pingMs - ms) >= 15;
    if (changed) player.pingMs = ms;
    return changed;
  }

  // ----------------------------------------------------------------- time

  /**
   * Moves time forward: countdown, time limit, vote timeouts, idle locks, the pause after a
   * solved co-op level, dropped seats and the host handover.
   *
   * @param now - Server time.
   * @returns Whether anything players can see changed.
   */
  tick(now: number): boolean {
    let changed = false;
    if (this.phase === "countdown" && this.startsAt !== undefined && now >= this.startsAt) {
      this.phase = "playing";
      this.log({ kind: "started" }, now);
      changed = true;
    }
    if (this.phase === "playing" && this.endsAt !== undefined && now >= this.endsAt) {
      this.finish(now, "time-up");
      changed = true;
    }
    const coop = this.coop;
    if (coop && this.phase === "playing") {
      if (coop.vote && now >= coop.vote.endsAt) {
        this.closeVote(false, now);
        changed = true;
      }
      for (const [vehicleId, lock] of coop.locks) {
        if (now - lock.at >= LOCK_IDLE_MS) {
          coop.locks.delete(vehicleId);
          changed = true;
        }
      }
      if (coop.solvedAt !== undefined && now - coop.solvedAt >= COOP_NEXT_DELAY_MS) {
        this.nextCoopLevel(now);
        changed = true;
      }
    }
    for (const player of [...this.players]) {
      if (player.left || player.connected || player.disconnectedAt === undefined) continue;
      if (now - player.disconnectedAt >= SEAT_GRACE_MS) {
        this.removePlayer(player, now, "left");
        changed = true;
      }
    }
    // A host who dropped out hands over after a short wait, so a quick reload keeps the role.
    const host = this.find(this.hostId);
    if (host && !host.connected && host.disconnectedAt !== undefined && now - host.disconnectedAt >= HOST_HANDOVER_MS) {
      changed = this.passHost(now) || changed;
    }
    return changed;
  }

  /**
   * Tells whether the server can forget this room.
   *
   * @param now - Server time.
   * @returns `true` when nobody is left, the lobby sat idle too long, or the room is too old.
   */
  isExpired(now: number): boolean {
    const seated = this.seated();
    if (seated.length === 0) return true;
    if (now - this.createdAt >= MAX_ROOM_AGE_MS) return true;
    if (this.phase === "lobby" && now - this.lastActivity >= LOBBY_IDLE_MS) return true;
    // Everyone dropped out: the seats expire on their own; this is just the final check.
    return seated.every((p) => !p.connected && p.disconnectedAt !== undefined && now - p.disconnectedAt >= SEAT_GRACE_MS);
  }

  /**
   * Tells whether a player is in the room (and has not left).
   *
   * @param playerId - Player id.
   * @returns `true` while they hold a seat.
   */
  has(playerId: string): boolean {
    const player = this.find(playerId);
    return player !== undefined && !player.left;
  }

  /**
   * Ids of players currently connected, for broadcasting.
   *
   * @returns Player ids.
   */
  connectedIds(): string[] {
    return this.players.filter((p) => p.connected && !p.left).map((p) => p.id);
  }

  /**
   * Builds what one player may see.
   *
   * @param playerId - The viewer.
   * @param now - Server time.
   * @returns The snapshot.
   */
  snapshot(playerId: string, now: number): RoomSnapshot {
    const players: PublicPlayer[] = this.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      connected: p.connected,
      left: p.left,
      levelIndex: p.levelIndex,
      moves: p.session?.present.moveCount ?? 0,
      results: p.results,
      ...(p.finishMs !== undefined ? { finishMs: p.finishMs } : {}),
      hintsLeft: p.hintsLeft,
      ...(p.pingMs !== undefined ? { pingMs: p.pingMs } : {}),
    }));
    const me = this.find(playerId);
    const snapshot: RoomSnapshot = {
      code: this.code,
      hostId: this.hostId,
      phase: this.phase,
      settings: this.settings,
      playlist: this.playlist,
      players,
      feed: this.feed,
      now,
      ...(this.startsAt !== undefined ? { startsAt: this.startsAt } : {}),
      ...(this.endsAt !== undefined ? { endsAt: this.endsAt } : {}),
      ...(this.endedAt !== undefined ? { endedAt: this.endedAt } : {}),
    };
    if (me?.session && !this.coop) {
      snapshot.self = {
        playerId: me.id,
        ackSeq: me.seq,
        state: me.session.present,
        canUndo: me.session.past.length > 0,
        canRedo: me.session.future.length > 0,
        ...(me.hint ? { hint: me.hint } : {}),
      };
    } else if (me) {
      // Co-op players still need their acknowledged action number.
      snapshot.self = {
        playerId: me.id,
        ackSeq: me.seq,
        state: this.coop?.session.present ?? { positions: {}, moveCount: 0 },
        canUndo: false,
        canRedo: false,
      };
    }
    if (this.coop) snapshot.coop = this.coopView(this.coop);
    return snapshot;
  }

  // ------------------------------------------------------------ internals

  /**
   * Applies a VS board action to a player's own board.
   *
   * @param player - The player.
   * @param action - The action.
   * @param now - Server time.
   * @returns The outcome.
   */
  private actVs(
    player: PlayerRecord,
    action: { type: "move"; move: Move } | { type: "undo" } | { type: "redo" } | { type: "restart" },
    now: number,
  ): Outcome {
    const session = player.session;
    if (!session || player.finishMs !== undefined) return fail("bad-message");
    if (action.type === "move" && session.past.length >= HISTORY_MAX) return fail("bad-message");
    const level = this.levelAt(player.levelIndex);
    const next = reduceSession(level, session, action);
    if (next === session) return OK;
    player.session = next;
    if (action.type === "restart") {
      // A retry is a fresh attempt: the history starts over too, and the clock of this level restarts.
      player.session = createSession(level);
      player.levelStartedAt = now;
      this.log({ kind: "restarted", player: player.name, level: player.levelIndex + 1 }, now);
    }
    if (action.type === "move" && isSolved(level, next.present)) this.clearVsLevel(player, now);
    return OK;
  }

  /**
   * Applies a co-op board action to the shared board.
   *
   * @param player - Who acts.
   * @param action - The action.
   * @param now - Server time.
   * @returns The outcome.
   */
  private actCoop(
    player: PlayerRecord,
    action: { type: "move"; move: Move } | { type: "undo" } | { type: "redo" } | { type: "restart" },
    now: number,
  ): Outcome {
    const coop = this.coop!;
    if (coop.solvedAt !== undefined) return fail("bad-message");
    // Restarting wipes everyone's work, so the group decides.
    if (action.type === "restart") return this.openVote(player, "restart", now);
    if (action.type === "move") {
      const lock = coop.locks.get(action.move.vehicleId);
      if (lock && lock.playerId !== player.id) return fail("bad-message");
      if (coop.session.past.length >= HISTORY_MAX) return fail("bad-message");
    }
    const level = this.levelAt(coop.levelIndex);
    const next = reduceSession(level, coop.session, action);
    if (next === coop.session) return OK;
    coop.session = next;
    if (action.type === "move") coop.locks.delete(action.move.vehicleId);
    if (isSolved(level, next.present)) {
      coop.solvedAt = now;
      coop.locks.clear();
      delete coop.vote;
      coop.results.push({ levelId: level.id, moves: next.present.moveCount, timeMs: now - coop.levelStartedAt });
      this.log({ kind: "cleared", player: player.name, level: coop.levelIndex + 1, moves: next.present.moveCount }, now);
    }
    return OK;
  }

  /**
   * Records a cleared VS level and opens the next one (or finishes the player).
   *
   * @param player - Who cleared it.
   * @param now - Server time.
   */
  private clearVsLevel(player: PlayerRecord, now: number): void {
    const level = this.levelAt(player.levelIndex);
    const moves = player.session!.present.moveCount;
    player.results.push({ levelId: level.id, moves, timeMs: now - player.levelStartedAt });
    this.log({ kind: "cleared", player: player.name, level: player.levelIndex + 1, moves }, now);
    player.levelIndex += 1;
    delete player.hint;
    if (player.levelIndex >= this.playlist.length) {
      player.finishMs = now - (this.startsAt ?? now);
      this.log({ kind: "finished", player: player.name, timeMs: player.finishMs }, now);
      // Everyone still racing has finished: the match is over.
      if (this.seated().every((p) => p.finishMs !== undefined)) this.finish(now, null);
      return;
    }
    player.session = createSession(this.levelAt(player.levelIndex));
    player.levelStartedAt = now;
  }

  /**
   * Opens the next co-op level after the pause on a solved board, or ends the match.
   *
   * @param now - Server time.
   */
  private nextCoopLevel(now: number): void {
    const coop = this.coop!;
    delete coop.solvedAt;
    delete coop.hint;
    // A new level has other cars: everyone's selection starts empty.
    coop.focus.clear();
    coop.levelIndex += 1;
    if (coop.levelIndex >= this.playlist.length) {
      this.finish(now, null);
      return;
    }
    coop.session = createSession(this.levelAt(coop.levelIndex));
    coop.levelStartedAt = now;
  }

  /**
   * Opens a co-op vote; the player who asks counts as "yes".
   *
   * @param player - Who asks.
   * @param kind - What the vote is about.
   * @param now - Server time.
   * @returns The outcome.
   */
  private openVote(player: PlayerRecord, kind: "hint" | "restart", now: number): Outcome {
    const coop = this.coop!;
    if (coop.vote) return fail("vote-open");
    this.voteId += 1;
    coop.vote = { id: this.voteId, kind, by: player.id, yes: new Set([player.id]), no: new Set(), endsAt: now + VOTE_SECONDS * 1000 };
    this.log({ kind: "vote", player: player.name, vote: kind }, now);
    // Playing alone (or with everyone else away): the vote passes at once.
    this.settleVote(now);
    return OK;
  }

  /**
   * Closes the vote early when its result is already certain. More than half of the connected
   * players must say yes; once that can no longer happen, it fails.
   *
   * @param now - Server time.
   */
  private settleVote(now: number): void {
    const vote = this.coop?.vote;
    if (!vote) return;
    const voters = new Set(this.connectedIds());
    const yes = [...vote.yes].filter((id) => voters.has(id)).length;
    const no = [...vote.no].filter((id) => voters.has(id)).length;
    const total = voters.size;
    if (yes * 2 > total) this.closeVote(true, now);
    // Even if every voter still silent said yes, it would not be a majority.
    else if ((total - no) * 2 <= total) this.closeVote(false, now);
  }

  /**
   * Ends the open vote and carries out its result.
   *
   * @param passed - Whether the majority said yes.
   * @param now - Server time.
   */
  private closeVote(passed: boolean, now: number): void {
    const coop = this.coop!;
    const vote = coop.vote;
    if (!vote) return;
    delete coop.vote;
    this.log({ kind: passed ? "vote-passed" : "vote-failed", vote: vote.kind }, now);
    if (!passed) return;
    if (vote.kind === "restart") {
      coop.session = createSession(this.levelAt(coop.levelIndex));
      coop.levelStartedAt = now;
      coop.locks.clear();
      delete coop.hint;
      this.log({ kind: "restarted", player: this.find(vote.by)?.name ?? "", level: coop.levelIndex + 1 }, now);
      return;
    }
    const by = this.find(vote.by)?.name ?? "";
    this.queueHint({ kind: "coop" }, coop.levelIndex, coop.session, by);
  }

  /**
   * Queues a hint search unless one for the same board is already running.
   *
   * @param target - Whose board.
   * @param levelIndex - Which playlist level.
   * @param session - The board's history (its present arrangement is solved).
   * @param by - Who asked.
   */
  private queueHint(target: HintJob["target"], levelIndex: number, session: SessionState, by: string): void {
    const jobKey = this.jobKey(target);
    if (this.solving.has(jobKey)) return;
    this.solving.add(jobKey);
    const level = this.levelAt(levelIndex);
    this.jobs.push({ target, levelIndex, key: serializeState(session.present), level: levelAtState(level, session.present), by });
  }

  /**
   * Gets the de-duplication key of a hint target.
   *
   * @param target - Whose board.
   * @returns A string key.
   */
  private jobKey(target: HintJob["target"]): string {
    return target.kind === "vs" ? `vs:${target.playerId}` : "coop";
  }

  /**
   * Ends the match.
   *
   * @param now - Server time.
   * @param reason - Feed line to add, if any.
   */
  private finish(now: number, reason: "time-up" | "ended" | null): void {
    if (this.phase === "finished") return;
    this.phase = "finished";
    this.endedAt = now;
    if (this.coop) {
      this.coop.locks.clear();
      delete this.coop.vote;
    }
    if (reason) this.log({ kind: reason }, now);
  }

  /**
   * Takes a player out: gone entirely in the lobby, kept as "left" during or after a match so the
   * results still show them. Hands the host role on if needed.
   *
   * @param player - Who goes.
   * @param now - Server time.
   * @param why - Feed wording.
   */
  private removePlayer(player: PlayerRecord, now: number, why: "left" | "removed"): void {
    this.releaseLocksOf(player.id);
    if (this.phase === "lobby") this.players.splice(this.players.indexOf(player), 1);
    else {
      player.left = true;
      player.connected = false;
    }
    this.log({ kind: why, player: player.name }, now);
    if (player.id === this.hostId) this.passHost(now);
    if (this.coop?.vote) {
      this.coop.vote.yes.delete(player.id);
      this.coop.vote.no.delete(player.id);
      this.settleVote(now);
    }
    // The last racer still playing left: the others are all done, so the match ends.
    const seated = this.seated();
    if (this.phase === "playing" && !this.coop && seated.length > 0 && seated.every((p) => p.finishMs !== undefined)) {
      this.finish(now, null);
    }
  }

  /**
   * Gives the host role to the player who has been in the room longest and is still connected
   * (or, if nobody is connected, still seated).
   *
   * @param now - Server time.
   * @returns Whether the host changed.
   */
  private passHost(now: number): boolean {
    const current = this.find(this.hostId);
    // Gone for good (left, removed, or taken out of the lobby), as opposed to only disconnected.
    const hostGone = !current || current.left;
    const seated = this.seated().filter((p) => p.id !== this.hostId);
    const byAge = (list: PlayerRecord[]) => [...list].sort((a, b) => a.joinedAt - b.joinedAt)[0];
    // A connected player is preferred; a host who is gone for good is replaced even by a disconnected one.
    const next = byAge(seated.filter((p) => p.connected)) ?? (hostGone ? byAge(seated) : undefined);
    if (!next) {
      if (hostGone) this.hostId = "";
      return false;
    }
    this.hostId = next.id;
    this.log({ kind: "host", player: next.name }, now);
    return true;
  }

  /**
   * Releases every car a player holds.
   *
   * @param playerId - The player.
   */
  private releaseLocksOf(playerId: string): void {
    const locks = this.coop?.locks;
    if (!locks) return;
    // A player who lets go of everything (dropped out or left) is no longer looking at a car either,
    // unless they are about to grab another (grab sets the new focus right after).
    this.coop?.focus.delete(playerId);
    for (const [vehicleId, lock] of locks) if (lock.playerId === playerId) locks.delete(vehicleId);
  }

  /**
   * Draws the playlist from the settings.
   *
   * @returns Level ids in play order (empty when the settings give no level).
   */
  private buildPlaylist(): string[] {
    const { source, levelIds, bands, randomCount, order } = this.settings;
    if (source === "pick") return levelIds.filter((id) => this.levelsById.has(id));
    const pool = this.deps.levels.filter((level) => bands.includes(level.difficulty));
    const picked = shuffle(pool, this.deps.random).slice(0, randomCount);
    if (order === "shuffled") return picked.map((level) => level.id);
    // "Easiest first": by band, then by the shortest solution, so difficulty climbs.
    const bandRank = (level: LevelDefinition) => this.deps.levels.indexOf(level);
    return picked
      .sort((a, b) => {
        const band = a.difficulty === b.difficulty ? 0 : bandRank(a) - bandRank(b);
        return band || (this.deps.optimals[a.id] ?? 0) - (this.deps.optimals[b.id] ?? 0) || bandRank(a) - bandRank(b);
      })
      .map((level) => level.id);
  }

  /**
   * Resets a player's VS progress for a new match.
   *
   * @param player - The player.
   * @param first - The first level.
   * @param startsAt - When the match starts.
   */
  private resetProgress(player: PlayerRecord, first: LevelDefinition, startsAt: number): void {
    player.levelIndex = 0;
    player.results = [];
    delete player.finishMs;
    delete player.hint;
    player.levelStartedAt = startsAt;
    player.hintsLeft = this.settings.mode === "vs" ? this.settings.hintsPerPlayer : 0;
    player.session = this.settings.mode === "vs" ? createSession(first) : undefined;
  }

  /**
   * Builds the co-op part of a snapshot.
   *
   * @param coop - The shared board.
   * @returns The public view.
   */
  private coopView(coop: CoopRecord): CoopView {
    const view: CoopView = {
      levelIndex: coop.levelIndex,
      state: coop.session.present,
      canUndo: coop.session.past.length > 0,
      canRedo: coop.session.future.length > 0,
      locks: Object.fromEntries([...coop.locks].map(([vehicleId, lock]) => [vehicleId, lock.playerId])),
      focus: Object.fromEntries(coop.focus),
      hintsLeft: coop.hintsLeft,
      results: coop.results,
      ...(coop.hint ? { hint: coop.hint } : {}),
      ...(coop.solvedAt !== undefined ? { solvedAt: coop.solvedAt } : {}),
    };
    if (coop.vote) {
      view.vote = {
        id: coop.vote.id,
        kind: coop.vote.kind,
        by: coop.vote.by,
        yes: [...coop.vote.yes],
        no: [...coop.vote.no],
        endsAt: coop.vote.endsAt,
      };
    }
    return view;
  }

  /**
   * Gets a playlist level (clamped, so a finished board still has a level to show).
   *
   * @param index - Playlist position.
   * @returns The level.
   */
  private levelAt(index: number): LevelDefinition {
    const id = this.playlist[Math.min(index, this.playlist.length - 1)];
    const level = id ? this.levelsById.get(id) : undefined;
    // The playlist only ever holds known ids; the first bundled level is a defensive fallback.
    return level ?? this.deps.levels[0]!;
  }

  /**
   * Players still in the room.
   *
   * @returns Seated players, in join order.
   */
  private seated(): PlayerRecord[] {
    return this.players.filter((p) => !p.left);
  }

  /**
   * Finds a player by id.
   *
   * @param id - Player id.
   * @returns The record, if any.
   */
  private find(id: string): PlayerRecord | undefined {
    return this.players.find((p) => p.id === id);
  }

  /**
   * Makes a nickname unique in the room by adding a number ("Dana", "Dana 2").
   *
   * @param name - Cleaned nickname.
   * @returns A name nobody seated is using.
   */
  private uniqueName(name: string): string {
    const taken = new Set(this.seated().map((p) => p.name.toLocaleLowerCase()));
    if (!taken.has(name.toLocaleLowerCase())) return name;
    for (let n = 2; ; n++) {
      const suffix = ` ${n}`;
      const candidate = `${[...name].slice(0, 16 - suffix.length).join("").trim()}${suffix}`;
      if (!taken.has(candidate.toLocaleLowerCase())) return candidate;
    }
  }

  /**
   * Picks the first player colour nobody seated is using.
   *
   * @returns A palette index (0-7).
   */
  private freeColor(): number {
    const used = new Set(this.seated().map((p) => p.color));
    for (let color = 0; color < MAX_PLAYERS; color++) if (!used.has(color)) return color;
    return 0;
  }

  /**
   * Adds a feed line.
   *
   * @param event - The event, without its id and time.
   * @param now - Server time.
   */
  private log(event: DistributiveOmit<FeedEvent, "id" | "at">, now: number): void {
    this.feedId += 1;
    this.feed = [...this.feed, { ...event, id: this.feedId, at: now } as FeedEvent].slice(-FEED_MAX);
  }

  /**
   * Notes activity (keeps an idle lobby open).
   *
   * @param now - Server time.
   */
  private touch(now: number): void {
    this.lastActivity = now;
  }
}

/** `Omit` that keeps a union a union. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
