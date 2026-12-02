import {
  applyMove,
  canApplyMove,
  createInitialState,
  isSolved,
  validateLevel,
  type GameState,
  type LevelDefinition,
  type Move,
  type ValidationIssue,
} from "../engine";
import { analyzeDifficulty, type DifficultyAnalysis } from "./difficulty";
import { solveLevel, solveLevelSync, type SolverOptions, type SolverResult } from "./solver";

/** Result of replaying a move list through the real game engine. */
export interface ReplayResult {
  /** True only if every move was legal AND the final state is solved. */
  valid: boolean;
  /** Whether the final state satisfies the win condition. */
  solved: boolean;
  finalState: GameState;
  /** Index of the first illegal move, if any. */
  failedAtIndex?: number;
  error?: string;
}

/**
 * Replays a solution using the same `applyMove` rules as gameplay, so the
 * solver can never "cheat" with movement rules the game does not allow.
 *
 * @param level - Level to play.
 * @param moves - Moves to apply in order, starting from the initial state.
 * @returns Whether the sequence was legal and ended solved.
 */
export function replaySolution(level: LevelDefinition, moves: readonly Move[]): ReplayResult {
  let state = createInitialState(level);
  for (const [index, move] of moves.entries()) {
    if (!canApplyMove(level, state, move)) {
      return {
        valid: false,
        solved: false,
        finalState: state,
        failedAtIndex: index,
        error: `Move ${index + 1} (vehicle "${move.vehicleId}") is illegal in this position.`,
      };
    }
    state = applyMove(level, state, move);
  }
  const solved = isSolved(level, state);
  return {
    valid: solved,
    solved,
    finalState: state,
    ...(solved ? {} : { error: "The move sequence does not end in a solved state." }),
  };
}

/**
 * Overall verdict of {@link verifyLevel}:
 * - `verified`: valid structure, shortest solution found and replayed.
 * - `unsolvable`: the entire reachable space was explored without a solution.
 * - `not-verified`: a search limit was hit; this says nothing about solvability
 *   ("Not verified within the current search limit").
 * - `invalid`: the level data itself is malformed.
 * - `replay-failed`: the solver's solution was rejected by the engine (a bug
 *   indicator; never treat such a level as playable).
 */
export type VerificationStatus =
  | "verified"
  | "unsolvable"
  | "not-verified"
  | "invalid"
  | "replay-failed";

/** Full verification report for a level. */
export interface VerificationResult {
  status: VerificationStatus;
  /** Validation problems, populated when `status` is `invalid`. */
  errors: ValidationIssue[];
  /** The validated level, present unless `status` is `invalid`. */
  level?: LevelDefinition;
  solver?: SolverResult;
  replay?: ReplayResult;
  /** Metrics and suggested difficulty, present only when `verified`. */
  analysis?: DifficultyAnalysis;
}

/**
 * Turns a solver result into a verification verdict by replaying the
 * solution through the engine and computing difficulty metrics.
 *
 * @param level - The validated level.
 * @param solver - Result of searching that level.
 * @returns The verification report.
 */
function finishVerification(level: LevelDefinition, solver: SolverResult): VerificationResult {
  if (!solver.solvable || !solver.solution) {
    return {
      status: solver.truncated ? "not-verified" : "unsolvable",
      errors: [],
      level,
      solver,
    };
  }
  const replay = replaySolution(level, solver.solution);
  if (!replay.valid) {
    return { status: "replay-failed", errors: [], level, solver, replay };
  }
  const analysis = analyzeDifficulty(level, solver);
  return {
    status: "verified",
    errors: [],
    level,
    solver,
    replay,
    ...(analysis ? { analysis } : {}),
  };
}

/**
 * Validates untrusted level data, solves it, and replays the solution.
 * Use before publishing, importing, or saving any level.
 *
 * @param input - Level data of unknown shape (e.g. parsed JSON).
 * @param options - Solver limits and abort signal.
 * @returns The verification report.
 */
export async function verifyLevel(
  input: unknown,
  options: SolverOptions = {},
): Promise<VerificationResult> {
  const validation = validateLevel(input);
  if (!validation.valid) return { status: "invalid", errors: validation.errors };
  return finishVerification(validation.level, await solveLevel(validation.level, options));
}

/**
 * Synchronous variant of {@link verifyLevel} for tests and build scripts.
 *
 * @param input - Level data of unknown shape.
 * @param options - Solver limits.
 * @returns The verification report.
 */
export function verifyLevelSync(
  input: unknown,
  options: SolverOptions = {},
): VerificationResult {
  const validation = validateLevel(input);
  if (!validation.valid) return { status: "invalid", errors: validation.errors };
  return finishVerification(validation.level, solveLevelSync(validation.level, options));
}
