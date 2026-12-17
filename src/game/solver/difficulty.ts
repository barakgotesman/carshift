import {
  applyMove,
  buildOccupancy,
  createInitialState,
  findVehicle,
  isObstacleId,
  type Cell,
  type Difficulty,
  type GameState,
  type LevelDefinition,
  type OccupancyGrid,
} from "../engine";
import type { SolverResult } from "./solver";

/** Objective measurements of a solved level. */
export interface DifficultyMetrics {
  /** Fewest moves needed (one move = one vehicle sliding any legal distance). */
  minimumMoves: number;
  /** Distinct states the solver discovered. */
  visitedStates: number;
  vehicleCount: number;
  /** Vehicles standing between the escape vehicle and the exit at the start. */
  directBlockers: number;
  /**
   * Longest chain of "must move X, which is blocked by Y, which is blocked
   * by Z…" along the easiest way to clear each direct blocker (static
   * estimate on the starting board; 0 when nothing blocks the exit).
   */
  dependencyDepth: number;
  /**
   * Moves in the shortest solution that are not the escape vehicle and do
   * not reduce the number of direct blockers (setup / "detour" moves).
   */
  temporaryMoves: number;
  /** Average legal moves per expanded state. */
  averageBranchingFactor: number;
  /** True if some vehicle moves more than once in the shortest solution. */
  repeatedVehicleMoves: boolean;
}

/** Metrics that contribute to the score. */
export type ScoredMetric =
  | "minimumMoves"
  | "directBlockers"
  | "dependencyDepth"
  | "temporaryMoves"
  | "repeatedVehicleMoves"
  | "vehicleCount"
  | "log2VisitedStates"
  | "averageBranchingFactor";

/** Tuneable weights and band thresholds; calibrate with playtests. */
export interface DifficultyConfig {
  weights: Record<ScoredMetric, number>;
  /** Ascending upper bounds: a score below `below` maps to `difficulty`. */
  thresholds: { below: number; difficulty: Difficulty }[];
  /** Band for scores above every threshold. */
  top: Difficulty;
}

/**
 * Default configuration, calibrated against the 170 bundled levels (the cut-off scores below are
 * the ones that best reproduce their authored bands: 85% land in exactly the band they were
 * authored in and all of them within one band; the misses are the genuine overlap between the
 * expert band at 23-33 moves and the challenge band at 30-45 moves). To recalibrate after adding
 * levels, run `tests/levels/calibrate.levels.ts` (see CLAUDE.md section 27).
 *
 * Maps made in the editor are classified with this configuration, including "challenge": the app
 * decides, the author does not pick.
 */
export const DEFAULT_DIFFICULTY_CONFIG: DifficultyConfig = {
  weights: {
    minimumMoves: 1,
    directBlockers: 1.5,
    dependencyDepth: 2.5,
    temporaryMoves: 2,
    repeatedVehicleMoves: 3,
    vehicleCount: 0.25,
    log2VisitedStates: 0.5,
    averageBranchingFactor: 0.2,
  },
  thresholds: [
    { below: 34, difficulty: "starter" },
    { below: 51, difficulty: "easy" },
    { below: 63, difficulty: "medium" },
    { below: 88, difficulty: "hard" },
    { below: 108, difficulty: "expert" },
  ],
  top: "challenge",
};

/** One line of the explainable score: value × weight = contribution. */
export interface ScoreComponent {
  metric: ScoredMetric;
  value: number;
  weight: number;
  contribution: number;
}

/** Metrics plus the weighted score, its breakdown and the suggested band. */
export interface DifficultyAnalysis {
  metrics: DifficultyMetrics;
  score: number;
  breakdown: ScoreComponent[];
  /** A suggestion only: authors may override it in the editor. */
  suggestedDifficulty: Difficulty;
}

/**
 * Lists the cells between the escape vehicle's leading end and the exit.
 *
 * @param level - Level (supplies board size, exit side, and escape vehicle).
 * @param state - State to inspect.
 * @returns Lane cells in order from the vehicle toward the exit.
 */
export function getExitLaneCells(level: LevelDefinition, state: GameState): Cell[] {
  const escape = findVehicle(level, level.escapeVehicleId);
  const pos = state.positions[level.escapeVehicleId];
  if (!escape || !pos) return [];
  const { rows, cols, exit } = level.board;
  const cells: Cell[] = [];
  switch (exit.side) {
    case "right":
      for (let col = pos.col + escape.length; col < cols; col++) cells.push({ row: pos.row, col });
      break;
    case "left":
      for (let col = pos.col - 1; col >= 0; col--) cells.push({ row: pos.row, col });
      break;
    case "bottom":
      for (let row = pos.row + escape.length; row < rows; row++) cells.push({ row, col: pos.col });
      break;
    case "top":
      for (let row = pos.row - 1; row >= 0; row--) cells.push({ row, col: pos.col });
      break;
  }
  return cells;
}

/**
 * Collects the distinct vehicle ids occupying the given cells.
 *
 * @param grid - Occupancy grid.
 * @param cells - Cells to look at.
 * @param exclude - Vehicle id to ignore (the vehicle being analysed).
 * @returns Unique ids in first-seen order.
 */
function occupantsOf(grid: OccupancyGrid, cells: readonly Cell[], exclude?: string): string[] {
  const ids: string[] = [];
  for (const { row, col } of cells) {
    const id = grid[row]?.[col];
    // A rock or broken car is not a vehicle that can be moved away, so it is never a "blocker".
    if (id && !isObstacleId(id) && id !== exclude && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/**
 * Counts vehicles standing in the escape vehicle's lane to the exit.
 *
 * @param level - Level.
 * @param state - State to inspect.
 * @returns Number of distinct direct blockers.
 */
export function countDirectBlockers(level: LevelDefinition, state: GameState): number {
  return occupantsOf(buildOccupancy(level, state), getExitLaneCells(level, state)).length;
}

/** Recursion cap that keeps the static dependency estimate cheap and bounded. */
const MAX_DEPENDENCY_RECURSION = 6;

/**
 * Estimates how many "layers" of vehicles must be moved before `vehicleId`
 * can vacate the target cells (static analysis of the starting board).
 *
 * The vehicle can only slide along its axis, so it has at most two ways out:
 * forward or backward just far enough to stop covering the target cells.
 * Each way is obstructed by whichever vehicles sit in the cells it must pass
 * through; those obstructors must first clear *those* cells, recursively.
 * The depth is the cheapest way out (1 + the deepest obstructor).
 *
 * @param level - Level.
 * @param grid - Occupancy grid of the starting state.
 * @param state - The starting state.
 * @param vehicleId - Vehicle that must vacate the targets.
 * @param targets - Cells the vehicle must stop covering.
 * @param path - Vehicles already being resolved (cycle guard).
 * @returns Depth ≥ 1; 1 is also returned when no clean way out exists.
 */
function clearingDepth(
  level: LevelDefinition,
  grid: OccupancyGrid,
  state: GameState,
  vehicleId: string,
  targets: readonly Cell[],
  path: ReadonlySet<string>,
): number {
  const vehicle = findVehicle(level, vehicleId);
  const pos = state.positions[vehicleId];
  if (!vehicle || !pos || path.size >= MAX_DEPENDENCY_RECURSION) return 1;

  // Work on the vehicle's own line: a vertical vehicle slides along "row" in a
  // fixed column, a horizontal one along "col" in a fixed row.
  const vertical = vehicle.orientation === "vertical";
  const axisStart = vertical ? pos.row : pos.col;
  const fixed = vertical ? pos.col : pos.row;
  const axisSize = vertical ? level.board.rows : level.board.cols;
  const cellAt = (index: number): Cell =>
    vertical ? { row: index, col: fixed } : { row: fixed, col: index };

  // Only target cells on this vehicle's line can be in its way.
  const lineCoords = targets
    .filter((cell) => (vertical ? cell.col === fixed : cell.row === fixed))
    .map((cell) => (vertical ? cell.row : cell.col));
  if (lineCoords.length === 0) return 1;
  const low = Math.min(...lineCoords);
  const high = Math.max(...lineCoords);

  /** Cells (inclusive axis range) the vehicle sweeps into for one way out. */
  const sweep = (from: number, to: number): Cell[] => {
    const cells: Cell[] = [];
    for (let index = from; index <= to; index++) cells.push(cellAt(index));
    return cells;
  };

  const ways: Cell[][] = [];
  // Backward: end just before the first target coordinate.
  const backStart = low - vehicle.length;
  if (backStart >= 0 && backStart < axisStart) ways.push(sweep(backStart, axisStart - 1));
  // Forward: start just after the last target coordinate.
  const forwardStart = high + 1;
  if (forwardStart + vehicle.length <= axisSize && forwardStart > axisStart) {
    ways.push(sweep(axisStart + vehicle.length, forwardStart + vehicle.length - 1));
  }

  const nextPath = new Set(path).add(vehicleId);
  let best = Infinity;
  for (const swept of ways) {
    // A way out through a rock or a broken car does not exist: those never move.
    if (swept.some(({ row, col }) => isObstacleId(grid[row]?.[col]))) continue;
    const obstructors = occupantsOf(grid, swept, vehicleId);
    // A vehicle already being resolved higher up would form a cycle: skip.
    if (obstructors.some((id) => nextPath.has(id))) continue;
    const deepest = obstructors.reduce(
      (max, id) => Math.max(max, clearingDepth(level, grid, state, id, swept, nextPath)),
      0,
    );
    best = Math.min(best, 1 + deepest);
  }
  return Number.isFinite(best) ? best : 1;
}

/**
 * Measures a solved level.
 *
 * @param level - The validated level.
 * @param result - A successful solver result for that level.
 * @returns The metrics, or `undefined` if the solver found no solution.
 */
export function computeDifficultyMetrics(
  level: LevelDefinition,
  result: SolverResult,
): DifficultyMetrics | undefined {
  if (!result.solvable || !result.solution) return undefined;

  const initial = createInitialState(level);
  const grid = buildOccupancy(level, initial);
  const lane = getExitLaneCells(level, initial);
  const blockers = occupantsOf(grid, lane);

  const dependencyDepth = blockers.reduce(
    (max, id) => Math.max(max, clearingDepth(level, grid, initial, id, lane, new Set())),
    0,
  );

  // Replay the solution to find detour moves and repeated movers.
  let state = initial;
  let blockersBefore = blockers.length;
  let temporaryMoves = 0;
  const moveCounts = new Map<string, number>();
  for (const move of result.solution) {
    state = applyMove(level, state, move);
    const blockersAfter = countDirectBlockers(level, state);
    // The escape vehicle advancing is the goal itself, not a detour.
    if (move.vehicleId !== level.escapeVehicleId && blockersAfter >= blockersBefore) {
      temporaryMoves++;
    }
    blockersBefore = blockersAfter;
    moveCounts.set(move.vehicleId, (moveCounts.get(move.vehicleId) ?? 0) + 1);
  }

  return {
    minimumMoves: result.solution.length,
    visitedStates: result.visitedStates,
    vehicleCount: level.vehicles.length,
    directBlockers: blockers.length,
    dependencyDepth,
    temporaryMoves,
    averageBranchingFactor:
      result.expandedStates > 0 ? result.legalMovesGenerated / result.expandedStates : 0,
    repeatedVehicleMoves: [...moveCounts.values()].some((count) => count > 1),
  };
}

/**
 * Computes metrics, an explainable weighted score and a suggested band.
 * The score is never based on vehicle count or move count alone.
 *
 * @param level - The validated level.
 * @param result - A successful solver result for that level.
 * @param config - Weights/thresholds (defaults to {@link DEFAULT_DIFFICULTY_CONFIG}).
 * @returns The analysis, or `undefined` if the level was not solved.
 */
export function analyzeDifficulty(
  level: LevelDefinition,
  result: SolverResult,
  config: DifficultyConfig = DEFAULT_DIFFICULTY_CONFIG,
): DifficultyAnalysis | undefined {
  const metrics = computeDifficultyMetrics(level, result);
  if (!metrics) return undefined;

  const values: Record<ScoredMetric, number> = {
    minimumMoves: metrics.minimumMoves,
    directBlockers: metrics.directBlockers,
    dependencyDepth: metrics.dependencyDepth,
    temporaryMoves: metrics.temporaryMoves,
    repeatedVehicleMoves: metrics.repeatedVehicleMoves ? 1 : 0,
    vehicleCount: metrics.vehicleCount,
    // The state space grows multiplicatively, so a log keeps it comparable.
    log2VisitedStates: Math.log2(Math.max(1, metrics.visitedStates)),
    averageBranchingFactor: metrics.averageBranchingFactor,
  };

  const breakdown = (Object.keys(values) as ScoredMetric[]).map((metric) => ({
    metric,
    value: values[metric],
    weight: config.weights[metric],
    contribution: values[metric] * config.weights[metric],
  }));
  const score = breakdown.reduce((sum, part) => sum + part.contribution, 0);
  const band = config.thresholds.find((t) => score < t.below);

  return {
    metrics,
    score,
    breakdown,
    suggestedDifficulty: band ? band.difficulty : config.top,
  };
}
