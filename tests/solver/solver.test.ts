// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createInitialState, isSolved, applyMove } from "../../src/game/engine";
import {
  analyzeDifficulty,
  replaySolution,
  solveLevel,
  solveLevelSync,
  verifyLevel,
  verifyLevelSync,
} from "../../src/game/solver";
import { makeLevel, simpleLevel, vehicle } from "../engine/fixtures";

/**
 * Needs exactly 3 moves: car A (vertical, in the lane) is boxed in both ways
 * by C (above) and D (below), so one helper must move first, then A, then
 * the escape vehicle. Two moves are impossible.
 */
const threeMoveLevel = makeLevel([
  vehicle("escape", "escape", 2, 0, "h"),
  vehicle("A", "car", 2, 3, "v"),
  vehicle("C", "car", 1, 2, "h"),
  vehicle("D", "car", 4, 3, "h"),
]);

/** A horizontal car sits permanently in the escape row ahead of the escape vehicle. */
const unsolvableLevel = makeLevel([
  vehicle("escape", "escape", 2, 0, "h"),
  vehicle("wall", "car", 2, 3, "h"),
]);

describe("solveLevelSync", () => {
  it("finds the 2-move solution of the simple level", () => {
    const result = solveLevelSync(simpleLevel);
    expect(result.solvable).toBe(true);
    expect(result.truncated).toBe(false);
    expect(result.minimumMoves).toBe(2);
    expect(result.solution).toHaveLength(2);
    expect(result.visitedStates).toBeGreaterThan(1);
    expect(result.elapsedMs).toBeGreaterThanOrEqual(0);
  });

  it("finds the shortest solution (3 moves) when a helper move is needed", () => {
    const result = solveLevelSync(threeMoveLevel);
    expect(result.minimumMoves).toBe(3);
    // The last move must be the escape vehicle reaching the exit.
    expect(result.solution?.at(-1)?.vehicleId).toBe("escape");
  });

  it("returns an empty solution when the level starts solved", () => {
    const solved = makeLevel([vehicle("escape", "escape", 2, 4, "h")]);
    const result = solveLevelSync(solved);
    expect(result).toMatchObject({ solvable: true, minimumMoves: 0, solution: [] });
  });

  it("proves an unsolvable level unsolvable (not truncated)", () => {
    const result = solveLevelSync(unsolvableLevel);
    expect(result.solvable).toBe(false);
    expect(result.truncated).toBe(false);
    expect(result.solution).toBeUndefined();
    expect(result.visitedStates).toBeGreaterThan(1);
  });

  it("reports truncation, not unsolvable, when the state budget is hit", () => {
    const result = solveLevelSync(threeMoveLevel, { maxVisitedStates: 3 });
    expect(result.solvable).toBe(false);
    expect(result.truncated).toBe(true);
    expect(result.visitedStates).toBeLessThanOrEqual(3);
  });

  it("reports truncation when the time limit is exhausted", () => {
    const result = solveLevelSync(threeMoveLevel, { timeLimitMs: 0 });
    expect(result.truncated).toBe(true);
    expect(result.solvable).toBe(false);
  });

  it("stops when the abort signal has fired", () => {
    const controller = new AbortController();
    controller.abort();
    const result = solveLevelSync(threeMoveLevel, { signal: controller.signal });
    expect(result.truncated).toBe(true);
  });

  it("is deterministic", () => {
    const a = solveLevelSync(threeMoveLevel);
    const b = solveLevelSync(threeMoveLevel);
    expect(a.solution).toEqual(b.solution);
    expect(a.visitedStates).toBe(b.visitedStates);
  });

  it("does not mutate the level", () => {
    const before = JSON.stringify(threeMoveLevel);
    solveLevelSync(threeMoveLevel);
    expect(JSON.stringify(threeMoveLevel)).toBe(before);
  });
});

describe("solveLevel (async)", () => {
  it("matches the synchronous solver", async () => {
    const sync = solveLevelSync(threeMoveLevel);
    const async = await solveLevel(threeMoveLevel);
    expect(async.solution).toEqual(sync.solution);
    expect(async.visitedStates).toBe(sync.visitedStates);
  });

  it("can be cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const result = await solveLevel(threeMoveLevel, { signal: controller.signal });
    expect(result.truncated).toBe(true);
  });
});

describe("replaySolution", () => {
  it("accepts a solver solution and ends solved", () => {
    const solution = solveLevelSync(threeMoveLevel).solution ?? [];
    const replay = replaySolution(threeMoveLevel, solution);
    expect(replay.valid).toBe(true);
    expect(replay.finalState.moveCount).toBe(3);
    expect(isSolved(threeMoveLevel, replay.finalState)).toBe(true);
  });

  it("rejects an illegal move and reports its index", () => {
    const bad = [
      { vehicleId: "escape", fromRow: 2, fromCol: 0, toRow: 2, toCol: 4 }, // blocked by A
    ];
    const replay = replaySolution(threeMoveLevel, bad);
    expect(replay.valid).toBe(false);
    expect(replay.failedAtIndex).toBe(0);
  });

  it("rejects legal moves that do not finish the level", () => {
    const first = solveLevelSync(threeMoveLevel).solution?.slice(0, 1) ?? [];
    const replay = replaySolution(threeMoveLevel, first);
    expect(replay.valid).toBe(false);
    expect(replay.solved).toBe(false);
    expect(replay.failedAtIndex).toBeUndefined();
  });

  it("agrees with manually applying the moves", () => {
    const solution = solveLevelSync(simpleLevel).solution ?? [];
    let state = createInitialState(simpleLevel);
    for (const move of solution) state = applyMove(simpleLevel, state, move);
    expect(replaySolution(simpleLevel, solution).finalState).toEqual(state);
  });
});

describe("verifyLevel", () => {
  it("verifies a good level with analysis", async () => {
    const result = await verifyLevel(simpleLevel);
    expect(result.status).toBe("verified");
    expect(result.replay?.valid).toBe(true);
    expect(result.analysis?.metrics.minimumMoves).toBe(2);
  });

  it("flags invalid data without solving", () => {
    const result = verifyLevelSync({ nonsense: true });
    expect(result.status).toBe("invalid");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.solver).toBeUndefined();
  });

  it("flags an unsolvable level", () => {
    expect(verifyLevelSync(unsolvableLevel).status).toBe("unsolvable");
  });

  it("says not-verified (not unsolvable) when the budget is too small", () => {
    expect(verifyLevelSync(threeMoveLevel, { maxVisitedStates: 3 }).status).toBe("not-verified");
  });
});

describe("difficulty metrics", () => {
  it("measures the simple level", () => {
    const analysis = analyzeDifficulty(simpleLevel, solveLevelSync(simpleLevel));
    expect(analysis?.metrics).toMatchObject({
      minimumMoves: 2,
      vehicleCount: 2,
      directBlockers: 1,
      dependencyDepth: 1,
      temporaryMoves: 0,
      repeatedVehicleMoves: false,
    });
    expect(analysis?.suggestedDifficulty).toBe("starter");
  });

  it("sees the dependency chain and the detour move in the 3-move level", () => {
    const analysis = analyzeDifficulty(threeMoveLevel, solveLevelSync(threeMoveLevel));
    expect(analysis?.metrics).toMatchObject({
      minimumMoves: 3,
      directBlockers: 1,
      // A is blocked by C (or D), which is free to move away: two layers.
      dependencyDepth: 2,
      // The helper move does not reduce the blocker count.
      temporaryMoves: 1,
      repeatedVehicleMoves: false,
    });
  });

  it("scores deeper puzzles higher and keeps the score explainable", () => {
    const easy = analyzeDifficulty(simpleLevel, solveLevelSync(simpleLevel));
    const harder = analyzeDifficulty(threeMoveLevel, solveLevelSync(threeMoveLevel));
    expect(harder!.score).toBeGreaterThan(easy!.score);
    const sum = harder!.breakdown.reduce((total, part) => total + part.contribution, 0);
    expect(sum).toBeCloseTo(harder!.score);
  });

  it("returns undefined for an unsolved level", () => {
    expect(analyzeDifficulty(unsolvableLevel, solveLevelSync(unsolvableLevel))).toBeUndefined();
  });

  it("works for a vertical (top) exit", () => {
    const level = makeLevel(
      [vehicle("escape", "escape", 4, 2, "v"), vehicle("x", "car", 2, 1, "h")],
      { board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } } },
    );
    const result = solveLevelSync(level);
    expect(result.minimumMoves).toBe(2);
    expect(analyzeDifficulty(level, result)?.metrics.directBlockers).toBe(1);
  });
});
