/** Public API of the pure puzzle engine (no React, Three.js, GSAP or DOM). */
export * from "./types";
export {
  OBSTACLE_ID,
  blockCells,
  buildOccupancy,
  getVehicleCells,
  isObstacleId,
  isPlacementClear,
  obstacleCells,
} from "./occupancy";
export type { Cell, OccupancyGrid } from "./occupancy";
export { applyMove, canApplyMove, findVehicle, getLegalMoves } from "./moves";
export { createInitialState, serializeState } from "./state";
export {
  validateLevel,
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
  MAX_OBSTACLES,
  MAX_VEHICLES,
} from "./validation";
export { isSolved } from "./win-condition";
