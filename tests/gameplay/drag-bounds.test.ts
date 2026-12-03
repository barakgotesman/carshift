// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createInitialState, type LevelDefinition } from "../../src/game/engine";
import { PointerController } from "../../src/game/rendering";
import { computeDragBounds } from "../../src/features/gameplay/drag-bounds";

/** Horizontal car in row 2 with a vertical car standing in column 4. */
const level: LevelDefinition = {
  schemaVersion: 1,
  id: "t",
  title: "t",
  difficulty: "easy",
  board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
  escapeVehicleId: "escape",
  vehicles: [
    { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
    { id: "v", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
  ],
};

describe("drag bounds", () => {
  it("stops a horizontal car at the cell before a blocking vertical car", () => {
    const bounds = computeDragBounds(level, createInitialState(level), "escape")!;
    // Escape car covers cols 0-1; the blocker is in col 4, so its left cell may reach col 2 at most.
    expect(bounds).toMatchObject({ axis: "col", start: 0, min: 0, max: 2 });
  });

  it("never lets the visual position pass the bound", () => {
    expect(PointerController.rubberBand(3.4, 0, 2)).toBe(2);
    expect(PointerController.rubberBand(-1, 0, 2)).toBe(0);
  });

  it("returns undefined for a vehicle that cannot move", () => {
    const boxed: LevelDefinition = {
      ...level,
      vehicles: [
        { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
        { id: "a", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
        { id: "b", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      ],
    };
    expect(computeDragBounds(boxed, createInitialState(boxed), "escape")).toBeUndefined();
  });
});
