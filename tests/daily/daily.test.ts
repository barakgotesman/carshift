// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  EMPTY_DAILY,
  applyDailyClear,
  currentStreak,
  dateKey,
  dayNumber,
  type DailyState,
} from "../../src/game/daily/daily-streak";
import { assessPlayer, pickDailyLevel, type PoolLevel } from "../../src/game/daily/skill";
import type { Difficulty } from "../../src/game/engine";

/** A small fake pack: 12 levels per band, ids `<band>-NN`, shortest solution rising with the number. */
const BANDS: Difficulty[] = ["starter", "easy", "medium", "hard", "expert", "challenge"];
const pool: PoolLevel[] = BANDS.flatMap((band) =>
  Array.from({ length: 12 }, (_, i) => ({ id: `${band}-${String(i + 1).padStart(2, "0")}`, difficulty: band })),
);
const optimals: Record<string, number> = Object.fromEntries(
  pool.map((level, index) => [level.id, 4 + (index % 12) + BANDS.indexOf(level.difficulty) * 6]),
);

/** Progress where the player cleared the first `count` levels of a band, using `extra` moves over the shortest. */
function cleared(band: Difficulty, count: number, extra: number): Record<string, { bestMoves: number }> {
  const out: Record<string, { bestMoves: number }> = {};
  for (let i = 1; i <= count; i++) {
    const id = `${band}-${String(i).padStart(2, "0")}`;
    out[id] = { bestMoves: (optimals[id] ?? 0) + extra };
  }
  return out;
}

describe("assessPlayer", () => {
  it("starts a new player gently", () => {
    expect(assessPlayer(pool, {}, optimals)).toEqual({ band: "starter", reason: "start" });
  });

  it("stays in the band for a player with a few ordinary clears", () => {
    // Efficiency about 0.6-0.7: not struggling, not ready.
    expect(assessPlayer(pool, cleared("medium", 4, 4), optimals)).toEqual({ band: "medium", reason: "steady" });
  });

  it("offers a harder band to a player who clears cleanly", () => {
    expect(assessPlayer(pool, cleared("easy", 8, 0), optimals)).toEqual({ band: "medium", reason: "stretch" });
  });

  it("does not stretch on few clears, however clean", () => {
    expect(assessPlayer(pool, cleared("easy", 4, 0), optimals).reason).toBe("steady");
  });

  it("goes easier for a player who needs many moves", () => {
    expect(assessPlayer(pool, cleared("hard", 5, 30), optimals)).toEqual({ band: "medium", reason: "easier" });
  });

  it("uses the hardest band the player has really played", () => {
    const progress = { ...cleared("starter", 10, 0), ...cleared("hard", 3, 3) };
    expect(assessPlayer(pool, progress, optimals).band).toBe("hard");
  });

  it("never goes past the last band", () => {
    expect(assessPlayer(pool, cleared("challenge", 8, 0), optimals).band).toBe("challenge");
  });
});

describe("pickDailyLevel", () => {
  it("is the same for the same date and player, and can differ by date", () => {
    const a = pickDailyLevel("2026-12-20", pool, {}, optimals);
    expect(pickDailyLevel("2026-12-20", pool, {}, optimals)).toEqual(a);
    const ids = new Set(
      Array.from({ length: 30 }, (_, d) => pickDailyLevel(`2026-12-${String(d + 1).padStart(2, "0")}`, pool, {}, optimals)?.levelId),
    );
    expect(ids.size).toBeGreaterThan(2);
  });

  it("prefers levels the player has not cleared", () => {
    const progress = cleared("medium", 9, 4);
    for (let d = 1; d <= 28; d++) {
      const pick = pickDailyLevel(`2026-11-${String(d).padStart(2, "0")}`, pool, progress, optimals);
      expect(pick?.band).toBe("medium");
      expect(progress[pick?.levelId ?? ""]).toBeUndefined();
    }
  });

  it("picks from the harder part of the band when stretching and the easier part when going easier", () => {
    const stretch = pickDailyLevel("2026-12-01", pool, cleared("easy", 8, 0), optimals);
    expect(stretch?.reason).toBe("stretch");
    // Medium has 12 levels; the upper third is levels 9-12.
    expect(Number(stretch?.levelId.slice(-2))).toBeGreaterThanOrEqual(9);
    const gentle = pickDailyLevel("2026-12-01", pool, cleared("hard", 5, 30), optimals);
    expect(gentle?.reason).toBe("easier");
    expect(Number(gentle?.levelId.slice(-2))).toBeLessThanOrEqual(4);
  });

  it("replays a cleared band rather than returning nothing", () => {
    const progress = { ...cleared("starter", 12, 5), ...cleared("easy", 12, 5) };
    expect(pickDailyLevel("2026-12-01", pool, progress, optimals)).toBeDefined();
  });

  it("returns nothing for an empty pack", () => {
    expect(pickDailyLevel("2026-12-01", [], {}, {})).toBeUndefined();
  });
});

describe("dates", () => {
  it("formats a local date key", () => {
    expect(dateKey(new Date(2026, 11, 5, 23, 59))).toBe("2026-12-05");
  });

  it("counts days across month and year ends", () => {
    expect(dayNumber("2027-01-01") - dayNumber("2026-12-31")).toBe(1);
    expect(dayNumber("2026-03-01") - dayNumber("2026-02-28")).toBe(1);
  });
});

describe("streak", () => {
  const done = (lastDone: string, streak: number, freezes: 0 | 1 = 0): DailyState => ({
    ...EMPTY_DAILY,
    streak,
    best: streak,
    freezes,
    lastDone,
  });

  it("starts at 1", () => {
    expect(applyDailyClear(EMPTY_DAILY, "2026-12-20")).toMatchObject({ streak: 1, best: 1, lastDone: "2026-12-20" });
  });

  it("counts a day only once", () => {
    const state = applyDailyClear(EMPTY_DAILY, "2026-12-20");
    expect(applyDailyClear(state, "2026-12-20")).toBe(state);
  });

  it("grows on consecutive days, including over a month end", () => {
    expect(applyDailyClear(done("2026-11-30", 4), "2026-12-01").streak).toBe(5);
  });

  it("resets after a longer gap", () => {
    expect(applyDailyClear(done("2026-12-10", 9), "2026-12-14")).toMatchObject({ streak: 1, best: 9 });
  });

  it("forgives one missed day with a saved skip day, then uses it up", () => {
    const next = applyDailyClear(done("2026-12-10", 8, 1), "2026-12-12");
    expect(next).toMatchObject({ streak: 9, freezes: 0 });
  });

  it("does not forgive a missed day without a skip day", () => {
    expect(applyDailyClear(done("2026-12-10", 8, 0), "2026-12-12").streak).toBe(1);
  });

  it("earns a skip day every 7th day and never holds more than one", () => {
    expect(applyDailyClear(done("2026-12-19", 6), "2026-12-20").freezes).toBe(1);
    expect(applyDailyClear(done("2026-12-19", 13, 1), "2026-12-20").freezes).toBe(1);
  });

  it("shows the streak while it is alive and zero once lost", () => {
    const state = done("2026-12-18", 5);
    expect(currentStreak(state, "2026-12-18")).toBe(5);
    expect(currentStreak(state, "2026-12-19")).toBe(5);
    expect(currentStreak(state, "2026-12-20")).toBe(0);
    expect(currentStreak(done("2026-12-18", 5, 1), "2026-12-20")).toBe(5);
    expect(currentStreak(EMPTY_DAILY, "2026-12-20")).toBe(0);
  });

  it("ignores a device clock that moved back", () => {
    const state = done("2026-12-20", 5);
    expect(applyDailyClear(state, "2026-12-18")).toBe(state);
    expect(currentStreak(state, "2026-12-18")).toBe(5);
  });
});
