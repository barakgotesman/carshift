import type { LevelDefinition } from "../../game/engine";

/** Bundled easy levels. Every layout is verified solvable by the test-suite. */
export const EASY_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "easy-01",
    title: "Tight Harbor",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-02",
    title: "Lazy Loop",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-03",
    title: "Tangled Ramp",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-04",
    title: "Frozen Quarter",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-05",
    title: "Sunken Terminal",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-06",
    title: "Narrowing Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-07",
    title: "Dusty Dock",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-08",
    title: "Broken Garage",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-09",
    title: "Rusty Lot",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-10",
    title: "Brisk Bridge",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-11",
    title: "Stubborn Ramp",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-12",
    title: "Hidden Lane",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-13",
    title: "Wild Square",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-14",
    title: "Wild Gate",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-15",
    title: "Clever Ferry",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-16",
    title: "Brisk Ferry",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-17",
    title: "Tight Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-18",
    title: "Jagged Terminal",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-19",
    title: "Golden Lot",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-20",
    title: "Brisk Junction",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-21",
    title: "Gritty Detour",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-22",
    title: "Winding Yard",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-23",
    title: "Copper Station",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-24",
    title: "Rainy Lane",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-25",
    title: "Frozen Terminal",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-26",
    title: "Narrow Route",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-27",
    title: "Crooked Shortcut",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-28",
    title: "Foggy Crossing",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-29",
    title: "Muddy Market",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-30",
    title: "Foggy Square",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-31",
    title: "Quiet Dock",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-32",
    title: "Copper Passage",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-33",
    title: "Amber Ferry",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-34",
    title: "Foggy Maze",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-35",
    title: "Hidden Gate",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-36",
    title: "Copper Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-37",
    title: "Jagged Bypass",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-38",
    title: "Rainy Bypass",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-39",
    title: "Stubborn Bypass",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 4, col: 0, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-40",
    title: "Muddy Square",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-41",
    title: "Neon Quarter",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-42",
    title: "Stubborn Harbor",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" }
    ],
    obstacles: [
      { kind: "wreck", row: 0, col: 4, length: 2, orientation: "vertical" },
      { kind: "rock", row: 5, col: 0 },
      { kind: "rock", row: 3, col: 5 }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-43",
    title: "Brisk Market",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-44",
    title: "Patient Yard",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 1, col: 3, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-45",
    title: "Rusty Shortcut",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-46",
    title: "Rainy Gate",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-47",
    title: "Neon Tower",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 2, col: 1, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-48",
    title: "Distant Plaza",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-49",
    title: "Crooked Lane",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-50",
    title: "Neon Detour",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-51",
    title: "Midnight Plaza",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "easy-52",
    title: "Winding Market",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "easy",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" }
    ],
    obstacles: [
      { kind: "rock", row: 1, col: 1 },
      { kind: "rock", row: 4, col: 1 }
    ]
  }
];
