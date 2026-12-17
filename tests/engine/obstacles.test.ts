// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  OBSTACLE_ID,
  applyMove,
  buildOccupancy,
  canApplyMove,
  createInitialState,
  getLegalMoves,
  isObstacleId,
  isPlacementClear,
  obstacleCells,
  validateLevel,
  type LevelDefinition,
  type StaticBlock,
} from "../../src/game/engine";
import { makeLevel, vehicle } from "./fixtures";

/**
 * A 6x6 level with the escape car at the left of row 2, plus the given blocks.
 *
 * @param obstacles - Rocks and broken cars to put on the board.
 * @returns The level (not validated).
 */
function withBlocks(obstacles: StaticBlock[]): LevelDefinition {
  return makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("a", "car", 0, 1, "h")], { obstacles });
}

describe("fixed blocks (rocks and broken cars)", () => {
  it("lists the cells a rock and a wreck cover", () => {
    const level = withBlocks([
      { kind: "rock", row: 4, col: 4 },
      { kind: "wreck", row: 3, col: 1, length: 3, orientation: "vertical" },
    ]);
    expect(obstacleCells(level)).toEqual([
      { row: 4, col: 4 },
      { row: 3, col: 1 },
      { row: 4, col: 1 },
      { row: 5, col: 1 },
    ]);
    expect(obstacleCells(makeLevel([]))).toEqual([]);
  });

  it("paints blocks into the occupancy grid with the obstacle marker", () => {
    const level = withBlocks([{ kind: "rock", row: 5, col: 5 }]);
    const grid = buildOccupancy(level, createInitialState(level));
    expect(grid[5]?.[5]).toBe(OBSTACLE_ID);
    expect(isObstacleId(grid[5]?.[5])).toBe(true);
    expect(isObstacleId(grid[2]?.[0])).toBe(false);
    expect(grid[0]?.[1]).toBe("a");
  });

  it("stops a vehicle at a rock, in both directions", () => {
    // The car in row 0 starts at columns 1-2; a rock at column 4 limits it to columns 1-3.
    const level = withBlocks([{ kind: "rock", row: 0, col: 4 }]);
    const state = createInitialState(level);
    const moves = getLegalMoves(level, state).filter((m) => m.vehicleId === "a");
    expect(Math.max(...moves.map((m) => m.toCol))).toBe(2);
    expect(canApplyMove(level, state, { vehicleId: "a", fromRow: 0, fromCol: 1, toRow: 0, toCol: 3 })).toBe(false);
    // Sliding across a block is also refused: it is not just the landing cell that is checked.
    const wide = withBlocks([{ kind: "rock", row: 0, col: 3 }]);
    expect(canApplyMove(wide, createInitialState(wide), { vehicleId: "a", fromRow: 0, fromCol: 1, toRow: 0, toCol: 4 })).toBe(false);
  });

  it("stops a vehicle at a broken car and treats a wreck as impossible to move", () => {
    const level = withBlocks([{ kind: "wreck", row: 1, col: 3, length: 2, orientation: "vertical" }]);
    const state = createInitialState(level);
    expect(state.positions).not.toHaveProperty("wreck");
    // The escape car cannot slide into column 3 only if row 2 is blocked; here the wreck spans rows 1-2.
    const escapeMoves = getLegalMoves(level, state).filter((m) => m.vehicleId === "escape");
    expect(Math.max(...escapeMoves.map((m) => m.toCol))).toBe(1);
    const next = applyMove(level, state, escapeMoves[0]!);
    expect(next.moveCount).toBe(1);
  });

  it("does not let a placement overlap a block", () => {
    const level = withBlocks([{ kind: "rock", row: 3, col: 3 }]);
    const grid = buildOccupancy(level, createInitialState(level));
    expect(isPlacementClear(level, grid, { orientation: "horizontal", length: 2 }, { row: 3, col: 2 })).toBe(false);
    expect(isPlacementClear(level, grid, { orientation: "horizontal", length: 2 }, { row: 3, col: 4 })).toBe(true);
  });
});

describe("level validation with blocks", () => {
  it("accepts a level with blocks that stay clear of the exit path", () => {
    // Behind the escape car (column 0 is its own) and off its row are fine.
    const result = validateLevel(withBlocks([{ kind: "rock", row: 4, col: 2 }, { kind: "wreck", row: 3, col: 0, length: 3, orientation: "vertical" }]));
    expect(result.valid).toBe(true);
  });

  it("still accepts a level with no blocks and rejects an unknown block kind", () => {
    expect(validateLevel(makeLevel([vehicle("escape", "escape", 2, 0, "h")])).valid).toBe(true);
    const bad = { ...withBlocks([]), obstacles: [{ kind: "lava", row: 0, col: 0 }] };
    expect(validateLevel(bad).valid).toBe(false);
  });

  it("reports a block that is off the board", () => {
    const result = validateLevel(withBlocks([{ kind: "wreck", row: 5, col: 5, length: 2, orientation: "horizontal" }]));
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.errors.map((e) => e.code)).toContain("obstacle-out-of-bounds");
  });

  it("reports a block on top of a vehicle or another block", () => {
    const onVehicle = validateLevel(withBlocks([{ kind: "rock", row: 0, col: 2 }]));
    const onBlock = validateLevel(withBlocks([{ kind: "rock", row: 4, col: 4 }, { kind: "rock", row: 4, col: 4 }]));
    for (const result of [onVehicle, onBlock]) {
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.errors.map((e) => e.code)).toContain("obstacle-overlap");
    }
  });

  it("rejects a block between the escape car and the exit, but not one behind it", () => {
    const inPath = validateLevel(withBlocks([{ kind: "rock", row: 2, col: 4 }]));
    expect(inPath.valid).toBe(false);
    if (!inPath.valid) expect(inPath.errors.map((e) => e.code)).toContain("obstacle-blocks-exit");
    // The escape car starts at column 2 here, with a rock behind it at column 0.
    const behind = validateLevel(
      makeLevel([vehicle("escape", "escape", 2, 2, "h")], { obstacles: [{ kind: "rock", row: 2, col: 0 }] }),
    );
    expect(behind.valid).toBe(true);
  });

  it("applies the exit-path rule for every exit side", () => {
    const cases: { side: "left" | "top" | "bottom"; escape: ReturnType<typeof vehicle>; rock: StaticBlock; index: number }[] = [
      { side: "left", escape: vehicle("escape", "escape", 2, 3, "h"), rock: { kind: "rock", row: 2, col: 1 }, index: 2 },
      { side: "top", escape: vehicle("escape", "escape", 3, 2, "v"), rock: { kind: "rock", row: 1, col: 2 }, index: 2 },
      { side: "bottom", escape: vehicle("escape", "escape", 0, 2, "v"), rock: { kind: "rock", row: 4, col: 2 }, index: 2 },
    ];
    for (const { side, escape, rock, index } of cases) {
      const level = makeLevel([escape], { board: { rows: 6, cols: 6, exit: { side, index } }, obstacles: [rock] });
      const result = validateLevel(level);
      expect(result.valid, side).toBe(false);
      if (!result.valid) expect(result.errors.map((e) => e.code), side).toContain("obstacle-blocks-exit");
    }
  });

  it("round-trips through JSON without losing the blocks", () => {
    const level = withBlocks([{ kind: "wreck", row: 4, col: 0, length: 2, orientation: "horizontal" }]);
    const result = validateLevel(JSON.parse(JSON.stringify(level)));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.level.obstacles).toEqual(level.obstacles);
  });
});
