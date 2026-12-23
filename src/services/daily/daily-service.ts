import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { applyGoalClear, goalProgress, type GoalProgress } from "../../game/daily/daily-goal";
import { applyDailyClear, currentStreak, dateKey, type DailyState } from "../../game/daily/daily-streak";
import { pickDailyLevel, type SolvedRecord } from "../../game/daily/skill";
import { addHints, MAX_HINTS, refreshStock } from "../../game/hints/hint-stock";
import { dailyGoalRepository } from "../../storage/daily-goal-repository";
import { dailyRepository } from "../../storage/daily-repository";
import { hintRepository } from "../../storage/hint-repository";

/** What a clear did for today's goal, for the completion dialog. */
export interface GoalClaim {
  /** Distinct levels cleared today, including this one. */
  count: number;
  /** Levels the goal asks for. */
  target: number;
  /** This clear reached the goal (true only once per day). */
  completed: boolean;
  /** Only with `completed`: a hint was added. False when the stock was already full. */
  hintGranted: boolean;
}

/** What the home screen shows about today's daily puzzle. */
export interface DailyToday {
  /** How far today's gentle goal has got. */
  goal: GoalProgress;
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
    goal: goalProgress(dailyGoalRepository.load(), today),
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

/**
 * Counts a cleared bundled level toward today's goal and hands out the reward when it is reached.
 *
 * The reward is one hint through the same repository the game screen spends from, so it syncs like
 * any hint and is capped at {@link MAX_HINTS}. The goal still completes when the stock is full; the
 * result says no hint was added so the dialog can be honest about it.
 *
 * @param levelId - Bundled level that was just cleared (never call this for user-made maps).
 * @param now - Current time (injectable for tests).
 * @returns What the clear did, or `undefined` when this level was already counted today.
 */
export function claimGoalClear(levelId: string, now: Date = new Date()): GoalClaim | undefined {
  const today = dateKey(now);
  const result = applyGoalClear(dailyGoalRepository.load(), levelId, today);
  if (!result.counted) return undefined;
  dailyGoalRepository.save(result.state);
  let hintGranted = false;
  if (result.justCompleted) {
    const stock = hintRepository.load();
    // A full stock would silently drop the hint, so check before saving to report it truthfully.
    hintGranted = refreshStock(stock, now.getTime()).count < MAX_HINTS;
    if (hintGranted) {
      // Saving announces a local "hints" change, which uploads it and refreshes mounted hint counters.
      hintRepository.save(addHints(stock, 1, now.getTime()));
    }
  }
  const { count, target } = goalProgress(result.state, today);
  return { count, target, completed: result.justCompleted, hintGranted };
}
