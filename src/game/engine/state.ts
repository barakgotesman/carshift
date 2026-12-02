import type { GameState, LevelDefinition } from "./types";

/**
 * Creates the starting state of a level from the vehicles' stored cells.
 *
 * @param level - A validated level.
 * @returns A fresh state with `moveCount` 0 (the level is not mutated).
 */
export function createInitialState(level: LevelDefinition): GameState {
  const positions: GameState["positions"] = {};
  for (const vehicle of level.vehicles) {
    positions[vehicle.id] = { row: vehicle.row, col: vehicle.col };
  }
  return { positions, moveCount: 0 };
}

/**
 * Produces a canonical string key for the board arrangement.
 *
 * Vehicles are sorted by id so the key does not depend on object key
 * order. `moveCount` is excluded on purpose: two states with the same
 * arrangement are the same puzzle position (important for the solver).
 *
 * @param state - State to serialize.
 * @returns A stable key such as `a:2,0|b:0,3`.
 */
export function serializeState(state: GameState): string {
  return Object.keys(state.positions)
    .sort()
    .map((id) => {
      const p = state.positions[id];
      return `${id}:${p?.row},${p?.col}`;
    })
    .join("|");
}
