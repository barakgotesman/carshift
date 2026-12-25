/**
 * Wire format of "Play together" (multiplayer), shared by the browser and the Railway server.
 *
 * Every message is plain JSON checked with Zod on arrival, on both sides: the server never trusts a
 * client, and the client never trusts the network. Nothing here touches the DOM or Node, so both
 * bundles import it.
 */
import { z } from "zod";
import type { Difficulty, GameState, Move } from "../engine";

/** Most players in one room (owner decision 2026-12-25). */
export const MAX_PLAYERS = 8;
/** Fewest connected players a match can start with: it is multiplayer, so never alone. */
export const MIN_PLAYERS = 2;
/** Most levels in one playlist. */
export const MAX_PLAYLIST = 10;
/** Most hints the host may give: each player in a VS match, or the whole team in co-op. */
export const MAX_VS_HINTS = 7;
/** Time limits the host can choose, in minutes (0 = no limit). */
export const TIME_LIMITS = [0, 5, 10, 15, 20] as const;
/** Seconds a co-op vote stays open; silence counts as "no". */
export const VOTE_SECONDS = 20;
/** Longest nickname, in characters. */
export const MAX_NAME_LENGTH = 16;
/** Characters a room code is made of (no 0/O, 1/I/L, so a code read aloud is not misheard). */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Length of a room code. */
export const CODE_LENGTH = 6;
/** Largest message either side accepts, in bytes. */
export const MAX_MESSAGE_BYTES = 8_192;

const DIFFICULTIES = ["starter", "easy", "medium", "hard", "expert", "challenge"] as const satisfies readonly Difficulty[];

/** The two ways to play together. */
export type RoomMode = "vs" | "coop";
/** Where the levels of a playlist come from. */
export type PlaylistSource = "pick" | "random";
/** Order of a random playlist. */
export type PlaylistOrder = "easy-first" | "shuffled";

const roomCode = z
  .string()
  .length(CODE_LENGTH)
  .regex(new RegExp(`^[${CODE_ALPHABET}]+$`));
const levelId = z.string().min(1).max(64);
const vehicleId = z.string().min(1).max(64);
const cell = z.number().int().min(0).max(20);

/** A move as sent over the wire (the engine still decides whether it is legal). */
export const moveSchema = z.object({
  vehicleId,
  fromRow: cell,
  fromCol: cell,
  toRow: cell,
  toCol: cell,
});

/** What the host can change in the lobby. */
export const roomSettingsSchema = z.object({
  mode: z.enum(["vs", "coop"]),
  source: z.enum(["pick", "random"]),
  /** Levels chosen by hand (source "pick"), in play order. */
  levelIds: z.array(levelId).max(MAX_PLAYLIST),
  /** How many levels a random playlist draws. */
  randomCount: z.number().int().min(1).max(MAX_PLAYLIST),
  /** Bands a random playlist draws from; several bands mix difficulties. */
  bands: z.array(z.enum(DIFFICULTIES)).min(1).max(DIFFICULTIES.length),
  order: z.enum(["easy-first", "shuffled"]),
  /**
   * Hints for the whole match: each player's own in VS, the team's shared stock in co-op (where
   * every hint still needs a vote). Owner decision 2026-12-25: the host sets it in both modes.
   */
  hintsPerPlayer: z.number().int().min(0).max(MAX_VS_HINTS),
  /** Minutes until the match ends on its own; 0 = no limit. */
  timeLimitMin: z
    .number()
    .int()
    .refine((value) => (TIME_LIMITS as readonly number[]).includes(value)),
});

/** Room settings chosen by the host. */
export type RoomSettings = z.infer<typeof roomSettingsSchema>;

/** Settings a new room starts with. */
export const DEFAULT_SETTINGS: RoomSettings = {
  mode: "vs",
  source: "random",
  levelIds: [],
  randomCount: 3,
  bands: ["easy"],
  order: "easy-first",
  hintsPerPlayer: 3,
  timeLimitMin: 0,
};

/**
 * Cleans a typed nickname: control characters go, spaces collapse, and it is cut to
 * {@link MAX_NAME_LENGTH} characters (counted as code points, so an emoji is never split).
 *
 * @param raw - What the player typed.
 * @returns The cleaned name; may be empty, which callers reject.
 */
export function cleanName(raw: string): string {
  // \p{C} is every control/format/unassigned character, so no invisible or direction-flipping marks survive.
  const flat = raw.replace(/\p{C}/gu, "").replace(/\s+/g, " ").trim();
  return [...flat].slice(0, MAX_NAME_LENGTH).join("").trim();
}

const name = z.string().max(64);

/** Everything a browser may send. */
export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("create"), name }),
  z.object({ type: z.literal("join"), code: roomCode, name }),
  /** Takes back a seat after a dropped connection, using the secret the server handed out. */
  z.object({ type: z.literal("resume"), code: roomCode, playerId: z.string().min(1).max(32), token: z.string().min(1).max(64) }),
  z.object({ type: z.literal("leave") }),
  z.object({ type: z.literal("settings"), settings: roomSettingsSchema }),
  z.object({ type: z.literal("kick"), playerId: z.string().min(1).max(32) }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("end") }),
  /** Host only: closes the room for everyone (guests are sent out). */
  z.object({ type: z.literal("close") }),
  z.object({ type: z.literal("again") }),
  /** `seq` numbers every board action, so the client knows when the server has caught up. */
  z.object({ type: z.literal("move"), seq: z.number().int().min(0), move: moveSchema }),
  z.object({ type: z.literal("undo"), seq: z.number().int().min(0) }),
  z.object({ type: z.literal("redo"), seq: z.number().int().min(0) }),
  z.object({ type: z.literal("restart"), seq: z.number().int().min(0) }),
  z.object({ type: z.literal("hint") }),
  z.object({ type: z.literal("vote"), voteId: z.number().int().min(0), yes: z.boolean() }),
  z.object({ type: z.literal("grab"), vehicleId }),
  z.object({ type: z.literal("drag"), vehicleId, at: z.number().min(-4).max(24) }),
  z.object({ type: z.literal("release"), vehicleId }),
  /** Co-op: the car this player has selected (null = none), shown to the others as their focus. */
  z.object({ type: z.literal("focus"), vehicleId: vehicleId.nullable() }),
  /** Keep-alive; `rtt` is this browser's last measured round trip to the server, shown as the player's ping. */
  z.object({ type: z.literal("ping"), rtt: z.number().min(0).max(60_000).optional() }),
]);

/** A message from a browser. */
export type ClientMessage = z.infer<typeof clientMessageSchema>;

/** Why a request was refused; the browser shows a translated sentence for each. */
export type ErrorCode =
  | "bad-message"
  | "bad-name"
  | "no-room"
  | "room-full"
  | "match-started"
  | "not-host"
  | "bad-settings"
  | "removed"
  | "rate-limited"
  | "too-many-rooms"
  | "server-busy"
  | "no-hints"
  | "vote-open"
  | "need-players";

/** One line of the live feed. */
export type FeedEvent = { id: number; at: number } & (
  | { kind: "joined"; player: string }
  | { kind: "left"; player: string }
  | { kind: "removed"; player: string }
  | { kind: "host"; player: string }
  | { kind: "started" }
  | { kind: "restarted"; player: string; level: number }
  | { kind: "cleared"; player: string; level: number; moves: number }
  | { kind: "finished"; player: string; timeMs: number }
  | { kind: "hint"; player: string; level: number }
  | { kind: "vote"; player: string; vote: "hint" | "restart" }
  | { kind: "vote-passed"; vote: "hint" | "restart" }
  | { kind: "vote-failed"; vote: "hint" | "restart" }
  | { kind: "time-up" }
  | { kind: "ended" }
);

/** One finished level in a result list. */
export interface LevelResult {
  levelId: string;
  moves: number;
  timeMs: number;
}

/** What every player sees about one player. */
export interface PublicPlayer {
  id: string;
  name: string;
  /** Index into the player colour palette (0-7). */
  color: number;
  connected: boolean;
  /** Left the match for good (kept so the results still show them). */
  left: boolean;
  /** VS: which playlist level they are on (0-based); equals the playlist length once finished. */
  levelIndex: number;
  /** VS: moves on their current level. */
  moves: number;
  /** VS: levels done, with moves and time each. */
  results: LevelResult[];
  /** VS: milliseconds from the start to their last level, once they have finished. */
  finishMs?: number;
  /** VS: hints they have left. */
  hintsLeft: number;
  /** Last round trip to the server their browser reported, in ms (absent until measured). */
  pingMs?: number;
}

/** The private part of a snapshot: this player's own VS board. */
export interface SelfView {
  playerId: string;
  /** Last board action of this player the server has applied. */
  ackSeq: number;
  state: GameState;
  canUndo: boolean;
  canRedo: boolean;
  /** A hint for exactly this arrangement, if one was given. */
  hint?: { move: Move; key: string };
}

/** An open co-op vote. */
export interface PublicVote {
  id: number;
  kind: "hint" | "restart";
  by: string;
  yes: string[];
  no: string[];
  endsAt: number;
}

/** The shared co-op board. */
export interface CoopView {
  levelIndex: number;
  state: GameState;
  canUndo: boolean;
  canRedo: boolean;
  /** Who holds which vehicle (vehicle id → player id). */
  locks: Record<string, string>;
  /** Which car each player has selected (player id → vehicle id), shown to the others. */
  focus: Record<string, string>;
  hintsLeft: number;
  hint?: { move: Move; key: string };
  vote?: PublicVote;
  results: LevelResult[];
  /** Set while the solved board waits to move on to the next level. */
  solvedAt?: number;
}

/** Room phases. */
export type RoomPhase = "lobby" | "countdown" | "playing" | "finished";

/** The whole room, as one player is allowed to see it. Sent after every change. */
export interface RoomSnapshot {
  code: string;
  hostId: string;
  phase: RoomPhase;
  settings: RoomSettings;
  /** Level ids of the match, once it has started. */
  playlist: string[];
  players: PublicPlayer[];
  feed: FeedEvent[];
  /** Server clock when this snapshot was made, so browsers can correct their own clock. */
  now: number;
  /** Countdown or match start. */
  startsAt?: number;
  /** When the time limit ends the match. */
  endsAt?: number;
  /** When the match ended. */
  endedAt?: number;
  self?: SelfView;
  coop?: CoopView;
}

/** Everything the server may send. */
export type ServerMessage =
  | { type: "welcome"; code: string; playerId: string; token: string }
  | { type: "room"; room: RoomSnapshot }
  | { type: "error"; code: ErrorCode }
  /** The player is no longer in the room (they left, were removed, or the room closed). */
  | { type: "closed"; reason: "left" | "removed" | "expired" | "shutdown" | "host-closed" }
  /** Another co-op player's live drag, relayed straight through (not stored). */
  | { type: "drag"; playerId: string; vehicleId: string; at: number }
  | { type: "pong" };

// Server messages are checked loosely in the browser: the shape that matters is validated, and
// anything unexpected is dropped rather than trusted.
const positions = z.record(z.string(), z.object({ row: z.number().int(), col: z.number().int() }));
const stateSchema = z.object({ positions, moveCount: z.number().int().min(0) });
const hintSchema = z.object({ move: moveSchema, key: z.string() });
const resultSchema = z.object({ levelId: z.string(), moves: z.number(), timeMs: z.number() });

const snapshotSchema = z.object({
  code: z.string(),
  hostId: z.string(),
  phase: z.enum(["lobby", "countdown", "playing", "finished"]),
  settings: roomSettingsSchema,
  playlist: z.array(z.string()),
  players: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      color: z.number().int(),
      connected: z.boolean(),
      left: z.boolean(),
      levelIndex: z.number().int(),
      moves: z.number().int(),
      results: z.array(resultSchema),
      finishMs: z.number().optional(),
      hintsLeft: z.number().int(),
      pingMs: z.number().optional(),
    }),
  ),
  feed: z.array(z.looseObject({ id: z.number(), at: z.number(), kind: z.string() })),
  now: z.number(),
  startsAt: z.number().optional(),
  endsAt: z.number().optional(),
  endedAt: z.number().optional(),
  self: z
    .object({
      playerId: z.string(),
      ackSeq: z.number().int(),
      state: stateSchema,
      canUndo: z.boolean(),
      canRedo: z.boolean(),
      hint: hintSchema.optional(),
    })
    .optional(),
  coop: z
    .object({
      levelIndex: z.number().int(),
      state: stateSchema,
      canUndo: z.boolean(),
      canRedo: z.boolean(),
      locks: z.record(z.string(), z.string()),
      focus: z.record(z.string(), z.string()),
      hintsLeft: z.number().int(),
      hint: hintSchema.optional(),
      vote: z
        .object({
          id: z.number(),
          kind: z.enum(["hint", "restart"]),
          by: z.string(),
          yes: z.array(z.string()),
          no: z.array(z.string()),
          endsAt: z.number(),
        })
        .optional(),
      results: z.array(resultSchema),
      solvedAt: z.number().optional(),
    })
    .optional(),
});

/** Checks a message from the server. */
export const serverMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("welcome"), code: z.string(), playerId: z.string(), token: z.string() }),
  z.object({ type: z.literal("room"), room: snapshotSchema }),
  z.object({ type: z.literal("error"), code: z.string() }),
  z.object({ type: z.literal("closed"), reason: z.enum(["left", "removed", "expired", "shutdown", "host-closed"]) }),
  z.object({ type: z.literal("drag"), playerId: z.string(), vehicleId: z.string(), at: z.number() }),
  z.object({ type: z.literal("pong") }),
]);

/**
 * Parses one raw WebSocket frame from a browser.
 *
 * @param raw - Frame text.
 * @returns The message, or `undefined` when it is not valid JSON or not a known message.
 */
export function parseClientMessage(raw: string): ClientMessage | undefined {
  if (raw.length > MAX_MESSAGE_BYTES) return undefined;
  try {
    const result = clientMessageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Parses one raw WebSocket frame from the server.
 *
 * @param raw - Frame text.
 * @returns The message, or `undefined` when it does not match the protocol.
 */
export function parseServerMessage(raw: string): ServerMessage | undefined {
  try {
    const result = serverMessageSchema.safeParse(JSON.parse(raw));
    // The schema is checked; the cast only narrows the loose feed/error strings back to their unions.
    return result.success ? (result.data as ServerMessage) : undefined;
  } catch {
    return undefined;
  }
}
