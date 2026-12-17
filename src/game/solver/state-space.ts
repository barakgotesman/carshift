import type { GameState, LevelDefinition } from "../engine";
import { findGoal, readVehicles, staticMask } from "./compact";

/**
 * Every board reachable from a level's starting arrangement, with the moves that connect them.
 *
 * Boards are numbered in discovery order (breadth-first from the start, trying moves in the same
 * order as the engine's `getLegalMoves`), so the numbering is deterministic.
 */
export interface StateSpace {
  /** Number of boards found. Board 0 is the starting arrangement. */
  count: number;
  /** For board `i`, its neighbours are `neighbours[neighbourStart[i] .. neighbourStart[i + 1])`. */
  neighbourStart: Int32Array;
  neighbours: Int32Array;
  /** Boards where the escape vehicle has reached the exit, in ascending order. */
  solved: number[];
  /**
   * Builds the engine-style positions of one board.
   *
   * @param index - Board number.
   * @returns Positions keyed by vehicle id.
   */
  positionsOf(index: number): GameState["positions"];
}

/**
 * Explores the whole set of boards reachable from a level, up to a cap.
 *
 * This does the same job as walking `getLegalMoves` with string keys, but stores each board as
 * one byte per vehicle and keys it with a single number, which makes it dozens of times faster.
 * Results match that simpler approach exactly: same board numbering, same neighbour order, and
 * when the cap is reached, moves to new boards are skipped (moves to known boards are kept).
 *
 * @param level - A validated level.
 * @param maxStates - Most boards to keep; larger spaces are explored only partially.
 * @returns The explored space, or `undefined` when the level's geometry is invalid.
 */
export function exploreStateSpace(level: LevelDefinition, maxStates: number): StateSpace | undefined {
  const infos = readVehicles(level);
  if (!infos) return undefined;
  const { rows, cols } = level.board;
  const n = infos.length;
  const { index: escapeIndex, goal } = findGoal(level, infos);

  // Mixed-radix key (see the solver); string keys only for boards too large for exact numbers.
  const weights = new Array<number>(n);
  let radixProduct = 1;
  for (let i = n - 1; i >= 0; i--) {
    weights[i] = radixProduct;
    radixProduct *= infos[i]?.span ?? 1;
  }
  const numericKeys = radixProduct <= Number.MAX_SAFE_INTEGER;

  // One row of `n` bytes per board; a plain array of rows keeps growth simple for this offline-ish use.
  const states: Uint8Array[] = [Uint8Array.from(infos, (info) => info.start)];
  const keyOf = (state: Uint8Array): number | string => {
    if (!numericKeys) return String.fromCharCode(...state);
    let key = 0;
    for (let i = 0; i < n; i++) key += (state[i] ?? 0) * (weights[i] ?? 0);
    return key;
  };
  const seen = new Map<number | string, number>([[keyOf(states[0] as Uint8Array), 0]]);

  const start: number[] = [];
  const neighbourList: number[] = [];
  const occupancy = new Uint16Array(rows * cols);
  // Rocks and broken cars are always there: each board starts from them instead of an empty grid.
  const blocks = staticMask(level);

  for (let head = 0; head < states.length; head++) {
    start.push(neighbourList.length);
    const state = states[head] as Uint8Array;

    if (blocks) occupancy.set(blocks);
    else occupancy.fill(0);
    for (let i = 0; i < n; i++) {
      const info = infos[i];
      if (!info) continue;
      const at = state[i] ?? 0;
      for (let k = 0; k < info.length; k++) {
        occupancy[info.horizontal ? info.line * cols + at + k : (at + k) * cols + info.line] = i + 1;
      }
    }
    const baseKey = numericKeys ? (keyOf(state) as number) : 0;

    for (let i = 0; i < n; i++) {
      const info = infos[i];
      if (!info) continue;
      const at = state[i] ?? 0;
      const stride = info.horizontal ? 1 : cols;
      const origin = info.horizontal ? info.line * cols : info.line;
      const limit = info.horizontal ? cols : rows;
      // Same order as `getLegalMoves`: toward the start first, then the end; nearest first.
      for (let direction = -1; direction <= 1; direction += 2) {
        let edge = direction === -1 ? at - 1 : at + info.length;
        for (; edge >= 0 && edge < limit && occupancy[origin + edge * stride] === 0; edge += direction) {
          const to = direction === -1 ? edge : edge - info.length + 1;
          let key: number | string;
          let next: Uint8Array | undefined;
          if (numericKeys) {
            key = baseKey + (to - at) * (weights[i] ?? 0);
          } else {
            next = Uint8Array.from(state);
            next[i] = to;
            key = keyOf(next);
          }
          let index = seen.get(key);
          if (index === undefined) {
            // Over the cap: the move is dropped, exactly as if the board did not exist.
            if (states.length >= maxStates) continue;
            index = states.length;
            seen.set(key, index);
            const board = next ?? Uint8Array.from(state);
            board[i] = to;
            states.push(board);
          }
          neighbourList.push(index);
        }
      }
    }
  }
  start.push(neighbourList.length);

  const solved: number[] = [];
  if (escapeIndex >= 0) {
    states.forEach((state, index) => {
      if (state[escapeIndex] === goal) solved.push(index);
    });
  }

  return {
    count: states.length,
    neighbourStart: Int32Array.from(start),
    neighbours: Int32Array.from(neighbourList),
    solved,
    positionsOf(index) {
      const state = states[index] as Uint8Array;
      const positions: GameState["positions"] = {};
      level.vehicles.forEach((vehicle, i) => {
        const info = infos[i];
        const at = state[i] ?? 0;
        positions[vehicle.id] = info?.horizontal
          ? { row: info.line, col: at }
          : { row: at, col: info?.line ?? 0 };
      });
      return positions;
    },
  };
}
