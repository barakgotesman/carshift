/**
 * The gentle daily goal: clear a few different bundled levels in one day. Pure rules only (no
 * storage, no clock, no React): callers pass today's date key, so everything is deterministic.
 *
 * There is deliberately no goal streak and no penalty for a missed day: an unfinished goal simply
 * starts again tomorrow.
 */

/** How many different levels make up one day's goal. */
export const GOAL_TARGET = 3;

/** What is remembered about today's goal. */
export interface DailyGoalState {
  /** Local date `YYYY-MM-DD` the counted levels belong to, or `null` before the first clear. */
  date: string | null;
  /** Ids of the distinct levels cleared on `date`. */
  levels: string[];
  /** The reward for `date` has been handed out, so it can never be claimed twice in one day. */
  rewarded: boolean;
}

/** A player who has not cleared anything toward a goal yet. */
export const EMPTY_GOAL: DailyGoalState = { date: null, levels: [], rewarded: false };

/** How the goal stands, for display. */
export interface GoalProgress {
  /** Distinct levels cleared today, capped at {@link GOAL_TARGET}. */
  count: number;
  /** Levels needed today. */
  target: number;
  /** Today's goal has been reached. */
  done: boolean;
}

/** The outcome of counting one clear. */
export interface GoalClearResult {
  /** The state to save. */
  state: DailyGoalState;
  /** The clear added to today's count (false for a level already counted today). */
  counted: boolean;
  /** This clear reached the goal and the reward has not been given yet today. */
  justCompleted: boolean;
}

/**
 * Reads today's progress from the saved state.
 *
 * @param state - Saved goal state.
 * @param today - Today's date key.
 * @returns Progress for today; a state saved on another day counts as nothing done.
 */
export function goalProgress(state: DailyGoalState, today: string): GoalProgress {
  const count = state.date === today ? Math.min(GOAL_TARGET, state.levels.length) : 0;
  return { count, target: GOAL_TARGET, done: count >= GOAL_TARGET };
}

/**
 * Counts a cleared level toward today's goal.
 *
 * A level counts once per day, so replaying one easy level cannot fill the goal. The first clear of
 * a new day starts from zero. The reward is flagged as due exactly once per day, at the clear that
 * reaches the target.
 *
 * @param state - Saved goal state.
 * @param levelId - The bundled level just cleared.
 * @param today - Today's date key.
 * @returns The new state (the input is not changed) and what the clear did.
 */
export function applyGoalClear(state: DailyGoalState, levelId: string, today: string): GoalClearResult {
  // A different day (including a clock that moved) starts fresh; nothing carries over or is lost.
  const current = state.date === today ? state : { date: today, levels: [], rewarded: false };
  // A level can only be "already counted" on the same day, so `current` is `state` here.
  if (current.levels.includes(levelId)) return { state, counted: false, justCompleted: false };
  const levels = [...current.levels, levelId];
  const reached = levels.length >= GOAL_TARGET;
  const justCompleted = reached && !current.rewarded;
  return {
    state: { date: today, levels, rewarded: current.rewarded || reached },
    counted: true,
    justCompleted,
  };
}
