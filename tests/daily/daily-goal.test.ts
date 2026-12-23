// @vitest-environment node
import { describe, expect, it } from "vitest";
import { EMPTY_GOAL, GOAL_TARGET, applyGoalClear, goalProgress, type DailyGoalState } from "../../src/game/daily/daily-goal";

const DAY = "2026-12-23";
const NEXT_DAY = "2026-12-24";

/** Counts a list of levels in order on one day, returning the final result. */
function clearAll(levels: string[], day = DAY, from: DailyGoalState = EMPTY_GOAL) {
  let state = from;
  let last = applyGoalClear(state, levels[0] ?? "x", day);
  state = last.state;
  for (const id of levels.slice(1)) {
    last = applyGoalClear(state, id, day);
    state = last.state;
  }
  return last;
}

describe("goalProgress", () => {
  it("is empty for a new player", () => {
    expect(goalProgress(EMPTY_GOAL, DAY)).toEqual({ count: 0, target: GOAL_TARGET, done: false });
  });

  it("treats a state saved on another day as nothing done", () => {
    const { state } = clearAll(["a", "b", "c"]);
    expect(goalProgress(state, NEXT_DAY).count).toBe(0);
    expect(goalProgress(state, NEXT_DAY).done).toBe(false);
  });
});

describe("applyGoalClear", () => {
  it("counts different levels and completes at the target, exactly once", () => {
    const first = applyGoalClear(EMPTY_GOAL, "a", DAY);
    expect(first).toMatchObject({ counted: true, justCompleted: false });
    const second = applyGoalClear(first.state, "b", DAY);
    expect(second.justCompleted).toBe(false);
    const third = applyGoalClear(second.state, "c", DAY);
    expect(third).toMatchObject({ counted: true, justCompleted: true });
    expect(goalProgress(third.state, DAY).done).toBe(true);
    // More clears the same day change nothing about the reward.
    const fourth = applyGoalClear(third.state, "d", DAY);
    expect(fourth.justCompleted).toBe(false);
    expect(goalProgress(fourth.state, DAY).count).toBe(GOAL_TARGET);
  });

  it("does not count the same level twice in a day", () => {
    const first = applyGoalClear(EMPTY_GOAL, "a", DAY);
    const again = applyGoalClear(first.state, "a", DAY);
    expect(again.counted).toBe(false);
    expect(again.justCompleted).toBe(false);
    expect(again.state).toBe(first.state);
  });

  it("cannot farm the goal by replaying one level", () => {
    const result = clearAll(["a", "a", "a", "a"]);
    expect(goalProgress(result.state, DAY).count).toBe(1);
    expect(result.justCompleted).toBe(false);
  });

  it("starts fresh the next day, so the same levels count again and the reward returns", () => {
    const { state } = clearAll(["a", "b", "c"]);
    const next = applyGoalClear(state, "a", NEXT_DAY);
    expect(next.counted).toBe(true);
    expect(goalProgress(next.state, NEXT_DAY).count).toBe(1);
    const done = clearAll(["b", "c"], NEXT_DAY, next.state);
    expect(done.justCompleted).toBe(true);
  });

  it("never changes its input", () => {
    const before: DailyGoalState = { date: DAY, levels: ["a"], rewarded: false };
    const snapshot = JSON.stringify(before);
    applyGoalClear(before, "b", DAY);
    applyGoalClear(before, "b", NEXT_DAY);
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});
