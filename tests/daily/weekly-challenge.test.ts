// @vitest-environment node
import { describe, expect, it } from "vitest";
import { dateKey } from "../../src/game/daily/daily-streak";
import {
  EMPTY_WEEKLY,
  applyWeeklyClear,
  daysLeftInWeek,
  ensureWeek,
  pickWeeklyLevel,
  weekStart,
  type WeeklyCandidate,
} from "../../src/game/daily/weekly-challenge";

const pool = (size: number): WeeklyCandidate[] => Array.from({ length: size }, (_, i) => ({ id: `challenge-${i + 1}` }));

describe("weekStart and daysLeftInWeek", () => {
  it("finds the Monday of any day in the week", () => {
    // 2026-12-21 is a Monday.
    for (const day of ["2026-12-21", "2026-12-23", "2026-12-27"]) expect(weekStart(day)).toBe("2026-12-21");
    expect(weekStart("2026-12-28")).toBe("2026-12-28");
  });

  it("crosses month and year boundaries", () => {
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
    expect(weekStart("2026-03-01")).toBe("2026-02-23");
  });

  it("counts the days left including today", () => {
    expect(daysLeftInWeek("2026-12-21")).toBe(7);
    expect(daysLeftInWeek("2026-12-23")).toBe(5);
    expect(daysLeftInWeek("2026-12-27")).toBe(1);
  });
});

describe("pickWeeklyLevel", () => {
  it("is the same all week and for everyone", () => {
    const week = weekStart("2026-12-23");
    expect(pickWeeklyLevel(week, pool(84))).toBe(pickWeeklyLevel(weekStart("2026-12-27"), pool(84)));
  });

  it("visits every level before any repeats, whatever the pool size", () => {
    for (const size of [1, 7, 14, 50, 84]) {
      const seen = new Set<string>();
      let monday = "2026-12-21";
      for (let i = 0; i < size; i++) {
        seen.add(pickWeeklyLevel(monday, pool(size)) ?? "none");
        // Next Monday: 7 days on, formatted with the local dateKey (toISOString would shift the day
        // back in time zones ahead of UTC).
        const [y, m, d] = monday.split("-").map(Number);
        monday = dateKey(new Date(y ?? 0, (m ?? 1) - 1, (d ?? 1) + 7));
      }
      expect(seen.size).toBe(size);
    }
  });

  it("returns nothing for an empty pool", () => {
    expect(pickWeeklyLevel("2026-12-21", [])).toBeUndefined();
  });
});

describe("ensureWeek", () => {
  it("picks for a new week and keeps the pick for the rest of it", () => {
    const first = ensureWeek(EMPTY_WEEKLY, "2026-12-23", pool(84));
    expect(first).toMatchObject({ week: "2026-12-21", moves: null, perfect: false });
    // Even if the pool changes mid-week, the saved pick stands.
    expect(ensureWeek(first!, "2026-12-26", pool(90))).toBe(first);
  });

  it("starts over the next week", () => {
    const first = ensureWeek(EMPTY_WEEKLY, "2026-12-23", pool(84))!;
    const cleared = applyWeeklyClear(first, first.levelId!, 40, 40)!;
    const next = ensureWeek(cleared, "2026-12-28", pool(84));
    expect(next).toMatchObject({ week: "2026-12-28", moves: null });
  });

  it("gives up gracefully with no levels", () => {
    expect(ensureWeek(EMPTY_WEEKLY, "2026-12-23", [])).toBeUndefined();
  });
});

describe("applyWeeklyClear", () => {
  const state = ensureWeek(EMPTY_WEEKLY, "2026-12-23", pool(84))!;

  it("counts the week's level once and marks a shortest solution as perfect", () => {
    const perfect = applyWeeklyClear(state, state.levelId!, 40, 40);
    expect(perfect).toMatchObject({ moves: 40, perfect: true });
    expect(applyWeeklyClear(state, state.levelId!, 47, 40)).toMatchObject({ moves: 47, perfect: false });
  });

  it("ignores other levels and later clears, so a worse replay cannot undo a result", () => {
    expect(applyWeeklyClear(state, "starter-01", 4, 4)).toBeUndefined();
    const done = applyWeeklyClear(state, state.levelId!, 40, 40)!;
    expect(applyWeeklyClear(done, state.levelId!, 60, 40)).toBeUndefined();
  });

  it("is never perfect when the shortest solution is unknown", () => {
    expect(applyWeeklyClear(state, state.levelId!, 40, undefined)?.perfect).toBe(false);
  });
});
