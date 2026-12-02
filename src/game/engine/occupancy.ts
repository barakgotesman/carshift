import type {
  GameState,
  LevelDefinition,
  VehicleDefinition,
  VehiclePosition,
} from "./types";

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
 * Builds the occupancy grid for a state.
 *
 * Cells that fall outside the board are skipped rather than throwing, so
 * the function is safe to call on data that has not been validated yet.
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
