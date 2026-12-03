import {
  createInitialState,
  getLegalMoves,
  isSolved,
  serializeState,
  type GameState,
  type LevelDefinition,
} from "../../src/game/engine";
import type { Rng } from "../../src/game/generator";

/**
 * The original, simple `pickStateByDistance` built on the engine's `getLegalMoves` and string
 * keys. Kept as an oracle: the optimised version must pick exactly the same board for the same
 * random stream. Far too slow for production use.
 *
 * @param level - Level whose starting positions are the exploration's origin.
 * @param rng - Random source.
 * @param target - Wanted distance range, in moves.
 * @param maxStates - Cap on boards explored.
 * @returns The chosen board, or `undefined` when no solved board was reachable.
 */
export function referencePickStateByDistance(
  level: LevelDefinition,
  rng: Rng,
  target: { min: number; max: number },
  maxStates: number,
): GameState | undefined {
  const origin = createInitialState(level);
  const states: GameState[] = [origin];
  const indexByKey = new Map<string, number>([[serializeState(origin), 0]]);
  const adjacency: number[][] = [];

  for (let head = 0; head < states.length; head++) {
    const state = states[head] as GameState;
    const neighbours: number[] = [];
    for (const move of getLegalMoves(level, state)) {
      const next: GameState = {
        positions: { ...state.positions, [move.vehicleId]: { row: move.toRow, col: move.toCol } },
        moveCount: 0,
      };
      const key = serializeState(next);
      let index = indexByKey.get(key);
      if (index === undefined) {
        if (states.length >= maxStates) continue;
        index = states.length;
        indexByKey.set(key, index);
        states.push(next);
      }
      neighbours.push(index);
    }
    adjacency[head] = neighbours;
  }

  const distance = new Int32Array(states.length).fill(-1);
  const queue: number[] = [];
  states.forEach((state, index) => {
    if (isSolved(level, state)) {
      distance[index] = 0;
      queue.push(index);
    }
  });
  if (queue.length === 0) return undefined;
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head] as number;
    for (const neighbour of adjacency[current] ?? []) {
      if (distance[neighbour] === -1) {
        distance[neighbour] = (distance[current] as number) + 1;
        queue.push(neighbour);
      }
    }
  }

  const deepest = distance[queue[queue.length - 1] as number] as number;
  const wanted = Math.min(deepest, rng.int(target.min, Math.max(target.min, target.max)));
  const matches: number[] = [];
  distance.forEach((d, index) => {
    if (d === wanted) matches.push(index);
  });
  const chosen = states[rng.pick(matches)];
  return chosen ? { positions: chosen.positions, moveCount: 0 } : undefined;
}
