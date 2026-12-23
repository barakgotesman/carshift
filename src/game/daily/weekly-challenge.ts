/**
 * The weekly challenge: one hard bundled level per week, the same for every player. Pure rules only
 * (no storage, no clock, no React): callers pass dates, so everything is deterministic.
 *
 * A week runs Monday to Sunday in the player's local time. There is no penalty for skipping a week.
 */
import { dateKey, dayNumber } from "./daily-streak";

/** Shortest solution a bundled level needs before it can be a weekly challenge. */
export const WEEKLY_MIN_OPTIMAL = 36;

/** A level the weekly pick may choose from. */
export interface WeeklyCandidate {
  id: string;
}

/** What is remembered about the current week. */
export interface WeeklyState {
  /** Local date `YYYY-MM-DD` of the Monday that starts the saved week, or `null` before the first use. */
  week: string | null;
  /** The level chosen for that week. Saved so adding levels to the pack never changes it mid-week. */
  levelId: string | null;
  /** Moves of the clear that counted this week, or `null` while it is not cleared. */
  moves: number | null;
  /** The counted clear matched the shortest solution. */
  perfect: boolean;
}

/** A player who has not opened a weekly challenge yet. */
export const EMPTY_WEEKLY: WeeklyState = { week: null, levelId: null, moves: null, perfect: false };

/** Whole days from 1970-01-01 (a Thursday) to the first Monday, 1970-01-05. */
const FIRST_MONDAY = 4;

/**
 * Finds the Monday that starts the week containing a date.
 *
 * @param today - Local date key `YYYY-MM-DD`.
 * @returns The date key of that week's Monday.
 */
export function weekStart(today: string): string {
  const n = dayNumber(today);
  const monday = n - ((((n - FIRST_MONDAY) % 7) + 7) % 7);
  // Build the date in UTC and read it back in UTC so daylight-saving changes cannot move the day.
  const date = new Date(monday * 86_400_000);
  return dateKey(new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Days left in the week, counting today.
 *
 * @param today - Local date key.
 * @returns 7 on a Monday down to 1 on a Sunday.
 */
export function daysLeftInWeek(today: string): number {
  return 7 - (dayNumber(today) - dayNumber(weekStart(today)));
}

/**
 * Smallest step of at least 7 that shares no factor with `size`, so stepping through the pool by it
 * visits every level before any repeats.
 *
 * @param size - Pool size (at least 1).
 * @returns A step coprime to `size`.
 */
function coprimeStride(size: number): number {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  let stride = 7;
  while (gcd(stride, size) !== 1) stride += 1;
  return stride;
}

/**
 * Chooses the level for a week. The same week gives the same level for everyone with the same pool,
 * and the stride scatters neighbouring weeks so two weeks in a row do not look alike.
 *
 * @param weekKey - The Monday that starts the week.
 * @param pool - Eligible levels in a fixed order (see {@link WEEKLY_MIN_OPTIMAL}).
 * @returns The chosen level id, or `undefined` for an empty pool.
 */
export function pickWeeklyLevel(weekKey: string, pool: readonly WeeklyCandidate[]): string | undefined {
  if (pool.length === 0) return undefined;
  const weekIndex = Math.floor((dayNumber(weekKey) - FIRST_MONDAY) / 7);
  const slot = (((weekIndex * coprimeStride(pool.length)) % pool.length) + pool.length) % pool.length;
  return pool[slot]?.id;
}

/**
 * Brings the saved state to the current week, choosing this week's level when the week is new.
 *
 * @param state - Saved weekly state.
 * @param today - Today's date key.
 * @param pool - Eligible levels.
 * @returns The state for this week (the input is returned unchanged when it already is), or
 *   `undefined` when there is nothing to choose from.
 */
export function ensureWeek(state: WeeklyState, today: string, pool: readonly WeeklyCandidate[]): WeeklyState | undefined {
  const week = weekStart(today);
  if (state.week === week && state.levelId !== null) return state;
  const levelId = pickWeeklyLevel(week, pool);
  if (levelId === undefined) return undefined;
  return { week, levelId, moves: null, perfect: false };
}

/**
 * Counts a cleared level toward this week's challenge.
 *
 * Only the first clear of the week's level counts; later clears never change it, so a record cannot
 * be lost by a worse replay.
 *
 * @param state - Saved weekly state, already brought to this week.
 * @param levelId - The bundled level just cleared.
 * @param moves - Moves the run used.
 * @param optimal - Shortest solution of that level, when known.
 * @returns The new state, or `undefined` when this clear changes nothing.
 */
export function applyWeeklyClear(
  state: WeeklyState,
  levelId: string,
  moves: number,
  optimal: number | undefined,
): WeeklyState | undefined {
  if (state.levelId !== levelId || state.moves !== null) return undefined;
  return { ...state, moves, perfect: optimal !== undefined && moves <= optimal };
}
