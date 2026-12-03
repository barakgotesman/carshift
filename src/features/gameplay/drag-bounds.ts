import {
  findVehicle,
  getLegalMoves,
  type GameState,
  type LevelDefinition,
} from "../../game/engine";
import type { DragBounds } from "../../game/rendering";

/**
 * Computes how far a vehicle may be dragged, using only the engine's legal
 * moves. Because legal moves already stop at the first obstacle, the range
 * ends exactly at the cell before a blocking vehicle (or the board edge).
 *
 * @param level - Static level data.
 * @param state - Current engine state (the source of truth, not the visuals).
 * @param vehicleId - Vehicle being dragged.
 * @returns The drag range, or `undefined` if the vehicle cannot slide at all.
 */
export function computeDragBounds(
  level: LevelDefinition,
  state: GameState,
  vehicleId: string,
): DragBounds | undefined {
  const vehicle = findVehicle(level, vehicleId);
  const position = state.positions[vehicleId];
  if (!vehicle || !position) return undefined;
  const moves = getLegalMoves(level, state).filter((m) => m.vehicleId === vehicleId);
  if (moves.length === 0) return undefined;
  // A horizontal vehicle slides along columns, a vertical one along rows.
  const axis = vehicle.orientation === "horizontal" ? "col" : "row";
  const targets = moves.map((m) => (axis === "col" ? m.toCol : m.toRow));
  return {
    axis,
    start: position[axis],
    min: Math.min(position[axis], ...targets),
    max: Math.max(position[axis], ...targets),
  };
}
