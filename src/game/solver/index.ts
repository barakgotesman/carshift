/** Public API of the solver: BFS search, replay verification, difficulty metrics. */
export {
  DEFAULT_MAX_VISITED_STATES,
  DEFAULT_TIME_LIMIT_MS,
  solveLevel,
  solveLevelSync,
} from "./solver";
export type { SolverOptions, SolverResult } from "./solver";
export { replaySolution, verifyLevel, verifyLevelSync } from "./solution-replay";
export type { ReplayResult, VerificationResult, VerificationStatus } from "./solution-replay";
export {
  DEFAULT_DIFFICULTY_CONFIG,
  analyzeDifficulty,
  computeDifficultyMetrics,
  countDirectBlockers,
  getExitLaneCells,
} from "./difficulty";
export type {
  DifficultyAnalysis,
  DifficultyConfig,
  DifficultyMetrics,
  ScoreComponent,
  ScoredMetric,
} from "./difficulty";
export { exploreStateSpace } from "./state-space";
export type { StateSpace } from "./state-space";
