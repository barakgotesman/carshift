import { beforeEach, describe, expect, it } from "vitest";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { WEEKLY_MIN_OPTIMAL } from "../../src/game/daily/weekly-challenge";
import { claimWeeklyClear, getWeeklyToday } from "../../src/services/daily/weekly-service";

const WED = new Date(2026, 11, 23, 12, 0, 0);
const SUN = new Date(2026, 11, 27, 22, 0, 0);
const NEXT_MON = new Date(2026, 11, 28, 8, 0, 0);

describe("weekly service", () => {
  beforeEach(() => window.localStorage.clear());

  it("picks a hard bundled Challenge level, stable all week", () => {
    const week = getWeeklyToday(WED)!;
    const level = BUILT_IN_LEVELS.find((l) => l.id === week.levelId);
    expect(level?.difficulty).toBe("challenge");
    expect(LEVEL_OPTIMALS[week.levelId]).toBeGreaterThanOrEqual(WEEKLY_MIN_OPTIMAL);
    expect(getWeeklyToday(SUN)?.levelId).toBe(week.levelId);
    expect(week).toMatchObject({ daysLeft: 5, done: false });
    expect(getWeeklyToday(SUN)?.daysLeft).toBe(1);
  });

  it("counts only the week's own level, once, and reports a shortest solution", () => {
    const { levelId } = getWeeklyToday(WED)!;
    expect(claimWeeklyClear("starter-01", 4, WED)).toBeUndefined();
    const optimal = LEVEL_OPTIMALS[levelId]!;
    expect(claimWeeklyClear(levelId, optimal, WED)).toEqual({ moves: optimal, perfect: true });
    expect(claimWeeklyClear(levelId, optimal + 9, WED)).toBeUndefined();
    expect(getWeeklyToday(SUN)).toMatchObject({ done: true, moves: optimal, perfect: true });
  });

  it("is not perfect with extra moves", () => {
    const { levelId } = getWeeklyToday(WED)!;
    expect(claimWeeklyClear(levelId, LEVEL_OPTIMALS[levelId]! + 5, WED)?.perfect).toBe(false);
  });

  it("opens a fresh challenge on Monday", () => {
    const first = getWeeklyToday(WED)!;
    claimWeeklyClear(first.levelId, 99, WED);
    const next = getWeeklyToday(NEXT_MON)!;
    expect(next).toMatchObject({ done: false, daysLeft: 7 });
    expect(next.levelId).not.toBe(first.levelId);
  });
});
