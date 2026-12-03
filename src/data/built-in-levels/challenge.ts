import type { LevelDefinition } from "../../game/engine";

/** Bundled challenge levels. Every layout is verified solvable by the test-suite. */
export const CHALLENGE_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "challenge-01",
    title: "Wild Garage",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-02",
    title: "Hollow Hill",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 4, col: 0, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t11", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-03",
    title: "Hidden Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t11", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-04",
    title: "Tangled Detour",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-05",
    title: "Frozen Loop",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-06",
    title: "Stubborn Lot",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-07",
    title: "Crimson Loop",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-08",
    title: "Tight Lane",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-09",
    title: "Wild Yard",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-10",
    title: "Clever Passage",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" }
    ]
  }
];
