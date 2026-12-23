import { ACHIEVEMENTS, buildFacts, type AchievementDefinition, type Facts } from "./catalog";
import type { AchievementContext, AchievementData, AchievementEvent } from "./types";

/** Result of one evaluation. */
export interface EvaluationResult {
  /** The data to save (the input is never changed). */
  data: AchievementData;
  /** Ids unlocked by this evaluation, in catalog order. */
  unlocked: string[];
}

/**
 * Adds an event's effect to the running totals. Only first clears of bundled levels count, so
 * replaying an easy level cannot farm the "no hint" and "no undo" badges.
 *
 * @param counters - Totals before the event.
 * @param event - What just happened, if anything.
 * @returns The new totals (a new object).
 */
export function bumpCounters(
  counters: Readonly<Record<string, number>>,
  event: AchievementEvent | undefined,
): Record<string, number> {
  const next = { ...counters };
  if (!event) return next;
  if (event.type === "run" && !event.custom && event.firstClear && !event.resumed) {
    if (event.hints === 0) next.noHintRuns = (next.noHintRuns ?? 0) + 1;
    if (event.undos === 0) next.noUndoRuns = (next.noUndoRuns ?? 0) + 1;
  }
  if (event.type === "friend-hints") next.friendHints = (next.friendHints ?? 0) + Math.max(0, event.count);
  // One per day reached: the claim only reports the event on the day's first completion.
  if (event.type === "daily-goal") next.goalDays = (next.goalDays ?? 0) + 1;
  // One per week cleared: the claim only reports the event on the week's first counted clear.
  if (event.type === "weekly-challenge") next.weeklyClears = (next.weeklyClears ?? 0) + 1;
  return next;
}

/**
 * Makes the progress include the run that just finished. The progress store may or may not have
 * saved it yet when the evaluation runs, so this takes the better of the two instead of adding;
 * counts of completions are left to the evaluation that follows the saved progress.
 *
 * @param ctx - The context as given.
 * @returns A context whose progress contains the run.
 */
function withRun(ctx: AchievementContext): AchievementContext {
  const event = ctx.event;
  if (!event || event.type !== "run" || event.custom) return ctx;
  const existing = ctx.progress[event.levelId];
  return {
    ...ctx,
    progress: {
      ...ctx.progress,
      [event.levelId]: existing
        ? { ...existing, bestMoves: Math.min(existing.bestMoves, event.moves), gold: !!(existing.gold || event.gold) }
        : { bestMoves: event.moves, completions: 1, gold: !!event.gold },
    },
  };
}

/**
 * Whether a rule's goal has been reached.
 *
 * @param definition - The achievement.
 * @param facts - Numbers for this evaluation.
 * @returns True when it should unlock.
 */
function reached(definition: AchievementDefinition, facts: Facts): boolean {
  const goal = definition.goal ? definition.goal(facts) : 1;
  return definition.measure(facts) >= goal;
}

/**
 * Finds the achievements that are newly earned and returns the updated record. Already unlocked
 * achievements are never touched, so an unlock keeps its original time and never repeats.
 *
 * @param data - What is saved now.
 * @param ctx - The player's state, and the event that caused this check (if any).
 * @param now - Time stamped on new unlocks (injectable for tests).
 * @returns The updated record and the ids unlocked just now.
 */
export function evaluateAchievements(
  data: AchievementData,
  ctx: AchievementContext,
  now: Date = new Date(),
): EvaluationResult {
  const counters = bumpCounters(data.counters, ctx.event);
  const facts = buildFacts(withRun(ctx), counters);
  const unlocked = { ...data.unlocked };
  const unlockedNow: string[] = [];
  for (const definition of ACHIEVEMENTS) {
    if (unlocked[definition.id] !== undefined) continue;
    if (reached(definition, facts)) {
      unlocked[definition.id] = now.toISOString();
      unlockedNow.push(definition.id);
    }
  }
  return { data: { unlocked, counters }, unlocked: unlockedNow };
}

/** How far along an achievement is, for progress bars. */
export interface AchievementProgress {
  current: number;
  goal: number;
}

/**
 * Progress towards one achievement from the player's current state (no event), capped at the goal.
 *
 * @param definition - The achievement.
 * @param ctx - The player's state (without an event).
 * @param counters - Running totals.
 * @returns Current value and goal.
 */
export function progressOf(
  definition: AchievementDefinition,
  ctx: AchievementContext,
  counters: Readonly<Record<string, number>>,
): AchievementProgress {
  const facts = buildFacts(ctx, counters);
  const goal = definition.goal ? definition.goal(facts) : 1;
  return { current: Math.min(goal, definition.measure(facts)), goal };
}
