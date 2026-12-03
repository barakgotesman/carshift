/**
 * Compact, allocation-free view of a level used by the fast searches (the solver and the
 * state-space explorer). A vehicle never leaves its lane, so a board is just one number per
 * vehicle: its coordinate along its own axis.
 */
import type { LevelDefinition } from "../engine";

/** Static facts about one vehicle, indexed in level order. */
export interface VehicleInfo {
  horizontal: boolean;
  length: number;
  /** Fixed row (horizontal vehicle) or fixed column (vertical vehicle). */
  line: number;
  /** Number of distinct positions along its axis. */
  span: number;
  /** Axis coordinate at the start (column if horizontal, row if vertical). */
  start: number;
}

/**
 * Reads the level into compact vehicle records.
 *
 * @param level - Level to read.
 * @returns The records, or `undefined` when a vehicle does not fit on the board or two
 *   vehicles overlap at the start (a validated level never does).
 */
export function readVehicles(level: LevelDefinition): VehicleInfo[] | undefined {
  const { rows, cols } = level.board;
  const occupied = new Uint8Array(rows * cols);
  const infos: VehicleInfo[] = [];
  for (const vehicle of level.vehicles) {
    const horizontal = vehicle.orientation === "horizontal";
    const span = (horizontal ? cols : rows) - vehicle.length + 1;
    const line = horizontal ? vehicle.row : vehicle.col;
    const start = horizontal ? vehicle.col : vehicle.row;
    const lineLimit = horizontal ? rows : cols;
    if (span < 1 || line < 0 || line >= lineLimit || start < 0 || start >= span) return undefined;
    for (let k = 0; k < vehicle.length; k++) {
      const cell = horizontal ? line * cols + start + k : (start + k) * cols + line;
      if (occupied[cell]) return undefined;
      occupied[cell] = 1;
    }
    infos.push({ horizontal, length: vehicle.length, line, span, start });
  }
  return infos;
}

/**
 * Finds the escape vehicle's winning coordinate along its axis. This is the
 * same rule as the engine's `isSolved` (leading end flush with the exit edge),
 * restated as one number so the search can test it with a single comparison.
 *
 * @param level - Level to read.
 * @param infos - Vehicle records in level order.
 * @returns The escape vehicle's index and winning axis coordinate; `-1` for
 *   either when there is no escape vehicle or it cannot reach the exit.
 */
export function findGoal(
  level: LevelDefinition,
  infos: readonly VehicleInfo[],
): { index: number; goal: number } {
  const index = level.vehicles.findIndex((v) => v.id === level.escapeVehicleId);
  const info = infos[index];
  if (!info) return { index: -1, goal: -1 };
  const { rows, cols, exit } = level.board;
  switch (exit.side) {
    case "right":
      return { index, goal: info.horizontal ? cols - info.length : -1 };
    case "left":
      return { index, goal: info.horizontal ? 0 : -1 };
    case "bottom":
      return { index, goal: info.horizontal ? -1 : rows - info.length };
    case "top":
      return { index, goal: info.horizontal ? -1 : 0 };
  }
}
