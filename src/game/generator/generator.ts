import { validateLevel, type LevelDefinition, type Move } from "../engine";
import {
  replaySolution,
  verifyLevelSync,
  type DifficultyAnalysis,
} from "../solver";
import { findQualityIssue, type RejectionReason } from "./constraints";
import { LayoutIndex, canonicalLayoutKey } from "./deduplication";
import {
  assertValidGeneratorConfig,
  type GenerationStrategy,
  type GeneratorConfig,
} from "./presets";
import { createRng, hashSeed, type Rng } from "./rng";
import { mutate, randomPlacement, reverseSolve, type Candidate } from "./strategies";

/** Bump when construction rules change in a way that alters seeded output. */
export const GENERATOR_VERSION = 1;

/** Provenance stored with every generated level so it can be reproduced. */
export interface GeneratedMetadata {
  generatorVersion: number;
  /** The run's seed. */
  seed: string | number;
  /** Global attempt number that produced the level. */
  attempt: number;
  /** `${seed}/${attempt}`: seeds the random stream of exactly this candidate. */
  attemptSeed: string;
  strategy: GenerationStrategy;
  /** Source level of a mutation (mutations also need that level to be reproduced). */
  parentId?: string;
  /** Canonical layout identity used for deduplication. */
  layoutKey: string;
}

/** A level the generator built and the verifier approved. */
export interface GeneratedLevel {
  level: LevelDefinition;
  /** Shortest solution, already replayed through the engine. */
  solution: Move[];
  analysis: DifficultyAnalysis;
  metadata: GeneratedMetadata;
}

/** How many candidates were thrown away, by reason. */
export type RejectionStats = Record<RejectionReason, number>;

/** Why a run ended. */
export type GenerationStatus = "complete" | "budget-exhausted" | "cancelled";

/** Result of a generation run. */
export interface BatchResult {
  levels: GeneratedLevel[];
  status: GenerationStatus;
  attempts: number;
  rejections: RejectionStats;
  elapsedMs: number;
}

/** Snapshot reported after every attempt. */
export interface GenerationProgress {
  generated: number;
  requested: number;
  attempts: number;
  elapsedMs: number;
  rejections: RejectionStats;
  /** Set on the attempt that produced a new level. */
  latest?: GeneratedLevel;
}

/** Optional inputs to a generation run. */
export interface GenerationOptions {
  /** Aborting stops the run after the current attempt (`status: "cancelled"`). */
  signal?: AbortSignal;
  /** Layouts to avoid (e.g. built-in levels); also receives accepted layouts. */
  index?: LayoutIndex;
  /** Verified levels that the mutation strategy may start from. */
  parents?: readonly LevelDefinition[];
  /** First attempt number (use a previous result's metadata to reproduce one candidate). */
  startAttempt?: number;
}

/** Relative chance of each strategy when several are enabled. */
const STRATEGY_WEIGHTS: Record<GenerationStrategy, number> = {
  "reverse-solve": 6,
  "random-placement": 1.5,
  mutation: 2.5,
};

/**
 * Creates a zeroed rejection counter.
 *
 * @returns Stats with every reason at 0.
 */
function emptyRejections(): RejectionStats {
  return {
    construction: 0,
    duplicate: 0,
    invalid: 0,
    unsolvable: 0,
    unverified: 0,
    "replay-failed": 0,
    trivial: 0,
    "too-many-idle": 0,
    "out-of-range": 0,
  };
}

/**
 * Picks a construction strategy by weight among those the config enables.
 * Mutation is only eligible when parent levels exist.
 *
 * @param config - Generator config.
 * @param hasParents - Whether any verified level can be mutated.
 * @param rng - Random source.
 * @returns The chosen strategy.
 */
function chooseStrategy(config: GeneratorConfig, hasParents: boolean, rng: Rng): GenerationStrategy {
  const eligible = config.strategies.filter((s) => s !== "mutation" || hasParents);
  // Fall back to the always-possible strategy rather than failing the attempt.
  if (eligible.length === 0) return "reverse-solve";
  const total = eligible.reduce((sum, s) => sum + STRATEGY_WEIGHTS[s], 0);
  let roll = rng.next() * total;
  for (const strategy of eligible) {
    roll -= STRATEGY_WEIGHTS[strategy];
    if (roll < 0) return strategy;
  }
  return eligible[eligible.length - 1] as GenerationStrategy;
}

/**
 * Builds one unverified candidate with the chosen strategy.
 *
 * @param config - Generator config.
 * @param attemptSeed - Seed of this attempt's random stream.
 * @param parents - Levels available to mutate.
 * @returns The candidate, or `undefined` if construction failed.
 */
export function buildCandidate(
  config: GeneratorConfig,
  attemptSeed: string,
  parents: readonly LevelDefinition[] = [],
): Candidate | undefined {
  const rng = createRng(attemptSeed);
  const strategy = chooseStrategy(config, parents.length > 0, rng);
  if (strategy === "mutation") return mutate(rng.pick(parents), rng);
  if (strategy === "random-placement") return randomPlacement(config, rng);
  return reverseSolve(config, rng);
}

/** Outcome of one attempt. */
type AttemptOutcome = { accepted: GeneratedLevel } | { rejected: RejectionReason };

/**
 * Runs the full pipeline for one candidate: construct, de-duplicate,
 * verify with the solver, filter on quality and difficulty, then re-check
 * the final level.
 *
 * @param config - Generator config.
 * @param attempt - Global attempt number.
 * @param index - Layouts accepted so far.
 * @param parents - Levels available to mutate.
 * @returns The accepted level or the reason for rejection.
 */
function runAttempt(
  config: GeneratorConfig,
  attempt: number,
  index: LayoutIndex,
  parents: readonly LevelDefinition[],
): AttemptOutcome {
  const attemptSeed = `${config.seed}/${attempt}`;
  const candidate = buildCandidate(config, attemptSeed, parents);
  if (!candidate) return { rejected: "construction" };

  // Cheap duplicate test first: it avoids running the solver on repeats.
  if (index.isDuplicate(candidate.level)) return { rejected: "duplicate" };

  const verification = verifyLevelSync(candidate.level, {
    maxVisitedStates: config.solverMaxVisitedStates,
    timeLimitMs: config.solverTimeLimitMs,
  });
  switch (verification.status) {
    case "invalid":
      return { rejected: "invalid" };
    case "unsolvable":
      return { rejected: "unsolvable" };
    case "not-verified":
      return { rejected: "unverified" };
    case "replay-failed":
      return { rejected: "replay-failed" };
    case "verified":
      break;
  }
  const { analysis, solver } = verification;
  if (!analysis || !solver?.solution) return { rejected: "replay-failed" };

  const issue = findQualityIssue(candidate.level, solver.solution, analysis, config);
  if (issue) return { rejected: issue };
  if (!config.difficulties.includes(analysis.suggestedDifficulty)) return { rejected: "out-of-range" };

  // Name the level after its layout so the same puzzle always gets the same id.
  const layoutKey = canonicalLayoutKey(candidate.level);
  const shortId = hashSeed(layoutKey).toString(16).padStart(8, "0");
  const level: LevelDefinition = {
    ...candidate.level,
    id: `cs-gen-${shortId}`,
    title: `Generated ${shortId}`,
    difficulty: analysis.suggestedDifficulty,
  };

  // Final verification of the exact object we will hand out: structurally
  // valid, and the shortest solution replays through the gameplay engine.
  if (!validateLevel(level).valid) return { rejected: "invalid" };
  if (!replaySolution(level, solver.solution).valid) return { rejected: "replay-failed" };

  // Registering can still fail if the (id-independent) layout was claimed meanwhile.
  if (!index.add(level)) return { rejected: "duplicate" };

  return {
    accepted: {
      level,
      solution: solver.solution,
      analysis,
      metadata: {
        generatorVersion: GENERATOR_VERSION,
        seed: config.seed,
        attempt,
        attemptSeed,
        strategy: candidate.strategy,
        ...(candidate.parentId ? { parentId: candidate.parentId } : {}),
        layoutKey,
      },
    },
  };
}

/**
 * Generation loop written as a generator so the same code runs
 * synchronously (tests, scripts) or in slices (UI, Web Worker).
 *
 * Attempts are numbered globally and each one has its own seeded random
 * stream, so a given seed always walks the same candidate sequence.
 *
 * @param config - Generator config.
 * @param count - Number of levels wanted.
 * @param options - Cancellation, duplicate index, mutation parents.
 * @yields A progress snapshot after each attempt.
 * @returns The final result.
 */
function* generationRun(
  config: GeneratorConfig,
  count: number,
  options: GenerationOptions,
): Generator<GenerationProgress, BatchResult, void> {
  assertValidGeneratorConfig(config);
  const startedAt = performance.now();
  const index = options.index ?? new LayoutIndex(config.nearDuplicateDistance);
  const parents: LevelDefinition[] = [...(options.parents ?? [])];
  const levels: GeneratedLevel[] = [];
  const rejections = emptyRejections();
  const firstAttempt = options.startAttempt ?? 0;
  const maxAttempts = config.maxAttemptsPerLevel * Math.max(1, count);
  let attempts = 0;

  /** Builds the result object for the current counters. */
  const finish = (status: GenerationStatus): BatchResult => ({
    levels,
    status,
    attempts,
    rejections,
    elapsedMs: performance.now() - startedAt,
  });

  while (levels.length < count) {
    // Both budgets are checked before each attempt, so a run can never loop forever.
    if (options.signal?.aborted) return finish("cancelled");
    if (attempts >= maxAttempts || performance.now() - startedAt >= config.timeBudgetMs) {
      return finish("budget-exhausted");
    }

    const outcome = runAttempt(config, firstAttempt + attempts, index, parents);
    attempts++;
    let latest: GeneratedLevel | undefined;
    if ("accepted" in outcome) {
      latest = outcome.accepted;
      levels.push(latest);
      parents.push(latest.level);
    } else {
      rejections[outcome.rejected]++;
    }
    yield {
      generated: levels.length,
      requested: count,
      attempts,
      elapsedMs: performance.now() - startedAt,
      rejections: { ...rejections },
      ...(latest ? { latest } : {}),
    };
  }
  return finish("complete");
}

/**
 * Generates levels synchronously. Use in tests and build scripts; use
 * {@link generateBatch} (or the worker client) in the browser.
 *
 * @param config - Generator config.
 * @param count - Number of levels wanted.
 * @param options - Cancellation, duplicate index, mutation parents.
 * @returns Verified levels plus run statistics. Fewer than `count` levels
 *   with status `budget-exhausted` means the budget ran out, not that the
 *   request is impossible.
 * @throws RangeError for an invalid config.
 */
export function generateBatchSync(
  config: GeneratorConfig,
  count: number,
  options: GenerationOptions = {},
): BatchResult {
  const run = generationRun(config, count, options);
  for (;;) {
    const step = run.next();
    if (step.done) return step.value;
  }
}

/**
 * Longest stretch (in milliseconds) the async generator works before handing control back to the
 * event loop. One attempt takes well under a millisecond, and a hand-back costs a whole timer tick
 * (about 4 to 13 ms), so yielding after every attempt spent most of the time waiting. Yielding about
 * every 10 ms keeps input and rendering responsive without that waste.
 */
const SLICE_MS = 10;

/**
 * Generates levels, reporting progress after every attempt and honouring cancellation. It hands
 * control back to the event loop about every {@link SLICE_MS} milliseconds, not after every attempt.
 *
 * @param config - Generator config.
 * @param count - Number of levels wanted.
 * @param options - Cancellation, duplicate index, mutation parents, and a progress callback.
 * @returns Verified levels plus run statistics.
 * @throws RangeError for an invalid config.
 */
export async function generateBatch(
  config: GeneratorConfig,
  count: number,
  options: GenerationOptions & { onProgress?: (progress: GenerationProgress) => void } = {},
): Promise<BatchResult> {
  const run = generationRun(config, count, options);
  let sliceStartedAt = performance.now();
  for (;;) {
    const step = run.next();
    if (step.done) return step.value;
    options.onProgress?.(step.value);
    // Let input, timers and rendering run, but only once a slice of work has built up.
    if (performance.now() - sliceStartedAt >= SLICE_MS) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      sliceStartedAt = performance.now();
    }
  }
}

/**
 * Generates a single level.
 *
 * @param config - Generator config.
 * @param options - Cancellation, duplicate index, mutation parents.
 * @returns The level, or `undefined` if the attempt budget ran out or the run was cancelled.
 */
export function generateLevel(
  config: GeneratorConfig,
  options: GenerationOptions = {},
): GeneratedLevel | undefined {
  return generateBatchSync(config, 1, options).levels[0];
}
