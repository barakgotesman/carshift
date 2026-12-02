import type { LevelDefinition, Move } from "../engine";
import type { DifficultyAnalysis } from "../solver";
import type { GeneratorConfig } from "./presets";

/** Why a candidate was thrown away; counted in the run statistics. */
export type RejectionReason =
  /** The vehicles did not fit on the board. */
  | "construction"
  /** Same or nearly the same layout as one already accepted. */
  | "duplicate"
  /** The level data failed validation. */
  | "invalid"
  /** The whole state space was searched and no solution exists. */
  | "unsolvable"
  /** The solver hit its budget: "not verified within the current search limit". */
  | "unverified"
  /** The solver's solution was rejected by the engine (indicates a bug). */
  | "replay-failed"
  /** Too easy to be a puzzle: already solved, or solvable in too few moves. */
  | "trivial"
  /** Too many vehicles never matter to the solution. */
  | "too-many-idle"
  /** Measured difficulty is outside the requested bands. */
  | "out-of-range";

/**
 * Applies the structural quality filters that do not depend on the
 * difficulty band.
 *
 * Rejects levels that:
 * - start with the escape lane already clear or need too few moves (trivial);
 * - contain many vehicles that never move in the shortest solution, which
 *   read as decoration and make the puzzle feel padded.
 *
 * @param level - Verified candidate.
 * @param solution - Its shortest solution.
 * @param analysis - Measured difficulty.
 * @param config - Generator config (thresholds).
 * @returns The reason to reject, or `undefined` if the level passes.
 */
export function findQualityIssue(
  level: LevelDefinition,
  solution: readonly Move[],
  analysis: DifficultyAnalysis,
  config: GeneratorConfig,
): RejectionReason | undefined {
  if (analysis.metrics.directBlockers < 1 || solution.length < config.minimumMoves) return "trivial";

  // The escape vehicle always counts as "involved": it has to drive out.
  const involved = new Set<string>([level.escapeVehicleId]);
  for (const move of solution) involved.add(move.vehicleId);
  const idle = level.vehicles.length - involved.size;
  if (idle / level.vehicles.length > config.maxIdleRatio) return "too-many-idle";

  return undefined;
}
