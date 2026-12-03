import type { LevelDefinition } from "../../game/engine";

/** Bundled challenge levels. Every layout is verified solvable by the test-suite. */
export const CHALLENGE_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "challenge-01",
    title: "Wild Garage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 2
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 1
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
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
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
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
  },
  {
    schemaVersion: 1,
    id: "challenge-11",
    title: "Clever Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-12",
    title: "Muddy Ferry",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-13",
    title: "Crooked Gate",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-14",
    title: "Hidden Crossing",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-15",
    title: "Cunning Hill",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-16",
    title: "Copper Detour",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-17",
    title: "Wild Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-18",
    title: "Rusty Detour",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t11", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-19",
    title: "Wild Passage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t11", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-20",
    title: "Dusty Station",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 4, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-21",
    title: "Iron Gate",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "t11", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-22",
    title: "Jagged Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-23",
    title: "Winding Maze",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-24",
    title: "Velvet Plaza",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 3, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-25",
    title: "Tangled Square",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-26",
    title: "Tight Bypass",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-27",
    title: "Bright Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-28",
    title: "Bright Ramp",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-29",
    title: "Mellow Maze",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-30",
    title: "Crimson Detour",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-31",
    title: "Narrow Tower",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t8", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-32",
    title: "Hollow Maze",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-33",
    title: "Brisk Passage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-34",
    title: "Mellow Ferry",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-35",
    title: "Patient Square",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-36",
    title: "Narrow Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-37",
    title: "Hollow Yard",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "t2", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-38",
    title: "Neon Terminal",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t11", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-39",
    title: "Crooked Ferry",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "t11", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-40",
    title: "Hasty Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-41",
    title: "Golden Market",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t2", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 4, col: 0, length: 3, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-42",
    title: "Iron Detour",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-43",
    title: "Cunning Crossing",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 3, col: 0, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 4, length: 2, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 0, col: 1, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t11", kind: "truck", row: 0, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-44",
    title: "Tight Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-45",
    title: "Tight Bridge",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-46",
    title: "Wild Depot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-47",
    title: "Cunning Harbor",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-48",
    title: "Sleepy Alley",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c13", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-49",
    title: "Patient Plaza",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t9", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-50",
    title: "Narrow Loop",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-51",
    title: "Polar Garage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-52",
    title: "Tangled Gate",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 2, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-53",
    title: "Broken Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-54",
    title: "Dusty Lot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-55",
    title: "Golden Passage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "t6", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-56",
    title: "Winding Station",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-57",
    title: "Neon Maze",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "t12", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-58",
    title: "Frozen Market",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 3, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-59",
    title: "Tangled Depot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-60",
    title: "Narrow Depot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "t6", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c7", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-61",
    title: "Narrow Quarter",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 4, col: 0, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "t12", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-62",
    title: "Crimson Quarter",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-63",
    title: "Bright Crossing",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 1, col: 0, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-64",
    title: "Jagged Bridge",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 2, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-65",
    title: "Tight Station",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 1, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 2, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "t7", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-66",
    title: "Muddy Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 3, col: 2, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "t7", kind: "truck", row: 4, col: 3, length: 3, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-67",
    title: "Winding Ramp",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 5, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-68",
    title: "Tangled Hill",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-69",
    title: "Hasty Square",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t9", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "t11", kind: "truck", row: 5, col: 3, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-70",
    title: "Tangled Plaza",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 1
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 1, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 0, col: 5, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 0, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c13", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-71",
    title: "Hasty Passage",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-72",
    title: "Hidden Hill",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c13", kind: "car", row: 3, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-73",
    title: "Silent Quarter",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 4, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "t4", kind: "truck", row: 3, col: 1, length: 3, orientation: "vertical" },
      { id: "c5", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c12", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c13", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-74",
    title: "Wild Junction",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 1, col: 1, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 3, col: 2, length: 2, orientation: "vertical" },
      { id: "t10", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "t12", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-75",
    title: "Tangled Lot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 1, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-76",
    title: "Patient Lot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c1", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 2, col: 2, length: 2, orientation: "vertical" },
      { id: "t4", kind: "truck", row: 0, col: 0, length: 3, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 3, col: 1, length: 2, orientation: "vertical" },
      { id: "c6", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 1, col: 1, length: 3, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "t12", kind: "truck", row: 3, col: 0, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-77",
    title: "Cunning Lot",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 2, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-78",
    title: "Mellow Quarter",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 3, col: 5, length: 3, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-79",
    title: "Muddy Alley",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 4
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 0, col: 3, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 1, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "horizontal" },
      { id: "c5", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 1, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 3, col: 1, length: 2, orientation: "horizontal" },
      { id: "c12", kind: "car", row: 2, col: 4, length: 2, orientation: "horizontal" },
      { id: "c13", kind: "car", row: 3, col: 3, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-80",
    title: "Muddy Tunnel",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 1, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 3, col: 0, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-81",
    title: "Tight Tower",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 1, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 3, length: 2, orientation: "horizontal" },
      { id: "c10", kind: "car", row: 2, col: 5, length: 2, orientation: "vertical" },
      { id: "c11", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-82",
    title: "Frozen Ferry",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "bottom",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 1, col: 2, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 0, col: 2, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 4, col: 1, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 5, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 4, col: 4, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-83",
    title: "Midnight Market",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "top",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 3, length: 2, orientation: "vertical" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "vertical" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "t3", kind: "truck", row: 5, col: 1, length: 3, orientation: "horizontal" },
      { id: "c4", kind: "car", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "t5", kind: "truck", row: 1, col: 2, length: 3, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c7", kind: "car", row: 3, col: 4, length: 2, orientation: "horizontal" },
      { id: "c8", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c9", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
      { id: "c10", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c11", kind: "car", row: 0, col: 1, length: 2, orientation: "vertical" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-84",
    title: "Clever Tunnel",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "left",
        index: 3
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 3, col: 2, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 2, col: 2, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 2, col: 1, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 1, col: 0, length: 2, orientation: "horizontal" }
    ]
  },
  {
    schemaVersion: 1,
    id: "challenge-85",
    title: "Iron Maze",
    board: {
      rows: 6,
      cols: 6,
      exit: {
        side: "right",
        index: 2
      }
    },
    escapeVehicleId: "escape",
    difficulty: "challenge",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 1, length: 2, orientation: "horizontal" },
      { id: "t1", kind: "truck", row: 3, col: 1, length: 3, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 5, col: 4, length: 2, orientation: "horizontal" },
      { id: "t3", kind: "truck", row: 2, col: 0, length: 3, orientation: "vertical" },
      { id: "c4", kind: "car", row: 4, col: 3, length: 2, orientation: "vertical" },
      { id: "t5", kind: "truck", row: 1, col: 4, length: 3, orientation: "vertical" },
      { id: "c6", kind: "car", row: 5, col: 0, length: 2, orientation: "horizontal" },
      { id: "c7", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c8", kind: "car", row: 0, col: 0, length: 2, orientation: "horizontal" },
      { id: "c9", kind: "car", row: 0, col: 4, length: 2, orientation: "horizontal" },
      { id: "t10", kind: "truck", row: 1, col: 5, length: 3, orientation: "vertical" },
      { id: "c11", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" }
    ]
  }
];
