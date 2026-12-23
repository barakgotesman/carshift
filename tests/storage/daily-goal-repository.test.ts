import { beforeEach, describe, expect, it } from "vitest";
import { EMPTY_GOAL } from "../../src/game/daily/daily-goal";
import { dailyGoalRepository } from "../../src/storage/daily-goal-repository";

describe("dailyGoalRepository", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts empty", () => {
    expect(dailyGoalRepository.load()).toEqual(EMPTY_GOAL);
  });

  it("round-trips a state", () => {
    const state = { date: "2026-12-23", levels: ["starter-01", "easy-02"], rewarded: false };
    dailyGoalRepository.save(state);
    expect(dailyGoalRepository.load()).toEqual(state);
  });

  it("falls back to empty on corrupt or invalid data instead of throwing", () => {
    window.localStorage.setItem("carshift.daily-goal", "{not json");
    expect(dailyGoalRepository.load()).toEqual(EMPTY_GOAL);
    window.localStorage.setItem(
      "carshift.daily-goal",
      JSON.stringify({ schemaVersion: 1, date: "today", levels: [], rewarded: false }),
    );
    expect(dailyGoalRepository.load()).toEqual(EMPTY_GOAL);
    // A damaged file listing far more levels than a goal needs is rejected, not trusted.
    window.localStorage.setItem(
      "carshift.daily-goal",
      JSON.stringify({ schemaVersion: 1, date: "2026-12-23", levels: ["a", "b", "c", "d", "e"], rewarded: true }),
    );
    expect(dailyGoalRepository.load()).toEqual(EMPTY_GOAL);
  });

  it("does not announce a change, so cloud sync never sees it", async () => {
    const { onLocalChange } = await import("../../src/storage/change-events");
    const seen: string[] = [];
    const stop = onLocalChange((change) => seen.push(change.area));
    dailyGoalRepository.save({ date: "2026-12-23", levels: ["a"], rewarded: false });
    stop();
    expect(seen).toEqual([]);
  });
});
