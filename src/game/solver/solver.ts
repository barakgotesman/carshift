import {
  createInitialState,
  getLegalMoves,
  isSolved,
  serializeState,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../engine";

/** Limits and hooks that keep a search from freezing the UI. */
export interface SolverOptions {
  /** Maximum number of distinct states to discover before giving up. */
  maxVisitedStates?: number;
  /** Maximum wall-clock time for the search, in milliseconds. */
  timeLimitMs?: number;
  /** Aborting this signal stops the search; the result is reported as truncated. */
  signal?: AbortSignal;
}

/**
 * Outcome of a search.
 *
 * - `solvable: true` – `solution` is a shortest move sequence.
 * - `solvable: false, truncated: false` – the whole reachable space was
 *   explored: the level is proven unsolvable.
 * - `solvable: false, truncated: true` – a limit was hit (budget, time, or
 *   cancellation): the level is "not verified within the current search
 *   limit", which is NOT the same as unsolvable.
 */
export interface SolverResult {
  solvable: boolean;
  /** Shortest solution; empty when the level starts solved. */
  solution?: Move[];
  minimumMoves?: number;
  /** Distinct board states discovered (including the start). */
  visitedStates: number;
  elapsedMs: number;
  /** True when the search stopped early because of a limit or cancellation. */
  truncated: boolean;
  /** States whose legal moves were generated (extension used by difficulty metrics). */
  expandedStates: number;
  /** Total legal moves generated across expanded states (extension for branching factor). */
  legalMovesGenerated: number;
}

/** Default search budget: generous for 6x6 boards, still bounded. */
export const DEFAULT_MAX_VISITED_STATES = 500_000;
export const DEFAULT_TIME_LIMIT_MS = 10_000;

/** How many state expansions to run before offering to yield the thread. */
const YIELD_EVERY = 512;

/** A queued board together with its canonical key (avoids re-serializing). */
interface QueueNode {
  state: GameState;
  key: string;
}

/** How a discovered state was reached: its parent state key and the move used. */
interface ParentLink {
  parentKey: string;
  move: Move;
}

/**
 * Breadth-first search written as a generator so it can run to completion
 * synchronously or be driven in slices by an async caller.
 *
 * BFS expands all states 1 move away, then 2 moves, and so on, so the first
 * solved state found is reachable in the fewest possible moves. A `seen` set
 * of canonical state keys prevents revisiting arrangements (vehicles can
 * slide back and forth, so without it the search would loop forever).
 *
 * @param level - Level to solve.
 * @param options - Search limits.
 * @yields Periodically (every {@link YIELD_EVERY} expansions) so callers may
 *   hand control back to the event loop.
 * @returns The final {@link SolverResult}.
 */
function* searchLevel(
  level: LevelDefinition,
  options: SolverOptions,
): Generator<void, SolverResult, void> {
  const maxVisited = options.maxVisitedStates ?? DEFAULT_MAX_VISITED_STATES;
  const timeLimit = options.timeLimitMs ?? DEFAULT_TIME_LIMIT_MS;
  const startedAt = performance.now();

  const start = createInitialState(level);
  const startKey = serializeState(start);
  const seen = new Set<string>([startKey]);
  const parents = new Map<string, ParentLink>();
  const queue: QueueNode[] = [{ state: start, key: startKey }];
  let head = 0;
  let expandedStates = 0;
  let legalMovesGenerated = 0;

  /** Builds a result snapshot with the counters accumulated so far. */
  const result = (
    fields: Pick<SolverResult, "solvable" | "truncated"> & { solution?: Move[] },
  ): SolverResult => ({
    ...fields,
    ...(fields.solution ? { minimumMoves: fields.solution.length } : {}),
    visitedStates: seen.size,
    elapsedMs: performance.now() - startedAt,
    expandedStates,
    legalMovesGenerated,
  });

  if (isSolved(level, start)) {
    return result({ solvable: true, truncated: false, solution: [] });
  }

  while (head < queue.length) {
    // Limits are checked before each expansion so a slow level cannot overrun.
    if (options.signal?.aborted || performance.now() - startedAt >= timeLimit) {
      return result({ solvable: false, truncated: true });
    }
    const node = queue[head++];
    if (!node) break;

    const moves = getLegalMoves(level, node.state);
    expandedStates++;
    legalMovesGenerated += moves.length;

    for (const move of moves) {
      // Moves come from getLegalMoves, so they are already legal; building the
      // next state directly avoids re-validating each one. The verifier
      // replays the final solution through applyMove to prove consistency.
      const nextState: GameState = {
        positions: {
          ...node.state.positions,
          [move.vehicleId]: { row: move.toRow, col: move.toCol },
        },
        moveCount: node.state.moveCount + 1,
      };
      const key = serializeState(nextState);
      if (seen.has(key)) continue;
      if (seen.size >= maxVisited) {
        return result({ solvable: false, truncated: true });
      }
      seen.add(key);
      parents.set(key, { parentKey: node.key, move });

      if (isSolved(level, nextState)) {
        return result({
          solvable: true,
          truncated: false,
          solution: reconstructSolution(parents, startKey, key),
        });
      }
      queue.push({ state: nextState, key });
    }

    if (expandedStates % YIELD_EVERY === 0) yield;
  }

  // The queue emptied: every reachable state was seen and none was solved.
  return result({ solvable: false, truncated: false });
}

/**
 * Rebuilds the move list by walking parent links from the solved state
 * back to the start.
 *
 * @param parents - Map from state key to how it was first reached.
 * @param startKey - Key of the initial state.
 * @param solvedKey - Key of the solved state.
 * @returns Moves in play order.
 */
function reconstructSolution(
  parents: ReadonlyMap<string, ParentLink>,
  startKey: string,
  solvedKey: string,
): Move[] {
  const moves: Move[] = [];
  let key = solvedKey;
  while (key !== startKey) {
    const link = parents.get(key);
    if (!link) break; // Unreachable: every non-start key has a parent.
    moves.push(link.move);
    key = link.parentKey;
  }
  return moves.reverse();
}

/**
 * Solves a level synchronously with BFS. Suitable for tests, scripts and
 * small searches; use {@link solveLevel} in the browser to stay responsive.
 *
 * @param level - A validated level.
 * @param options - Optional search limits.
 * @returns The search result (see {@link SolverResult} for interpretation).
 */
export function solveLevelSync(
  level: LevelDefinition,
  options: SolverOptions = {},
): SolverResult {
  const run = searchLevel(level, options);
  for (;;) {
    const step = run.next();
    if (step.done) return step.value;
  }
}

/**
 * Solves a level with BFS, yielding to the event loop between slices so the
 * UI stays responsive. Supports cancellation through `options.signal`.
 *
 * @param level - A validated level.
 * @param options - Optional search limits and abort signal.
 * @returns A promise of the search result.
 */
export async function solveLevel(
  level: LevelDefinition,
  options: SolverOptions = {},
): Promise<SolverResult> {
  const run = searchLevel(level, options);
  for (;;) {
    const step = run.next();
    if (step.done) return step.value;
    // Let timers, input, and rendering run before the next slice.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
}
