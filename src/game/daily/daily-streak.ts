import type { PickReason } from "./skill";

/** Today's puzzle, saved the first time it is needed so it never changes during the day. */
export interface DailyPickRecord {
  /** Local date `YYYY-MM-DD` the pick belongs to. */
  date: string;
  levelId: string;
  reason: PickReason;
}

/** Everything remembered about the daily puzzle. */
export interface DailyState {
  /** Days in a row cleared, as of `lastDone`. */
  streak: number;
  /** Longest streak ever reached. */
  best: number;
  /** A saved "skip day": 0 or 1. One missed day is forgiven when it is 1. */
  freezes: 0 | 1;
  /** Local date of the last cleared daily, or `null` when none has been cleared. */
  lastDone: string | null;
  /** The pick made for the current day, if any. */
  pick: DailyPickRecord | null;
}

/** A player who has not played the daily yet. */
export const EMPTY_DAILY: DailyState = { streak: 0, best: 0, freezes: 0, lastDone: null, pick: null };

/** A new skip day is earned every this many days of streak. */
const FREEZE_EVERY = 7;

/**
 * Formats a date as a local `YYYY-MM-DD` key. Local time, because the player's "today" is theirs.
 *
 * @param date - The moment to format.
 * @returns The date key.
 */
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Turns a date key into a whole day number.
 *
 * @param key - `YYYY-MM-DD`.
 * @returns Days since 1970-01-01, counted in UTC so daylight-saving shifts never add or drop a day.
 */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

/**
 * The streak to show today: it stays alive through today and yesterday, and through one missed day
 * while a skip day is saved.
 *
 * @param state - Saved daily state.
 * @param today - Today's date key.
 * @returns The streak count to display (0 once it has been lost).
 */
export function currentStreak(state: DailyState, today: string): number {
  if (state.lastDone === null) return 0;
  const gap = dayNumber(today) - dayNumber(state.lastDone);
  // A negative gap means the device clock moved back; never punish that.
  if (gap <= 1) return state.streak;
  if (gap === 2 && state.freezes > 0) return state.streak;
  return 0;
}

/**
 * Records that today's daily puzzle was cleared.
 *
 * Clearing twice on one day changes nothing. A missed day is forgiven once with a skip day, which
 * is earned again every 7 days of streak. Any longer gap starts again at 1.
 *
 * @param state - Saved daily state.
 * @param today - Today's date key.
 * @returns The new state; the input is not changed.
 */
export function applyDailyClear(state: DailyState, today: string): DailyState {
  if (state.lastDone === today) return state;
  let streak = 1;
  let freezes = state.freezes;
  if (state.lastDone !== null) {
    const gap = dayNumber(today) - dayNumber(state.lastDone);
    // gap < 1 only happens when the device clock went back; keep what is saved rather than guess.
    if (gap < 1) return state;
    if (gap === 1) streak = state.streak + 1;
    else if (gap === 2 && state.freezes > 0) {
      streak = state.streak + 1;
      freezes = 0;
    }
  }
  // Earn a skip day at every 7th day, but never hold more than one.
  if (streak % FREEZE_EVERY === 0) freezes = 1;
  return { ...state, streak, freezes, best: Math.max(state.best, streak), lastDone: today };
}
