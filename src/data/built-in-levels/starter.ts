import type { LevelDefinition } from "../../game/engine";

/** Bundled starter levels. Every layout is verified solvable by the test-suite. */
export const STARTER_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "starter-01",
    title: "Hasty Junction",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-02",
    title: "Cunning Detour",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-03",
    title: "Wild Plaza",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-04",
    title: "Quiet Harbor",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-05",
    title: "Wild Bypass",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-06",
    title: "Frozen Hill",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-07",
    title: "Rusty Terminal",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-08",
    title: "Dusty Shortcut",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-09",
    title: "Muddy Plaza",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-10",
    title: "Polar Passage",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-11",
    title: "Wild Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-12",
    title: "Jagged Hill",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-13",
    title: "Crooked Passage",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-14",
    title: "Patient Hill",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-15",
    title: "Lazy Bypass",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-16",
    title: "Clever Square",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-17",
    title: "Patient Shortcut",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-18",
    title: "Broken Maze",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-19",
    title: "Velvet Quarter",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-20",
    title: "Silent Square",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-21",
    title: "Velvet Passage",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-22",
    title: "Silent Bypass",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-23",
    title: "Muddy Bypass",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-24",
    title: "Cunning Lane",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-25",
    title: "Patient Bypass",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-26",
    title: "Clever Station",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-27",
    title: "Amber Ramp",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-28",
    title: "Foggy Bridge",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-29",
    title: "Mellow Depot",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-30",
    title: "Patient Crossing",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-31",
    title: "Rusty Hill",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-32",
    title: "Iron Tunnel",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-33",
    title: "Brisk Garage",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-34",
    title: "Sleepy Ramp",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-35",
    title: "Velvet Yard",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-36",
    title: "Silent Lot",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-37",
    title: "Broken Detour",
    board: { rows: 6, cols: 6, exit: { side: "bottom", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-38",
    title: "Tight Lot",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 1 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" }
    ],
    obstacles: [
      { kind: "wreck", row: 4, col: 4, length: 2, orientation: "vertical" },
      { kind: "rock", row: 3, col: 4 }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-39",
    title: "Rusty Crossing",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-40",
    title: "Crimson Station",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-41",
    title: "Crimson Hill",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-42",
    title: "Amber Plaza",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-43",
    title: "Tangled Passage",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-44",
    title: "Broken Loop",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-45",
    title: "Copper Loop",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-46",
    title: "Sunken Lane",
    board: { rows: 6, cols: 6, exit: { side: "left", index: 3 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-47",
    title: "Rainy Detour",
    board: { rows: 6, cols: 6, exit: { side: "top", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "starter-48",
    title: "Quiet Junction",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 4 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ],
    obstacles: [
      { kind: "rock", row: 1, col: 3 }
    ]
  }
];
