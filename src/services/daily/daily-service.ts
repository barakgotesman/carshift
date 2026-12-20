import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { applyDailyClear, currentStreak, dateKey, type DailyState } from "../../game/daily/daily-streak";
import { pickDailyLevel, type SolvedRecord } from "../../game/daily/skill";
import { dailyRepository } from "../../storage/daily-repository";

/** What the home screen shows about today's daily puzzle. */
export interface DailyToday {
  levelId: string;
  reason: "start" | "stretch" | "steady" | "easier";
  /** Streak to display now. */
  streak: number;
  best: number;
  /** A skip day is saved, so one missed day will be forgiven. */
  freeze: boolean;
  /** Today's puzzle has already been cleared. */
  done: boolean;
}

/**
 * Returns today's daily puzzle, choosing and saving it on the first call of the day.
 *
 * The pick is saved so it stays the same all day even as the player clears more levels. Callers
 * must wait until progress has loaded, or a new tab would pick for an empty history.
 *
 * @param progress - Saved clears by level id (fully loaded).
 * @param now - Current time (injectable for tests).
 * @returns Today's puzzle, or `undefined` when there are no bundled levels.
 */
export function getDailyToday(progress: Readonly<Record<string, SolvedRecord>>, now: Date = new Date()): DailyToday | undefined {
  const today = dateKey(now);
  let state: DailyState = dailyRepository.load();
  if (state.pick?.date !== today) {
    const pick = pickDailyLevel(today, BUILT_IN_LEVELS, progress, LEVEL_OPTIMALS);
    if (!pick) return undefined;
    state = { ...state, pick: { date: today, levelId: pick.levelId, reason: pick.reason } };
    dailyRepository.save(state);
  }
  const pick = state.pick;
  if (!pick) return undefined;
  return {
    levelId: pick.levelId,
    reason: pick.reason,
    streak: currentStreak(state, today),
    best: state.best,
    freeze: state.freezes > 0,
    done: state.lastDone === today,
  };
}

/**
 * Counts a cleared level toward the daily streak when it is today's daily puzzle.
 *
 * @param levelId - Level that was just cleared.
 * @param now - Current time (injectable for tests).
 * @returns The new streak and whether it is a personal best, or `undefined` when this level is not
 *   today's puzzle or it had already been counted today.
 */
export function claimDailyClear(
  levelId: string,
  now: Date = new Date(),
): { streak: number; newBest: boolean } | undefined {
  const today = dateKey(now);
  const state = dailyRepository.load();
  if (state.pick?.date !== today || state.pick.levelId !== levelId) return undefined;
  if (state.lastDone === today) return undefined;
  const next = applyDailyClear(state, today);
  if (next === state) return undefined;
  dailyRepository.save(next);
  return { streak: next.streak, newBest: next.streak > state.best };
}
