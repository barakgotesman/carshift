import {
  applyMove,
  createInitialState,
  getLegalMoves,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../../engine";
import { countDirectBlockers, exploreStateSpace } from "../../solver";
import type { Rng } from "../rng";

/** How many random moves compete at each step of the walk. */
const TOURNAMENT_SIZE = 3;

/**
 * Scrambles a level by sliding vehicles around at random.
 *
 * Every CarShift move is reversible (a vehicle that slid through free cells
 * can slide straight back), so any board reachable from a solvable board is
 * itself solvable. Walking away from a solved or known-good layout therefore
 * produces solvable puzzles by construction, instead of hoping that a random
 * layout happens to be solvable. The solver still has to confirm the result
 * and measure how hard it is.
 *
 * To avoid aimless shuffling, each step samples a few legal moves and keeps
 * the one that leaves the most vehicles in the escape lane, which pushes the
 * walk toward boards that actually need unblocking.
 *
 * @param level - Level whose starting positions are the walk's origin.
 * @param steps - Number of moves to make (fewer if the board runs out of moves).
 * @param rng - Random source.
 * @returns The state after the walk.
 */
export function randomWalk(level: LevelDefinition, steps: number, rng: Rng): GameState {
  let state = createInitialState(level);
  let previousMover: string | undefined;

  for (let step = 0; step < steps; step++) {
    // Moving the same vehicle twice in a row is just one longer slide, so
    // skipping it keeps the step count meaningful.
    const moves = getLegalMoves(level, state).filter((m) => m.vehicleId !== previousMover);
    if (moves.length === 0) break;

    let best: Move | undefined;
    let bestScore = -1;
    for (let i = 0; i < TOURNAMENT_SIZE; i++) {
      const move = rng.pick(moves);
      const score = countDirectBlockers(level, applyMove(level, state, move));
      if (score > bestScore) {
        best = move;
        bestScore = score;
      }
    }
    if (!best) break;
    state = applyMove(level, state, best);
    previousMover = best.vehicleId;
  }
  return state;
}

/**
 * Reverse-solves a level's whole state space and picks a board at a chosen
 * distance from the goal.
 *
 * Because every move is reversible, the boards reachable from the origin form
 * a connected graph in which "fewest moves to a solved board" is simply the
 * graph distance. A breadth-first search that starts from *all* solved
 * boards at once labels every board with that distance in a single pass, so
 * a board needing about N moves can be chosen directly instead of hoping a
 * random scramble ends up hard. (Random walks mostly wander back and forth
 * and yield trivial puzzles.)
 *
 * The distance is exact when the whole graph fits in `maxStates`; for larger
 * graphs it is an estimate, which is why the generator still re-solves the
 * chosen board with the real solver before accepting it.
 *
 * @param level - Level whose starting positions are the exploration's origin.
 * @param rng - Random source.
 * @param target - Wanted distance range, in moves.
 * @param maxStates - Cap on boards explored, so huge components stay cheap.
 * @returns A board whose distance is inside the target (the deepest one if
 *   the component is shallower), or `undefined` if no solved board was
 *   reachable within the cap.
 */
export function pickStateByDistance(
  level: LevelDefinition,
  rng: Rng,
  target: { min: number; max: number },
  maxStates: number,
): GameState | undefined {
  // Pass 1: discover the connected component and its edges (compact, so even large components
  // are cheap). Boards are numbered in discovery order and neighbours follow `getLegalMoves` order.
  const space = exploreStateSpace(level, maxStates);
  if (!space) return undefined;

  // Pass 2: multi-source BFS from every solved board.
  const distance = new Int32Array(space.count).fill(-1);
  const queue: number[] = [];
  for (const index of space.solved) {
    distance[index] = 0;
    queue.push(index);
  }
  if (queue.length === 0) return undefined;
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head] as number;
    const from = space.neighbourStart[current] as number;
    const to = space.neighbourStart[current + 1] as number;
    for (let at = from; at < to; at++) {
      const neighbour = space.neighbours[at] as number;
      if (distance[neighbour] === -1) {
        distance[neighbour] = (distance[current] as number) + 1;
        queue.push(neighbour);
      }
    }
  }

  // BFS order is non-decreasing in distance, so the last queued board is the deepest.
  const deepest = distance[queue[queue.length - 1] as number] as number;
  // Aim for a random depth inside the target, falling back to the deepest
  // available when the component is shallower than the target.
  const wanted = Math.min(deepest, rng.int(target.min, Math.max(target.min, target.max)));
  const matches: number[] = [];
  distance.forEach((d, index) => {
    if (d === wanted) matches.push(index);
  });
  return { positions: space.positionsOf(rng.pick(matches)), moveCount: 0 };
}
