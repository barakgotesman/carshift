import { z } from "zod";
import { EMPTY_GOAL, GOAL_TARGET, type DailyGoalState } from "../game/daily/daily-goal";

/**
 * Today's daily goal lives in localStorage (tiny, read on the home screen). All access goes through
 * this module. Persisted data is validated on read and falls back to an empty state, so corrupt or
 * blocked storage never crashes the game.
 *
 * Like the daily puzzle's streak this is local to the browser and not part of cloud save: it
 * announces no change event, so sync never sees it (no cloud schema or Firestore rules change). The
 * hint it rewards is saved through the hint repository, which does sync.
 *
 * Versions:
 * - 1: `{ date, levels, rewarded }`.
 */
const STORAGE_KEY = "carshift.daily-goal";
const CURRENT_VERSION = 1;

const goalSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  // Never more than the target is needed; the cap also bounds what a damaged file can make us hold.
  levels: z.array(z.string().min(1).max(80)).max(GOAL_TARGET),
  rewarded: z.boolean(),
});

/** Storage contract for the daily goal state (replaceable later). */
export interface DailyGoalRepository {
  /** Reads the saved state, or an empty one when nothing valid is saved. */
  load(): DailyGoalState;
  /** Saves the state. Failures (quota, blocked storage) are swallowed. */
  save(state: DailyGoalState): void;
}

export const dailyGoalRepository: DailyGoalRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_GOAL;
      const parsed = goalSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return EMPTY_GOAL;
      // Return only the state fields; the version number is storage bookkeeping.
      const { date, levels, rewarded } = parsed.data;
      return { date, levels, rewarded };
    } catch {
      // Storage blocked/unavailable or corrupt JSON: start the day with nothing counted.
      return EMPTY_GOAL;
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
