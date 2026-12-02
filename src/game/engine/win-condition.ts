import { findVehicle } from "./moves";
import type { GameState, LevelDefinition } from "./types";

/**
 * Decides whether the level is solved.
 *
 * The level is solved when the escape vehicle's leading end is flush
 * with the exit edge, i.e. nothing remains between it and the exit and
 * it can drive off the board. The renderer then animates it leaving.
 * The exit direction comes from level data, never from locale or art.
 *
 * @param level - Static level data.
 * @param state - State to test.
 * @returns `true` if the escape vehicle has reached its exit.
 */
export function isSolved(level: LevelDefinition, state: GameState): boolean {
  const escape = findVehicle(level, level.escapeVehicleId);
  const position = state.positions[level.escapeVehicleId];
  if (!escape || !position) return false;

  const { rows, cols, exit } = level.board;
  switch (exit.side) {
    case "right":
      return escape.orientation === "horizontal" && position.col + escape.length === cols;
    case "left":
      return escape.orientation === "horizontal" && position.col === 0;
    case "bottom":
      return escape.orientation === "vertical" && position.row + escape.length === rows;
    case "top":
      return escape.orientation === "vertical" && position.row === 0;
  }
}
