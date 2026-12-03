import type { LevelDefinition } from "../../game/engine";

/** Bundled hard levels. Every layout is verified solvable by the test-suite. */
export const HARD_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "hard-01",
    title: "Tight Crossing",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-02",
    title: "Hidden Passage",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-03",
    title: "Crimson Alley",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-04",
    title: "Foggy Quarter",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-05",
    title: "Silent Passage",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-06",
    title: "Distant Bypass",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-07",
    title: "Wild Lot",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-08",
    title: "Quiet Lot",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-09",
    title: "Frozen Gate",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-10",
    title: "Brisk Plaza",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-11",
    title: "Frozen Lane",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-12",
    title: "Patient Garage",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-13",
    title: "Crimson Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "hard-14",
    title: "Stubborn Quarter",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "hard",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" }
    ]
  }
];
