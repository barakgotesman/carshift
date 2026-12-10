/**
 * The rules of the owner's admin panel, with no Firebase in them so they can be tested directly.
 * `api/admin.ts` adapts the HTTP request; `admin-panel-db.ts` is the real database.
 *
 * Who may use it is decided here, on the server: the caller's Firebase sign-in token must verify
 * and its account id (uid) must be listed in `ADMIN_UIDS`. Every other outcome (no token, bad
 * token, other player, no list configured) gets the same 403 reply, so the response does not
 * reveal which part failed. The panel is read only, and it works with account ids only: the
 * server never reads or sends anyone's email.
 */
import { bearerToken, MemoryLimiter, type ApiReply } from "./hint-gift-core.js";

/** What the panel shows for one player (a plain-data record, safe to send as JSON). */
export interface AdminPlayer {
  uid: string;
  /** When the Google account first signed in to CarShift (ISO 8601). */
  createdAt?: string;
  /** The last sign-in (ISO 8601). */
  lastSignInAt?: string;
  /** Cleared levels: level id to `[best move count, times cleared]`. Compact on purpose. */
  progress: Record<string, [number, number]>;
  /** The level the player last opened, and when. */
  lastPlayed?: { levelId: string; at: string };
  /** Hints held when they last synced. */
  hints?: number;
  /** Unlocked achievements: id to unlock time. */
  achievements: Record<string, string>;
  /** Running totals such as clears without a hint. */
  counters: Record<string, number>;
  /** When the cloud save was last written, as far as the save itself says (ISO 8601). */
  savedAt?: string;
}

/** A page of players, with a flag when the list was cut short. */
export interface AdminPlayerList {
  players: AdminPlayer[];
  /** True when there were more players than {@link MAX_PLAYERS}. */
  truncated: boolean;
}


/** The database side of the panel. */
export interface AdminDb {
  /**
   * Checks a Firebase ID token.
   *
   * @param idToken - The token from the `Authorization` header.
   * @returns The caller's account id, or `undefined` when the token is not valid (or was revoked).
   */
  verifyIdToken(idToken: string): Promise<string | undefined>;
  /**
   * Reads every signed-in player's account facts and cloud save.
   *
   * @returns The players, newest sign-in first is not guaranteed; the client sorts.
   */
  listPlayers(): Promise<AdminPlayerList>;
}

/** Everything the panel needs from outside. */
export interface AdminEnv {
  db: AdminDb;
  /** Account ids allowed in. Empty means nobody (the panel fails closed). */
  adminUids: readonly string[];
}

/** Players returned at most, so one response stays well under the platform's size limit. */
export const MAX_PLAYERS = 2000;

/** Requests per minute per admin. A human refreshing a dashboard never gets near it. */
const ADMIN_LIMITER = new MemoryLimiter();

/**
 * Turns the `ADMIN_UIDS` setting into a clean list.
 *
 * @param raw - Comma-separated account ids, or undefined when the setting is missing.
 * @returns Trimmed, non-empty ids. Ids are case-sensitive, so case is kept.
 */
export function parseAdminUids(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((uid) => uid.trim())
    .filter((uid) => uid.length > 0);
}

/**
 * Whether a verified account is an admin.
 *
 * @param uid - The account id from the verified token.
 * @param adminUids - The allowed ids.
 * @returns True only for an id on the list.
 */
export function isAdmin(uid: string, adminUids: readonly string[]): boolean {
  return adminUids.includes(uid);
}

/** True for a plain object (not null, not an array). */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A string that parses as a date, or undefined. */
function isoOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : undefined;
}

/**
 * Builds one {@link AdminPlayer} from the account facts and the raw `sync/state` document.
 * The document is data written by a player's device, so every field is checked and anything
 * malformed is dropped rather than trusted.
 *
 * @param account - The account id and sign-in dates from Firebase Authentication.
 * @param state - The `users/{uid}/sync/state` document data, or undefined when the player has none yet.
 * @returns The player record.
 */
export function toAdminPlayer(
  account: { uid: string; createdAt?: string; lastSignInAt?: string },
  state: unknown,
): AdminPlayer {
  const player: AdminPlayer = { ...account, progress: {}, achievements: {}, counters: {} };
  if (!isRecord(state)) return player;

  if (isRecord(state.progress)) {
    for (const [levelId, entry] of Object.entries(state.progress)) {
      if (!isRecord(entry)) continue;
      const { bestMoves, completions } = entry;
      if (typeof bestMoves === "number" && typeof completions === "number") {
        player.progress[levelId] = [bestMoves, completions];
      }
    }
  }
  if (isRecord(state.lastPlayed) && typeof state.lastPlayed.levelId === "string") {
    const at = isoOrUndefined(state.lastPlayed.at);
    if (at) player.lastPlayed = { levelId: state.lastPlayed.levelId, at };
  }
  if (isRecord(state.hints) && typeof state.hints.count === "number") {
    player.hints = state.hints.count;
    const savedAt = isoOrUndefined(state.hints.updatedAt);
    if (savedAt) player.savedAt = savedAt;
  }
  if (isRecord(state.achievements)) {
    const { unlocked, counters } = state.achievements;
    if (isRecord(unlocked)) {
      for (const [id, at] of Object.entries(unlocked)) {
        const when = isoOrUndefined(at);
        if (when) player.achievements[id] = when;
      }
    }
    if (isRecord(counters)) {
      for (const [name, value] of Object.entries(counters)) {
        if (typeof value === "number") player.counters[name] = value;
      }
    }
  }
  return player;
}

/** The one reply for every kind of refusal. */
const FORBIDDEN: ApiReply = { status: 403, body: { error: "forbidden" } };

/**
 * Handles "send me the players" for the admin.
 *
 * @param env - Database and the admin list.
 * @param request - The `Authorization` header, the current time, and whether the caller only wants
 *   to know if they are an admin (`check`), which skips reading any player.
 * @param limiter - Per-instance request counter (replaceable in tests).
 * @returns 200 with the players (or just `{ admin: true }` for a check) for an admin, otherwise the same 403 for everyone else.
 */
export async function handleAdmin(
  env: AdminEnv,
  request: { authorization: string | null; nowMs: number; check?: boolean },
  limiter: MemoryLimiter = ADMIN_LIMITER,
): Promise<ApiReply> {
  const idToken = bearerToken(request.authorization);
  if (!idToken || env.adminUids.length === 0) return FORBIDDEN;
  const uid = await env.db.verifyIdToken(idToken);
  if (!uid || !isAdmin(uid, env.adminUids)) return FORBIDDEN;
  // Counted only after the caller is proven to be an admin, so strangers cannot use it to lock the owner out.
  if (!limiter.allow(`admin|${uid}`, request.nowMs)) {
    return { status: 429, body: { error: "rate-limited" }, retryAfter: 60 };
  }
  // The personal area asks this on every visit to decide whether to show the link, so it must be cheap.
  if (request.check) return { status: 200, body: { admin: true } };
  const { players, truncated } = await env.db.listPlayers();
  return { status: 200, body: { players, truncated, generatedAt: new Date(request.nowMs).toISOString() } };
}
