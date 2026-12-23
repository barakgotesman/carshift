import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { dateKey } from "../../game/daily/daily-streak";
import {
  WEEKLY_MIN_OPTIMAL,
  applyWeeklyClear,
  daysLeftInWeek,
  ensureWeek,
  type WeeklyCandidate,
} from "../../game/daily/weekly-challenge";
import { weeklyRepository } from "../../storage/weekly-repository";

/** What the home screen shows about this week's challenge. */
export interface WeeklyToday {
  levelId: string;
  /** Days left in the week, counting today. */
  daysLeft: number;
  /** The challenge was cleared this week. */
  done: boolean;
  /** Moves of the counted clear, when done. */
  moves?: number;
  /** The counted clear matched the shortest solution. */
  perfect: boolean;
}

/** What a counted clear tells the completion dialog. */
export interface WeeklyClaim {
  moves: number;
  perfect: boolean;
}

/**
 * Levels a weekly challenge may be: the bundled Challenge levels that need at least
 * {@link WEEKLY_MIN_OPTIMAL} moves, in pack order. Built once because the pack never changes at runtime.
 */
const POOL: readonly WeeklyCandidate[] = BUILT_IN_LEVELS.filter(
  (level) => level.difficulty === "challenge" && (LEVEL_OPTIMALS[level.id] ?? 0) >= WEEKLY_MIN_OPTIMAL,
).map((level) => ({ id: level.id }));

/**
 * Returns this week's challenge, choosing and saving it on the first call of the week.
 *
 * @param now - Current time (injectable for tests).
 * @param pool - Eligible levels (injectable for tests).
 * @returns This week's challenge, or `undefined` when there is nothing to choose from.
 */
export function getWeeklyToday(now: Date = new Date(), pool: readonly WeeklyCandidate[] = POOL): WeeklyToday | undefined {
  const today = dateKey(now);
  const saved = weeklyRepository.load();
  const state = ensureWeek(saved, today, pool);
  if (!state || state.levelId === null) return undefined;
  if (state !== saved) weeklyRepository.save(state);
  return {
    levelId: state.levelId,
    daysLeft: daysLeftInWeek(today),
    done: state.moves !== null,
    ...(state.moves !== null ? { moves: state.moves } : {}),
    perfect: state.perfect,
  };
}

/**
 * Counts a cleared level toward this week's challenge when it is the week's level.
 *
 * @param levelId - Bundled level that was just cleared (never call this for user-made maps).
 * @param moves - Moves the run used.
 * @param now - Current time (injectable for tests).
 * @param pool - Eligible levels (injectable for tests).
 * @returns The counted result, or `undefined` when this is not the week's level or it already counted.
 */
export function claimWeeklyClear(
  levelId: string,
  moves: number,
  now: Date = new Date(),
  pool: readonly WeeklyCandidate[] = POOL,
): WeeklyClaim | undefined {
  const state = ensureWeek(weeklyRepository.load(), dateKey(now), pool);
  if (!state) return undefined;
  const next = applyWeeklyClear(state, levelId, moves, LEVEL_OPTIMALS[levelId]);
  if (!next) return undefined;
  weeklyRepository.save(next);
  return { moves, perfect: next.perfect };
}
