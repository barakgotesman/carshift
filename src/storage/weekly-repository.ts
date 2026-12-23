import { z } from "zod";
import { EMPTY_WEEKLY, type WeeklyState } from "../game/daily/weekly-challenge";

/**
 * The weekly challenge's pick and result live in localStorage (tiny, read on the home screen). All
 * access goes through this module. Persisted data is validated on read and falls back to an empty
 * state, so corrupt or blocked storage never crashes the game.
 *
 * Local to the browser and not part of cloud save: it announces no change event, so sync never sees
 * it (no cloud schema or Firestore rules change). The achievements it feeds do sync.
 *
 * Versions:
 * - 1: `{ week, levelId, moves, perfect }`.
 */
const STORAGE_KEY = "carshift.weekly";
const CURRENT_VERSION = 1;

const weeklySchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  levelId: z.string().min(1).max(80).nullable(),
  moves: z.number().int().min(0).max(100_000).nullable(),
  perfect: z.boolean(),
});

/** Storage contract for the weekly challenge state (replaceable later). */
export interface WeeklyRepository {
  /** Reads the saved state, or an empty one when nothing valid is saved. */
  load(): WeeklyState;
  /** Saves the state. Failures (quota, blocked storage) are swallowed. */
  save(state: WeeklyState): void;
}

export const weeklyRepository: WeeklyRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_WEEKLY;
      const parsed = weeklySchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return EMPTY_WEEKLY;
      // Return only the state fields; the version number is storage bookkeeping.
      const { week, levelId, moves, perfect } = parsed.data;
      return { week, levelId, moves, perfect };
    } catch {
      // Storage blocked/unavailable or corrupt JSON: the week starts over with a fresh pick.
      return EMPTY_WEEKLY;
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
