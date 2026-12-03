import type { LevelDefinition } from "../../game/engine";

/** Bundled expert levels. Every layout is verified solvable by the test-suite. */
export const EXPERT_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "expert-01",
    title: "Winding Tunnel",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-02",
    title: "Winding Lane",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-03",
    title: "Hollow Quarter",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-04",
    title: "Silent Loop",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-05",
    title: "Narrow Square",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-06",
    title: "Silent Bridge",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-07",
    title: "Brisk Crossing",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-08",
    title: "Tangled Ferry",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-09",
    title: "Crimson Shortcut",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-10",
    title: "Hasty Gate",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-11",
    title: "Narrowing Garage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-12",
    title: "Mellow Ramp",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-13",
    title: "Cunning Tower",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-14",
    title: "Foggy Tower",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-15",
    title: "Brisk Lane",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-16",
    title: "Copper Hill",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-17",
    title: "Foggy Bypass",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-18",
    title: "Iron Terminal",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-19",
    title: "Mellow Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 2, col: 1, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-20",
    title: "Quiet Yard",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-21",
    title: "Hollow Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-22",
    title: "Bright Dock",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-23",
    title: "Hollow Passage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-24",
    title: "Distant Maze",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-25",
    title: "Distant Yard",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-26",
    title: "Crooked Square",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-27",
    title: "Quiet Quarter",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-28",
    title: "Distant Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "t8", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-29",
    title: "Sleepy Ferry",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-30",
    title: "Iron Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-31",
    title: "Lazy Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-32",
    title: "Gritty Market",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-33",
    title: "Distant Garage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-34",
    title: "Tight Ramp",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-35",
    title: "Hidden Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-36",
    title: "Polar Gate",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "expert-37",
    title: "Crooked Crossing",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "expert",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" }
    ]
  }
];
