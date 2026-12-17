import type { LevelDefinition, Move } from "../engine";
import { findGoal, readVehicles, staticMask } from "./compact";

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
  /**
   * Total legal moves generated across expanded states (extension for branching factor).
   * When a search is cut short (`truncated`), the last state may be only partly counted.
   */
  legalMovesGenerated: number;
}

/** Default search budget: generous for 6x6 boards, still bounded. */
export const DEFAULT_MAX_VISITED_STATES = 500_000;
export const DEFAULT_TIME_LIMIT_MS = 10_000;

/**
 * Longest stretch (in milliseconds) the async solver works before offering to yield the thread. A
 * hand-back to the event loop costs a whole timer tick (about 4 to 13 ms), and the search does
 * hundreds of expansions per millisecond, so a fixed expansion count would spend most of the time
 * waiting. About 8 ms keeps input and rendering responsive.
 */
const SLICE_MS = 8;
/** How often (in expansions) the wall clock is read; reading it is far slower than a move. */
const CLOCK_EVERY = 64;

/** Starting capacity (in states) of the search arrays; they double when full. */
const INITIAL_CAPACITY = 4096;

/**
 * Breadth-first search written as a generator so it can run to completion
 * synchronously or be driven in slices by an async caller.
 *
 * BFS expands all states 1 move away, then 2 moves, and so on, so the first
 * solved state found is reachable in the fewest possible moves. A `seen` set
 * of state keys prevents revisiting arrangements (vehicles can slide back and
 * forth, so without it the search would loop forever).
 *
 * Speed matters here (the level tests, the generator, hints and the editor all
 * call it), so the search avoids allocating per state:
 * - A state is one byte per vehicle (its coordinate along its own axis), kept
 *   in one flat array. A vehicle never leaves its lane, so that is all that changes.
 * - A state's key is a single number (mixed-radix sum of those coordinates),
 *   updated in O(1) for each move. Boards too large for exact numbers fall
 *   back to string keys.
 * - Occupancy is rebuilt once per expanded state and shared by every vehicle.
 *
 * Moves are generated in the same order as the engine's `getLegalMoves`
 * (vehicles in level order; toward the start before toward the end; nearest
 * first), so results are identical to a search built on the engine.
 *
 * @param level - Level to solve.
 * @param options - Search limits.
 * @yields Periodically (about every {@link SLICE_MS} ms of work) so callers may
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
  // Start of the current slice of work, reset whenever we yield.
  let sliceStartedAt = startedAt;
  const { rows, cols } = level.board;

  let visitedStates = 1;
  let expandedStates = 0;
  let legalMovesGenerated = 0;

  /** Builds a result snapshot with the counters accumulated so far. */
  const result = (
    fields: Pick<SolverResult, "solvable" | "truncated"> & { solution?: Move[] },
  ): SolverResult => ({
    ...fields,
    ...(fields.solution ? { minimumMoves: fields.solution.length } : {}),
    visitedStates,
    elapsedMs: performance.now() - startedAt,
    expandedStates,
    legalMovesGenerated,
  });

  const infos = readVehicles(level);
  // Malformed geometry cannot be searched meaningfully; validated levels never get here.
  if (!infos) return result({ solvable: false, truncated: false });
  const n = infos.length;
  const { index: escapeIndex, goal } = findGoal(level, infos);

  // Mixed-radix weights: key = sum(position[i] * weight[i]) is unique per arrangement.
  // Numbers are exact up to 2^53; beyond that we fall back to string keys.
  const weights = new Array<number>(n);
  let radixProduct = 1;
  for (let i = n - 1; i >= 0; i--) {
    weights[i] = radixProduct;
    radixProduct *= infos[i]?.span ?? 1;
  }
  const numericKeys = radixProduct <= Number.MAX_SAFE_INTEGER;

  // Flat, growable storage: one row of `n` bytes per discovered state, plus how it was reached.
  let capacity = INITIAL_CAPACITY;
  let states = new Uint8Array(capacity * n);
  let parents = new Int32Array(capacity);
  let movedVehicle = new Uint16Array(capacity);
  let movedFrom = new Uint8Array(capacity);
  let movedTo = new Uint8Array(capacity);
  // The start state is already stored (below), so the queue begins with one entry.
  let count = 1;

  /** Doubles every array so another state fits. */
  const grow = (): void => {
    capacity *= 2;
    const nextStates = new Uint8Array(capacity * n);
    nextStates.set(states);
    states = nextStates;
    const nextParents = new Int32Array(capacity);
    nextParents.set(parents);
    parents = nextParents;
    const nextVehicle = new Uint16Array(capacity);
    nextVehicle.set(movedVehicle);
    movedVehicle = nextVehicle;
    const nextFrom = new Uint8Array(capacity);
    nextFrom.set(movedFrom);
    movedFrom = nextFrom;
    const nextTo = new Uint8Array(capacity);
    nextTo.set(movedTo);
    movedTo = nextTo;
  };

  /**
   * Computes the key of the state stored at `base`.
   *
   * @param base - Offset of the state's first byte in `states`.
   * @returns A number (or string, for very large boards) that is unique per arrangement.
   */
  const keyAt = (base: number): number | string => {
    if (!numericKeys) {
      let text = "";
      for (let i = 0; i < n; i++) text += String.fromCharCode(states[base + i] ?? 0);
      return text;
    }
    let key = 0;
    for (let i = 0; i < n; i++) key += (states[base + i] ?? 0) * (weights[i] ?? 0);
    return key;
  };

  // Seed with the starting arrangement.
  for (let i = 0; i < n; i++) states[i] = infos[i]?.start ?? 0;
  parents[0] = -1;
  const seen = new Set<number | string>([keyAt(0)]);

  /**
   * Rebuilds the move list by walking parent links from a solved state back to the start.
   *
   * @param index - Index of the solved state.
   * @returns Moves in play order.
   */
  const reconstruct = (index: number): Move[] => {
    const moves: Move[] = [];
    for (let at = index; at > 0; at = parents[at] ?? 0) {
      const info = infos[movedVehicle[at] ?? 0];
      const vehicle = level.vehicles[movedVehicle[at] ?? 0];
      if (!info || !vehicle) break;
      const from = movedFrom[at] ?? 0;
      const to = movedTo[at] ?? 0;
      moves.push(
        info.horizontal
          ? { vehicleId: vehicle.id, fromRow: info.line, fromCol: from, toRow: info.line, toCol: to }
          : { vehicleId: vehicle.id, fromRow: from, fromCol: info.line, toRow: to, toCol: info.line },
      );
    }
    return moves.reverse();
  };

  if (escapeIndex >= 0 && states[escapeIndex] === goal) {
    return result({ solvable: true, truncated: false, solution: [] });
  }

  // Occupancy of the state being expanded: vehicle index + 1, or 0 for an empty cell.
  // 16 bits, so any vehicle count a level could hold fits.
  const occupancy = new Uint16Array(rows * cols);
  // Rocks and broken cars are always there: each board starts from them instead of an empty grid.
  const blocks = staticMask(level);

  let head = 0;
  while (head < count) {
    // Limits are checked before each expansion so a slow level cannot overrun.
    if (options.signal?.aborted) return result({ solvable: false, truncated: true });
    if (expandedStates % CLOCK_EVERY === 0) {
      const now = performance.now();
      if (now - startedAt >= timeLimit) return result({ solvable: false, truncated: true });
      // Offer to yield once a slice of work has built up (callers that ignore it, like the
      // synchronous solver, simply continue).
      if (now - sliceStartedAt >= SLICE_MS) {
        yield;
        sliceStartedAt = performance.now();
      }
    }
    const node = head++;
    const base = node * n;
    expandedStates++;
    // Set once a move reaches the exit. The rest of this state's moves are still counted (so
    // the branching-factor statistic matches an engine-based search) but no more states are added.
    let solvedChild = -1;

    // Paint every vehicle once; the sliding loops below then only read cells.
    if (blocks) occupancy.set(blocks);
    else occupancy.fill(0);
    for (let i = 0; i < n; i++) {
      const info = infos[i];
      if (!info) continue;
      const at = states[base + i] ?? 0;
      for (let k = 0; k < info.length; k++) {
        occupancy[info.horizontal ? info.line * cols + at + k : (at + k) * cols + info.line] = i + 1;
      }
    }
    const nodeKey = numericKeys ? (keyAt(base) as number) : 0;

    for (let i = 0; i < n; i++) {
      const info = infos[i];
      if (!info) continue;
      const at = states[base + i] ?? 0;
      // Stepping one cell along the vehicle's axis moves the cell index by `stride`.
      const stride = info.horizontal ? 1 : cols;
      const origin = info.horizontal ? info.line * cols : info.line;
      const limit = info.horizontal ? cols : rows;

      // Toward the start of the lane first, then toward the end; nearest destination first.
      for (let direction = -1; direction <= 1; direction += 2) {
        // The first cell beyond the vehicle's end in this direction.
        let edge = direction === -1 ? at - 1 : at + info.length;
        for (; edge >= 0 && edge < limit && occupancy[origin + edge * stride] === 0; edge += direction) {
          const to = direction === -1 ? edge : edge - info.length + 1;
          legalMovesGenerated++;
          if (solvedChild >= 0) continue;

          // Key of the child: only this vehicle's coordinate changed.
          let key: number | string;
          if (numericKeys) {
            key = nodeKey + (to - at) * (weights[i] ?? 0);
          } else {
            states[base + i] = to;
            key = keyAt(base);
            states[base + i] = at;
          }
          if (seen.has(key)) continue;
          if (visitedStates >= maxVisited) return result({ solvable: false, truncated: true });
          seen.add(key);
          visitedStates++;

          if (count === capacity) grow();
          const child = count++;
          const childBase = child * n;
          states.copyWithin(childBase, base, base + n);
          states[childBase + i] = to;
          parents[child] = node;
          movedVehicle[child] = i;
          movedFrom[child] = at;
          movedTo[child] = to;

          // Only the escape vehicle's own move can newly satisfy the win rule.
          if (i === escapeIndex && to === goal) solvedChild = child;
        }
      }
    }
    if (solvedChild >= 0) {
      return result({ solvable: true, truncated: false, solution: reconstruct(solvedChild) });
    }
  }

  // The queue emptied: every reachable state was seen and none was solved.
  return result({ solvable: false, truncated: false });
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
