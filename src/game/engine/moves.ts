import { buildOccupancy, isPlacementClear } from "./occupancy";
import type {
  GameState,
  LevelDefinition,
  Move,
  VehicleDefinition,
  VehiclePosition,
} from "./types";

/**
 * Finds a vehicle definition by id.
 *
 * @param level - Level to search.
 * @param vehicleId - Id of the vehicle.
 * @returns The vehicle, or `undefined` if the id is unknown.
 */
export function findVehicle(
  level: LevelDefinition,
  vehicleId: string,
): VehicleDefinition | undefined {
  return level.vehicles.find((v) => v.id === vehicleId);
}

/**
 * Lists every legal move from a state: each vehicle sliding any positive
 * distance in either direction along its axis, stopping before the first
 * obstacle or board edge.
 *
 * @param level - Static level data.
 * @param state - Current state.
 * @returns Legal moves in a deterministic order: level vehicle order; for
 *   each vehicle, up/left slides before down/right slides, nearest first.
 */
export function getLegalMoves(level: LevelDefinition, state: GameState): Move[] {
  const moves: Move[] = [];
  for (const vehicle of level.vehicles) {
    const from = state.positions[vehicle.id];
    if (!from) continue;
    // Exclude the vehicle itself so it never blocks its own sliding path.
    const grid = buildOccupancy(level, state, vehicle.id);
    // A horizontal vehicle moves along columns; a vertical one along rows.
    const stepRow = vehicle.orientation === "vertical" ? 1 : 0;
    const stepCol = vehicle.orientation === "horizontal" ? 1 : 0;

    for (const direction of [-1, 1]) {
      // Extend the slide one cell at a time; the first blocked cell ends it,
      // because the vehicle cannot jump over an obstacle.
      for (let distance = 1; ; distance++) {
        const to: VehiclePosition = {
          row: from.row + direction * distance * stepRow,
          col: from.col + direction * distance * stepCol,
        };
        if (!isPlacementClear(level, grid, vehicle, to)) break;
        moves.push({
          vehicleId: vehicle.id,
          fromRow: from.row,
          fromCol: from.col,
          toRow: to.row,
          toCol: to.col,
        });
      }
    }
  }
  return moves;
}

/**
 * Checks whether a move is legal in a state, including that every cell
 * along the path (not just the destination) is clear.
 *
 * @param level - Static level data.
 * @param state - Current state.
 * @param move - Proposed move.
 * @returns `true` if the move can be applied.
 */
export function canApplyMove(
  level: LevelDefinition,
  state: GameState,
  move: Move,
): boolean {
  const vehicle = findVehicle(level, move.vehicleId);
  const current = state.positions[move.vehicleId];
  if (!vehicle || !current) return false;
  // The move must start where the vehicle really is (rejects stale moves).
  if (current.row !== move.fromRow || current.col !== move.fromCol) return false;

  const deltaRow = move.toRow - move.fromRow;
  const deltaCol = move.toCol - move.fromCol;
  if (deltaRow === 0 && deltaCol === 0) return false;
  // Vehicles may only slide along their own axis: no diagonal, no sideways.
  if (vehicle.orientation === "horizontal" ? deltaRow !== 0 : deltaCol !== 0) {
    return false;
  }

  const grid = buildOccupancy(level, state, vehicle.id);
  const distance = Math.abs(deltaRow + deltaCol);
  const unitRow = Math.sign(deltaRow);
  const unitCol = Math.sign(deltaCol);
  // Verify each intermediate position so the vehicle cannot pass through others.
  for (let step = 1; step <= distance; step++) {
    const position = {
      row: move.fromRow + unitRow * step,
      col: move.fromCol + unitCol * step,
    };
    if (!isPlacementClear(level, grid, vehicle, position)) return false;
  }
  return true;
}

/**
 * Applies a legal move and returns the next state. Inputs are not mutated.
 *
 * @param level - Static level data.
 * @param state - Current state.
 * @param move - Move to apply.
 * @returns A new state with the vehicle moved and `moveCount` incremented.
 * @throws Error if the move is not legal (check with {@link canApplyMove}).
 */
export function applyMove(
  level: LevelDefinition,
  state: GameState,
  move: Move,
): GameState {
  if (!canApplyMove(level, state, move)) {
    throw new Error(
      `Illegal move: vehicle "${move.vehicleId}" from (${move.fromRow},${move.fromCol}) to (${move.toRow},${move.toCol}).`,
    );
  }
  return {
    positions: {
      ...state.positions,
      [move.vehicleId]: { row: move.toRow, col: move.toCol },
    },
    moveCount: state.moveCount + 1,
  };
}
