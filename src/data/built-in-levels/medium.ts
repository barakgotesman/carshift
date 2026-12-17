import type { LevelDefinition } from "../../game/engine";

/** Bundled medium levels. Every layout is verified solvable by the test-suite. */
export const MEDIUM_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "medium-01",
    title: "Clever Plaza",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 3, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-02",
    title: "Brisk Gate",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-03",
    title: "Hasty Detour",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-04",
    title: "Stubborn Junction",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 3, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-05",
    title: "Tangled Dock",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-06",
    title: "Cunning Bypass",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-07",
    title: "Clever Bypass",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-08",
    title: "Narrowing Junction",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-09",
    title: "Silent Harbor",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-10",
    title: "Silent Hill",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 3, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-11",
    title: "Quiet Terminal",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-12",
    title: "Narrow Junction",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-13",
    title: "Stubborn Square",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-14",
    title: "Wild Bridge",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-15",
    title: "Neon Harbor",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-16",
    title: "Jagged Quarter",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-17",
    title: "Gritty Harbor",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-18",
    title: "Velvet Harbor",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-19",
    title: "Amber Passage",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-20",
    title: "Hidden Yard",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-21",
    title: "Brisk Loop",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 3, length: 3, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-22",
    title: "Jagged Ramp",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-23",
    title: "Hollow Lot",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-24",
    title: "Winding Lot",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-25",
    title: "Golden Hill",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-26",
    title: "Clever Lane",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-27",
    title: "Hasty Ramp",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-28",
    title: "Broken Alley",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-29",
    title: "Jagged Market",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-30",
    title: "Broken Plaza",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-31",
    title: "Amber Harbor",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-32",
    title: "Narrow Station",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-33",
    title: "Velvet Garage",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-34",
    title: "Polar Shortcut",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-35",
    title: "Winding Gate",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-36",
    title: "Winding Plaza",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-37",
    title: "Rainy Lot",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-38",
    title: "Brisk Bypass",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-39",
    title: "Narrow Hill",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-40",
    title: "Dusty Market",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-41",
    title: "Distant Quarter",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-42",
    title: "Lazy Junction",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-43",
    title: "Polar Alley",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-44",
    title: "Foggy Loop",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" }
    ],
    obstacles: [
      { kind: "wreck", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { kind: "rock", row: 1, col: 3 }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-45",
    title: "Dusty Garage",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-46",
    title: "Cunning Market",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c13", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-47",
    title: "Muddy Quarter",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-48",
    title: "Narrow Ramp",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-49",
    title: "Wild Route",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-50",
    title: "Broken Square",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-51",
    title: "Patient Depot",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-52",
    title: "Rainy Terminal",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-53",
    title: "Crooked Detour",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "medium-54",
    title: "Muddy Depot",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "medium",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ],
    obstacles: [
      { kind: "wreck", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { kind: "rock", row: 0, col: 2 },
      { kind: "rock", row: 5, col: 4 }
    ]
  }
];
