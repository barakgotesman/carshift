import { z } from "zod";

/**
 * The level the player is in the middle of, so leaving the game screen (another page, a reload) and
 * coming back picks up where they were: the arrangement, the undo/redo history and the clock.
 *
 * It lives in `sessionStorage`: it survives navigation and reloads in this tab and is gone when the
 * tab closes, which is the right life for "a half-played level". It is deliberately NOT synced to the
 * cloud and does not announce changes, because it is scratch state, not progress. All access goes
 * through this module; blocked or full storage is swallowed so it can never break the game, and
 * everything read back is validated (and checked against the level by the caller) before use.
 *
 * Versions:
 * - 1: `{ sessions: { [levelId]: { past, present, future, elapsedMs } } }`.
 */
const STORAGE_KEY = "carshift.active-session";
const CURRENT_VERSION = 1;

/** Most half-played levels kept at once; the oldest is dropped first. */
const MAX_SAVED_LEVELS = 12;
/** Longest undo/redo history stored per level, so a marathon cannot fill the storage quota. */
const MAX_HISTORY = 500;

const positionSchema = z.object({ row: z.number().int().min(0).max(63), col: z.number().int().min(0).max(63) });
const stateSchema = z.object({
  positions: z.record(z.string().max(64), positionSchema),
  moveCount: z.number().int().min(0).max(1_000_000),
});
const savedSchema = z.object({
  past: z.array(stateSchema).max(MAX_HISTORY),
  present: stateSchema,
  future: z.array(stateSchema).max(MAX_HISTORY),
  elapsedMs: z.number().finite().min(0),
});
const fileSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  sessions: z.record(z.string().max(128), savedSchema),
});

/** What is stored for one level: its history (as engine states) and the clock. */
export type SavedSession = z.infer<typeof savedSchema>;

/** Storage contract for the half-played level (replaceable later). */
export interface ActiveSessionRepository {
  /** Reads the saved play for a level, or `undefined` when there is none or it is unreadable. */
  load(levelId: string): SavedSession | undefined;
  /** Saves the play for a level (long histories keep only the latest moves). Failures are swallowed. */
  save(levelId: string, saved: SavedSession): void;
  /** Forgets a level's saved play (it was solved, or the player started over). */
  clear(levelId: string): void;
}

/**
 * Reads the whole file, treating anything missing or damaged as empty.
 *
 * @returns The saved sessions by level id.
 */
function readAll(): Record<string, SavedSession> {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = fileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.sessions : {};
  } catch {
    // Storage blocked or corrupt JSON: behave as if nothing was saved.
    return {};
  }
}

/**
 * Writes the whole file; a failure (quota, blocked storage) is ignored.
 *
 * @param sessions - Everything to keep.
 */
function writeAll(sessions: Record<string, SavedSession>): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: CURRENT_VERSION, sessions }));
  } catch {
    // Scratch state: losing it only means a fresh start.
  }
}

export const activeSessionRepository: ActiveSessionRepository = {
  load(levelId) {
    return readAll()[levelId];
  },
  save(levelId, saved) {
    const all = readAll();
    // Re-insert so the most recently played level is last, then drop the oldest beyond the cap.
    delete all[levelId];
    all[levelId] = { ...saved, past: saved.past.slice(-MAX_HISTORY), future: saved.future.slice(0, MAX_HISTORY) };
    const ids = Object.keys(all);
    for (const id of ids.slice(0, Math.max(0, ids.length - MAX_SAVED_LEVELS))) delete all[id];
    writeAll(all);
  },
  clear(levelId) {
    const all = readAll();
    if (!(levelId in all)) return;
    delete all[levelId];
    writeAll(all);
  },
};
