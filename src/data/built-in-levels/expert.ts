import type { LevelDefinition } from "../../game/engine";

/** Bundled expert levels. Every layout is verified solvable by the test-suite. */
export const EXPERT_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "expert-01",
    title: "Gridlock",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
    ],
  },
];
