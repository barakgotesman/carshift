import { z } from "zod";
import { EMPTY_DAILY, type DailyState } from "../game/daily/daily-streak";

/**
 * The daily puzzle's streak and today's pick live in localStorage (tiny, read on the home screen).
 * All access goes through this module. Persisted data is validated on read and falls back to an
 * empty state, so corrupt or blocked storage never crashes the game.
 *
 * This is deliberately local to the browser and is not part of cloud save: it announces no change
 * event, so sync never sees it (no cloud schema or Firestore rules change).
 *
 * Versions:
 * - 1: `{ streak, best, freezes, lastDone, pick }`.
 */
const STORAGE_KEY = "carshift.daily";
const CURRENT_VERSION = 1;

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const dailySchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  streak: z.number().int().min(0).max(100_000),
  best: z.number().int().min(0).max(100_000),
  freezes: z.union([z.literal(0), z.literal(1)]),
  lastDone: dateSchema.nullable(),
  pick: z
    .object({
      date: dateSchema,
      levelId: z.string().min(1).max(80),
      reason: z.enum(["start", "stretch", "steady", "easier"]),
    })
    .nullable(),
});

/** Storage contract for the daily puzzle state (replaceable later). */
export interface DailyRepository {
  /** Reads the saved state, or an empty one when nothing valid is saved. */
  load(): DailyState;
  /** Saves the state. Failures (quota, blocked storage) are swallowed. */
  save(state: DailyState): void;
}

export const dailyRepository: DailyRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_DAILY;
      const parsed = dailySchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return EMPTY_DAILY;
      // Return only the state fields; the version number is storage bookkeeping.
      const { streak, best, freezes, lastDone, pick } = parsed.data;
      return { streak, best, freezes, lastDone, pick };
    } catch {
      // Storage blocked/unavailable or corrupt JSON: start with no streak.
      return EMPTY_DAILY;
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: CURRENT_VERSION, ...state }));
    } catch {
      // Quota/blocked storage must never break the game.
    }
  },
};
