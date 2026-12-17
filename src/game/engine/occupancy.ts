import type {
  GameState,
  LevelDefinition,
  StaticBlock,
  VehicleDefinition,
  VehiclePosition,
} from "./types";

/**
 * Marker written into the occupancy grid for a cell held by a rock or a broken car. It is not a
 * vehicle id: callers that look cells up as vehicles must skip it (see {@link isObstacleId}).
 */
export const OBSTACLE_ID = "#obstacle";

/**
 * Tells whether an occupancy-grid entry is a fixed block rather than a vehicle.
 *
 * @param id - An entry of the grid.
 * @returns `true` for the obstacle marker.
 */
export function isObstacleId(id: string | null | undefined): boolean {
  return id === OBSTACLE_ID;
}

/** A single board cell. */
export interface Cell {
  row: number;
  col: number;
}

/** Grid of vehicle ids (or `null` for empty), indexed `[row][col]`. */
export type OccupancyGrid = (string | null)[][];

/**
 * Lists the cells a vehicle covers when its top-left cell is at `position`.
 *
 * @param vehicle - Static vehicle data (orientation and length).
 * @param position - Top-most / left-most cell of the vehicle.
 * @returns The occupied cells, ordered from the top/left end.
 */
export function getVehicleCells(
  vehicle: Pick<VehicleDefinition, "orientation" | "length">,
  position: VehiclePosition,
): Cell[] {
  const cells: Cell[] = [];
  for (let i = 0; i < vehicle.length; i++) {
    // A horizontal vehicle extends along columns, a vertical one along rows.
    cells.push(
      vehicle.orientation === "horizontal"
        ? { row: position.row, col: position.col + i }
        : { row: position.row + i, col: position.col },
    );
  }
  return cells;
}

/**
 * Lists the cells one fixed block covers.
 *
 * @param block - A rock or a wreck.
 * @returns One cell for a rock, `length` cells in a line for a wreck.
 */
export function blockCells(block: StaticBlock): Cell[] {
  if (block.kind === "rock") return [{ row: block.row, col: block.col }];
  return getVehicleCells(block, block);
}

/**
 * Lists every cell held by a fixed block of the level.
 *
 * @param level - Level that may have `obstacles`.
 * @returns The blocked cells (empty for a level without blocks). Cells may lie outside the board
 *   on data that has not been validated yet.
 */
export function obstacleCells(level: Pick<LevelDefinition, "obstacles">): Cell[] {
  const cells: Cell[] = [];
  for (const block of level.obstacles ?? []) cells.push(...blockCells(block));
  return cells;
}

/**
 * Builds the occupancy grid for a state.
 *
 * Cells that fall outside the board are skipped rather than throwing, so
 * the function is safe to call on data that has not been validated yet.
 * Cells held by rocks or broken cars hold {@link OBSTACLE_ID}.
 *
 * @param level - Level providing board size and vehicle metadata.
 * @param state - State providing current vehicle positions.
 * @param ignoreVehicleId - Vehicle to leave out (used to test its own moves).
 * @returns A fresh grid; the inputs are never mutated.
 */
export function buildOccupancy(
  level: LevelDefinition,
  state: GameState,
  ignoreVehicleId?: string,
): OccupancyGrid {
  const { rows, cols } = level.board;
  const grid: OccupancyGrid = Array.from({ length: rows }, () =>
    Array<string | null>(cols).fill(null),
  );
  // Fixed blocks first: they are always there, and a vehicle never overlaps one in a valid level.
  for (const { row, col } of obstacleCells(level)) {
    const gridRow = grid[row];
    if (gridRow && col >= 0 && col < cols) gridRow[col] = OBSTACLE_ID;
  }
  for (const vehicle of level.vehicles) {
    if (vehicle.id === ignoreVehicleId) continue;
    const position = state.positions[vehicle.id];
    if (!position) continue;
    for (const { row, col } of getVehicleCells(vehicle, position)) {
      const gridRow = grid[row];
      if (gridRow && col >= 0 && col < cols) gridRow[col] = vehicle.id;
    }
  }
  return grid;
}

/**
 * Checks whether a vehicle placed at `position` fits on the board and
 * touches only empty cells of `grid`.
 *
 * @param level - Level providing board size.
 * @param grid - Occupancy grid that already excludes the moving vehicle.
 * @param vehicle - The vehicle being placed.
 * @param position - Candidate top-left cell.
 * @returns `true` if every covered cell is on the board and empty.
 */
export function isPlacementClear(
  level: LevelDefinition,
  grid: OccupancyGrid,
  vehicle: Pick<VehicleDefinition, "orientation" | "length">,
  position: VehiclePosition,
): boolean {
  const { rows, cols } = level.board;
  return getVehicleCells(vehicle, position).every(
    ({ row, col }) =>
      row >= 0 && row < rows && col >= 0 && col < cols && grid[row]?.[col] === null,
  );
}
