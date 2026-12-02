import type { LevelDefinition } from "../../game/engine";

/** Bundled hard levels. Every layout is verified solvable by the test-suite. */
export const HARD_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "hard-01",
    title: "Back Alley",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
    ],
  },
  {
    schemaVersion: 1,
    id: "hard-02",
    title: "Two Trucks",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
    ],
  },
  {
    schemaVersion: 1,
    id: "hard-03",
    title: "Long Haul",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
    ],
  },
];
