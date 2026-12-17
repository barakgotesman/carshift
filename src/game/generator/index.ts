/** Public API of the level generator. */
export {
  GENERATOR_VERSION,
  buildCandidate,
  generateBatch,
  generateBatchSync,
  generateLevel,
} from "./generator";
export type {
  BatchResult,
  GeneratedLevel,
  GeneratedMetadata,
  GenerationOptions,
  GenerationProgress,
  GenerationStatus,
  RejectionStats,
} from "./generator";
export { LayoutIndex, canonicalLayoutKey } from "./deduplication";
export type { RejectionReason } from "./constraints";
export {
  GENERATOR_PRESETS,
  assertValidGeneratorConfig,
  createGeneratorConfig,
  obstacleOverrides,
} from "./presets";
export type { GenerationStrategy, GeneratorConfig } from "./presets";
export { createRng, hashSeed } from "./rng";
export type { Rng } from "./rng";
export { startGeneration } from "./generator-client";
export type { GenerationJob } from "./generator-client";
