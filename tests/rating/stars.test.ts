// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { starsFor } from "../../src/game/rating/stars";

describe("starsFor", () => {
  it("gives three stars for the shortest solution", () => {
    expect(starsFor(5, 5)).toBe(3);
  });

  it("treats fewer moves than the optimum as three stars instead of failing", () => {
    expect(starsFor(3, 5)).toBe(3);
  });

  it("allows at least two extra moves for two stars on short levels", () => {
    expect(starsFor(6, 4)).toBe(2);
    expect(starsFor(7, 5)).toBe(2);
    expect(starsFor(8, 5)).toBe(1);
  });

  it("scales the two-star allowance with long levels (30% rounded up)", () => {
    // optimal 30 -> 9 extra moves allowed.
    expect(starsFor(39, 30)).toBe(2);
    expect(starsFor(40, 30)).toBe(1);
    // optimal 45 -> ceil(13.5) = 14 extra.
    expect(starsFor(59, 45)).toBe(2);
    expect(starsFor(60, 45)).toBe(1);
  });

  it("gives one star for any clear beyond the allowance", () => {
    expect(starsFor(500, 4)).toBe(1);
  });
});

describe("LEVEL_OPTIMALS", () => {
  it("has a positive optimum for every bundled level and no extras", () => {
    const ids = BUILT_IN_LEVELS.map((level) => level.id).sort();
    expect(Object.keys(LEVEL_OPTIMALS).sort()).toEqual(ids);
    for (const value of Object.values(LEVEL_OPTIMALS)) expect(value).toBeGreaterThan(0);
  });

  it("matches the solver answers recorded in the goldens (regenerate with scripts/generate-level-optimals.mjs)", () => {
    const goldens = JSON.parse(readFileSync("tests/goldens/goldens.json", "utf-8")) as {
      solves: { id: string; minimumMoves: number }[];
    };
    for (const solve of goldens.solves) {
      expect(LEVEL_OPTIMALS[solve.id], `${solve.id} is stale`).toBe(solve.minimumMoves);
    }
  });
});
