// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { createInitialState, type LevelDefinition, type StaticBlock } from "../../src/game/engine";
import { LayoutIndex, canonicalLayoutKey } from "../../src/game/generator/deduplication";
import { levelAtState } from "../../src/features/gameplay/session";

const base = BUILT_IN_LEVELS[0]!;

/**
 * Adds blocks to the first bundled level.
 *
 * @param obstacles - Blocks to add.
 * @returns A copy of the level with the blocks.
 */
const withBlocks = (obstacles: StaticBlock[]): LevelDefinition => ({ ...base, obstacles });

describe("layout identity with blocks", () => {
  it("keeps the key of a level without blocks exactly as before", () => {
    // No "#" part is appended: every id derived from a key stays the same for old levels.
    expect(canonicalLayoutKey(base)).not.toContain("#");
    expect(canonicalLayoutKey({ ...base, obstacles: undefined })).toBe(canonicalLayoutKey(base));
  });

  it("tells apart layouts that differ only in their blocks", () => {
    const a = withBlocks([{ kind: "rock", row: 5, col: 5 }]);
    const b = withBlocks([{ kind: "rock", row: 5, col: 4 }]);
    expect(canonicalLayoutKey(a)).not.toBe(canonicalLayoutKey(b));
    expect(canonicalLayoutKey(a)).not.toBe(canonicalLayoutKey(base));
    const index = new LayoutIndex(1);
    expect(index.add(a)).toBe(true);
    expect(index.isDuplicate(b)).toBe(false);
    expect(index.isDuplicate(a)).toBe(true);
  });

  it("treats a layout and its mirror image as the same puzzle, blocks included", () => {
    const { rows, exit } = base.board;
    // Mirror across the exit lane: rows flip when the exit is on the left or right.
    const horizontal = exit.side === "left" || exit.side === "right";
    const rock = { kind: "rock" as const, row: 0, col: 5 };
    const mirroredRock = horizontal ? { ...rock, row: rows - 1 } : { ...rock, col: base.board.cols - 1 - rock.col };
    const mirroredVehicles = base.vehicles.map((v) => {
      if (horizontal) return { ...v, row: rows - v.row - (v.orientation === "vertical" ? v.length : 1) };
      return { ...v, col: base.board.cols - v.col - (v.orientation === "horizontal" ? v.length : 1) };
    });
    const mirrored: LevelDefinition = {
      ...base,
      board: { ...base.board, exit: { ...exit, index: (horizontal ? rows : base.board.cols) - 1 - exit.index } },
      vehicles: mirroredVehicles,
      obstacles: [mirroredRock],
    };
    expect(canonicalLayoutKey(mirrored)).toBe(canonicalLayoutKey(withBlocks([rock])));
  });
});

describe("hints on a level with blocks", () => {
  it("passes the blocks on to the solver through levelAtState", () => {
    const level = withBlocks([{ kind: "rock", row: 5, col: 5 }]);
    const copy = levelAtState(level, createInitialState(level));
    expect(copy.obstacles).toEqual(level.obstacles);
  });
});
