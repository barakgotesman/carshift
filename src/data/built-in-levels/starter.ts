import type { LevelDefinition } from "../../game/engine";

/** Bundled starter levels. Every layout is verified solvable by the test-suite. */
export const STARTER_LEVELS: readonly LevelDefinition[] = [
  {
    schemaVersion: 1,
    id: "starter-01",
    title: "First Slide",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 0, col: 2, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 4, length: 2, orientation: "horizontal" },
    ],
  },
  {
    schemaVersion: 1,
    id: "starter-02",
    title: "Step Aside",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 1, col: 3, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 1, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 3, col: 5, length: 2, orientation: "vertical" },
    ],
  },
  {
    schemaVersion: 1,
    id: "starter-03",
    title: "Open Road",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
      { id: "c2", kind: "car", row: 4, col: 3, length: 2, orientation: "horizontal" },
      { id: "c3", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 0, col: 3, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 2, col: 4, length: 2, orientation: "vertical" },
    ],
  },
  {
    schemaVersion: 1,
    id: "starter-04",
    title: "Side Street",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles: [
      { id: "escape", kind: "escape", row: 2, col: 2, length: 2, orientation: "horizontal" },
      { id: "c1", kind: "car", row: 4, col: 2, length: 2, orientation: "horizontal" },
      { id: "c2", kind: "car", row: 0, col: 0, length: 2, orientation: "vertical" },
      { id: "c3", kind: "car", row: 2, col: 1, length: 2, orientation: "vertical" },
      { id: "c4", kind: "car", row: 1, col: 4, length: 2, orientation: "vertical" },
      { id: "c5", kind: "car", row: 0, col: 2, length: 2, orientation: "horizontal" },
      { id: "c6", kind: "car", row: 4, col: 0, length: 2, orientation: "vertical" },
    ],
  },
];
