import {
  createInitialState,
  getLegalMoves,
  isSolved,
  serializeState,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../../src/game/engine";
import type { SolverOptions, SolverResult } from "../../src/game/solver";

/**
 * The original, deliberately simple breadth-first solver, built only from the
 * engine's public functions (`getLegalMoves`, `isSolved`, `serializeState`).
 *
 * It is far too slow for production, which is why the real solver uses compact
 * arrays. It stays here as an oracle: the optimised solver must return exactly
 * the same answers, move order and counters on every level we compare.
 *
 * @param level - A validated level.
 * @param options - Search limits (the abort signal is not supported here).
 * @returns The search result, in the same shape the real solver returns.
 */
export function referenceSolve(level: LevelDefinition, options: SolverOptions = {}): SolverResult {
  const maxVisited = options.maxVisitedStates ?? 500_000;
  const startedAt = performance.now();
  const start = createInitialState(level);
  const startKey = serializeState(start);
  const seen = new Set<string>([startKey]);
  const parents = new Map<string, { parentKey: string; move: Move }>();
  const queue: { state: GameState; key: string }[] = [{ state: start, key: startKey }];
  let head = 0;
  let expandedStates = 0;
  let legalMovesGenerated = 0;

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

  if (isSolved(level, start)) return result({ solvable: true, truncated: false, solution: [] });

  while (head < queue.length) {
    const node = queue[head++];
    if (!node) break;
    const moves = getLegalMoves(level, node.state);
    expandedStates++;
    legalMovesGenerated += moves.length;
    for (const move of moves) {
      const nextState: GameState = {
        positions: { ...node.state.positions, [move.vehicleId]: { row: move.toRow, col: move.toCol } },
        moveCount: node.state.moveCount + 1,
      };
      const key = serializeState(nextState);
      if (seen.has(key)) continue;
      if (seen.size >= maxVisited) return result({ solvable: false, truncated: true });
      seen.add(key);
      parents.set(key, { parentKey: node.key, move });
      if (isSolved(level, nextState)) {
        const solution: Move[] = [];
        for (let at = key; at !== startKey; ) {
          const link = parents.get(at);
          if (!link) break;
          solution.push(link.move);
          at = link.parentKey;
        }
        return result({ solvable: true, truncated: false, solution: solution.reverse() });
      }
      queue.push({ state: nextState, key });
    }
  }
  return result({ solvable: false, truncated: false });
}
