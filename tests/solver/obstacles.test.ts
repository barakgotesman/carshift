// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import {
  applyMove,
  buildOccupancy,
  createInitialState,
  validateLevel,
  type LevelDefinition,
  type StaticBlock,
} from "../../src/game/engine";
import { createRng } from "../../src/game/generator";
import { pickStateByDistance } from "../../src/game/generator/strategies/walk";
import {
  analyzeDifficulty,
  exploreStateSpace,
  replaySolution,
  solveLevelSync,
  verifyLevelSync,
  type SolverResult,
} from "../../src/game/solver";
import { referencePickStateByDistance } from "../generator/reference-walk";
import { referenceSolve } from "./reference-solver";

/** Everything except the wall-clock time, which differs by design. */
function comparable(result: SolverResult) {
  const { elapsedMs: _elapsed, ...rest } = result;
  void _elapsed;
  return rest;
}

/**
 * Puts blocks on free cells of a bundled level, away from the escape car's row, using a seeded
 * random stream so the same fixture is built every run.
 *
 * @param level - Bundled level to start from.
 * @param seed - Seed for the choice of cells.
 * @param rocks - How many single-cell rocks to place.
 * @param wrecks - How many broken cars (length 2) to place.
 * @returns The level with blocks (the original is not changed).
 */
function withObstacles(level: LevelDefinition, seed: string, rocks: number, wrecks: number): LevelDefinition {
  const rng = createRng(seed);
  const blocks: StaticBlock[] = [];
  const candidate = { ...level, obstacles: blocks };
  const escape = level.vehicles.find((v) => v.id === level.escapeVehicleId)!;
  const free = (b: StaticBlock): boolean => {
    candidate.obstacles = [b, ...blocks];
    const grid = buildOccupancy({ ...candidate, obstacles: [] }, createInitialState(level));
    const cells =
      b.kind === "rock"
        ? [{ row: b.row, col: b.col }]
        : [
            { row: b.row, col: b.col },
            { row: b.row, col: b.col + 1 },
          ];
    // Keep out of the escape car's whole lane (a row, or a column when the exit is on the top/bottom).
    const inLane = (c: { row: number; col: number }): boolean =>
      escape.orientation === "horizontal" ? c.row === escape.row : c.col === escape.col;
    return (
      cells.every(
        (c) =>
          c.row >= 0 && c.row < level.board.rows && c.col >= 0 && c.col < level.board.cols && grid[c.row]?.[c.col] === null && !inLane(c),
      ) && !blocks.some((o) => Math.abs(o.row - b.row) < 1 && Math.abs(o.col - b.col) < 2)
    );
  };
  let tries = 0;
  while (blocks.length < rocks + wrecks && tries++ < 500) {
    const wreck = blocks.length >= rocks;
    const block: StaticBlock = wreck
      ? { kind: "wreck", row: rng.int(0, level.board.rows - 1), col: rng.int(0, level.board.cols - 2), length: 2, orientation: "horizontal" }
      : { kind: "rock", row: rng.int(0, level.board.rows - 1), col: rng.int(0, level.board.cols - 1) };
    if (free(block)) blocks.push(block);
  }
  return { ...level, obstacles: blocks };
}

/** Bundled levels small enough for the slow reference solver, with blocks added. */
const FIXTURES = [0, 3, 8, 12, 20].map((i) => withObstacles(BUILT_IN_LEVELS[i]!, `fx${i}`, 2, 1));

describe("the fast solver with blocks matches the engine-based reference", () => {
  it.each(FIXTURES.map((level) => [level.id, level] as const))("%s: same answer and counters", (_id, level) => {
    expect(level.obstacles?.length).toBe(3);
    expect(validateLevel(level).valid).toBe(true);
    const options = { maxVisitedStates: 30_000 };
    expect(comparable(solveLevelSync(level, options))).toEqual(comparable(referenceSolve(level, options)));
  });

  it("finds a longer or equal solution than the same level without blocks", () => {
    for (const level of FIXTURES) {
      const plain = { ...level, obstacles: undefined };
      const withBlocks = solveLevelSync(level, { maxVisitedStates: 30_000 });
      const without = solveLevelSync(plain, { maxVisitedStates: 30_000 });
      if (withBlocks.solvable && without.solvable) {
        expect(withBlocks.minimumMoves!).toBeGreaterThanOrEqual(without.minimumMoves!);
      }
    }
  });

  it("replays the solution through the real game rules and verifies a level with blocks", () => {
    const level = FIXTURES.find((l) => solveLevelSync(l, { maxVisitedStates: 30_000 }).solvable)!;
    const result = solveLevelSync(level, { maxVisitedStates: 30_000 });
    expect(replaySolution(level, result.solution!).valid).toBe(true);
    expect(verifyLevelSync(level).status).toBe("verified");
  });

  it("never lets a solution move a vehicle through a block", () => {
    for (const level of FIXTURES) {
      const result = solveLevelSync(level, { maxVisitedStates: 30_000 });
      if (!result.solution) continue;
      let state = createInitialState(level);
      for (const move of result.solution) state = applyMove(level, state, move);
      const grid = buildOccupancy(level, state);
      for (const block of level.obstacles ?? []) expect(grid[block.row]?.[block.col]).toBe("#obstacle");
    }
  });
});

describe("the state-space explorer with blocks", () => {
  it("never places a vehicle on a block and keeps the blocks out of the vehicle list", () => {
    const level = FIXTURES[1]!;
    const space = exploreStateSpace(level, 5_000);
    expect(space).toBeDefined();
    const cells = new Set(level.obstacles!.flatMap((b) => (b.kind === "rock" ? [`${b.row},${b.col}`] : [`${b.row},${b.col}`, `${b.row},${b.col + 1}`])));
    for (let i = 0; i < Math.min(space!.count, 400); i++) {
      const state = { positions: space!.positionsOf(i), moveCount: 0 };
      const grid = buildOccupancy({ ...level, obstacles: [] }, state);
      grid.forEach((line, row) =>
        line.forEach((id, col) => {
          if (id !== null) expect(cells.has(`${row},${col}`), `board ${i}`).toBe(false);
        }),
      );
    }
  });

  it("explores fewer boards than the same layout without blocks", () => {
    const level = FIXTURES[2]!;
    const plain = exploreStateSpace({ ...level, obstacles: undefined }, 200_000)!;
    const blocked = exploreStateSpace(level, 200_000)!;
    expect(blocked.count).toBeLessThan(plain.count);
  });

  it("picks the same board as the engine-based reference, with blocks", () => {
    const level = FIXTURES[0]!;
    for (const seed of ["x", "y"]) {
      const target = { min: 2, max: 5 };
      const fast = pickStateByDistance(level, createRng(seed), target, 2_000);
      const reference = referencePickStateByDistance(level, createRng(seed), target, 2_000);
      expect(fast ?? null).toEqual(reference ?? null);
    }
  });
});

describe("difficulty with blocks", () => {
  it("never counts a rock as a vehicle that must be moved out of the way", () => {
    const level = FIXTURES[0]!;
    const result = solveLevelSync(level, { maxVisitedStates: 30_000 });
    if (!result.solvable) return;
    const analysis = analyzeDifficulty(level, result);
    // Blocks are not vehicles: the vehicle count is the same as the level's own list.
    expect(analysis?.metrics.vehicleCount).toBe(level.vehicles.length);
    expect(analysis?.metrics.directBlockers).toBeLessThanOrEqual(level.vehicles.length - 1);
  });
});
