// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { LevelDefinition } from "../../src/game/engine";
import { createRng } from "../../src/game/generator";
import { pickStateByDistance } from "../../src/game/generator/strategies/walk";
import { exploreStateSpace, solveLevelSync, type SolverResult } from "../../src/game/solver";
import { makeLevel, vehicle } from "../engine/fixtures";
import { referencePickStateByDistance } from "../generator/reference-walk";
import { referenceSolve } from "./reference-solver";

/** Everything except the wall-clock time, which differs by design. */
function comparable(result: SolverResult) {
  const { elapsedMs: _elapsed, ...rest } = result;
  void _elapsed;
  return rest;
}

/**
 * A 12x12 board with 18 vehicles, each free to slide over 11 positions. The number of arrangements
 * is far beyond 2^53, so the searches must use string keys instead of exact numbers (a code path no
 * bundled 6x6 level reaches). The escape car has a clear lane, so the search itself stays tiny.
 */
function hugeBoardLevel(): LevelDefinition {
  const vehicles = [
    vehicle("escape", "escape", 0, 0, "h"),
    // Eleven vertical cars side by side in rows 3-4.
    ...Array.from({ length: 11 }, (_, col) => vehicle(`v${col}`, "car", 3, col, "v")),
    // Six horizontal cars stacked in rows 6-11.
    ...Array.from({ length: 6 }, (_, i) => vehicle(`h${i}`, "car", 6 + i, 0, "h")),
  ];
  return makeLevel(vehicles, { board: { rows: 12, cols: 12, exit: { side: "right", index: 0 } } });
}

describe("boards too large for exact numeric keys", () => {
  const level = hugeBoardLevel();

  it("really is beyond the numeric-key limit", () => {
    // Every vehicle is length 2 on a 12-wide/high board, so each has 11 positions.
    const arrangements = 11 ** level.vehicles.length;
    expect(arrangements).toBeGreaterThan(Number.MAX_SAFE_INTEGER);
  });

  it("solves like the reference solver", () => {
    const fast = solveLevelSync(level);
    expect(fast.solvable).toBe(true);
    expect(fast.minimumMoves).toBe(1);
    expect(comparable(fast)).toEqual(comparable(referenceSolve(level)));
  });

  it("explores and picks boards like the reference when the cap cuts exploration short", () => {
    const target = { min: 1, max: 1 };
    for (const seed of ["a", "b"]) {
      expect(pickStateByDistance(level, createRng(seed), target, 60)).toEqual(
        referencePickStateByDistance(level, createRng(seed), target, 60),
      );
    }
    expect(exploreStateSpace(level, 60)?.count).toBe(60);
  });
});

describe("malformed level geometry", () => {
  it("reports 'unsolvable, not truncated' for a vehicle that extends beyond the board", () => {
    const level = makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("x", "car", 5, 3, "v")]);
    const result = solveLevelSync(level);
    expect(result).toMatchObject({ solvable: false, truncated: false, visitedStates: 1 });
    expect(result.solution).toBeUndefined();
  });

  it("reports the same for vehicles that overlap at the start", () => {
    const level = makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("x", "car", 2, 1, "h")]);
    expect(solveLevelSync(level)).toMatchObject({ solvable: false, truncated: false });
  });

  it("does not explore a state space for malformed geometry", () => {
    const level = makeLevel([vehicle("escape", "escape", 2, 5, "h")]);
    expect(exploreStateSpace(level, 100)).toBeUndefined();
  });
});

describe("level without a usable escape vehicle", () => {
  it("proves a level unsolvable when the escape vehicle does not line up with the exit", () => {
    // A vertical escape car can never leave through a right-hand exit.
    const level = makeLevel([vehicle("escape", "escape", 0, 2, "v")]);
    const result = solveLevelSync(level);
    expect(result.solvable).toBe(false);
    expect(result.truncated).toBe(false);
    expect(comparable(result)).toEqual(comparable(referenceSolve(level)));
  });
});
