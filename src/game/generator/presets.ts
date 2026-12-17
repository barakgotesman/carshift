import {
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
  type Difficulty,
  type ExitSide,
} from "../engine";

/** Ways a candidate layout can be constructed. */
export type GenerationStrategy = "reverse-solve" | "random-placement" | "mutation";

/**
 * Everything the generator needs. Plain data so it can be posted to a Web
 * Worker and stored next to generated levels.
 */
export interface GeneratorConfig {
  /** Seed; the same config and seed always produce the same levels. */
  seed: string | number;
  rows: number;
  cols: number;
  exitSide: ExitSide;
  /** Exit row/column. Omit to vary it per candidate. */
  exitIndex?: number;
  /** Suggested bands a candidate may land in to be accepted. */
  difficulties: Difficulty[];
  /** Vehicle count range, including the escape vehicle. */
  minVehicles: number;
  maxVehicles: number;
  /** Share (0–1) of the non-escape vehicles that are trucks. */
  truckRatio: number;
  /** Distance from solved (in moves) the reverse-solve strategy aims for. */
  targetMoves: { min: number; max: number };
  /** Reject levels solvable in fewer moves than this. */
  minimumMoves: number;
  /** Reject levels where more than this share of vehicles never moves in the solution. */
  maxIdleRatio: number;
  /** Construction strategies to use (mutation needs parent levels). */
  strategies: GenerationStrategy[];
  /** Attempt budget per requested level (total = this × count). */
  maxAttemptsPerLevel: number;
  /** Wall-clock budget for the whole run, in milliseconds. */
  timeBudgetMs: number;
  /** Solver limits applied to every candidate. */
  solverMaxVisitedStates: number;
  solverTimeLimitMs: number;
  /**
   * Layouts differing from an accepted one by this many vehicles or fewer
   * count as duplicates (0 = exact duplicates only).
   */
  nearDuplicateDistance: number;
  /**
   * Fixed blocks to put on the board: how many rocks and how many broken cars (each a `[min, max]`
   * range). Leave it out for a plain board. When it is absent the generator draws no random numbers
   * for blocks at all, so every seed gives exactly the levels it gave before blocks existed.
   */
  obstacles?: { rocks: [number, number]; wrecks: [number, number] };
}

/** Per-difficulty tuning that {@link createGeneratorConfig} starts from. */
type PresetFields = Pick<
  GeneratorConfig,
  | "minVehicles"
  | "maxVehicles"
  | "truckRatio"
  | "targetMoves"
  | "minimumMoves"
  | "maxIdleRatio"
  | "nearDuplicateDistance"
> & { difficulties: Difficulty[] };

/**
 * Starting values per band. They steer construction (more vehicles and
 * target distances tend to be harder) but acceptance is always decided by the
 * measured difficulty score, never by these numbers.
 */
export const GENERATOR_PRESETS: Record<Difficulty, PresetFields> = {
  // Tuned to the bundled pack (see CLAUDE.md section 27): starter levels need 4-6 moves, easy 7-10,
  // medium 11-15, hard 16-22, expert 23-33 and challenge 30-45, with 6 to 14 vehicles. The measured
  // difficulty score still decides acceptance; these numbers only steer construction.
  starter: {
    difficulties: ["starter"],
    minVehicles: 4,
    maxVehicles: 8,
    truckRatio: 0.15,
    targetMoves: { min: 3, max: 6 },
    minimumMoves: 3,
    maxIdleRatio: 0.5,
    nearDuplicateDistance: 0,
  },
  easy: {
    difficulties: ["easy"],
    minVehicles: 7,
    maxVehicles: 11,
    truckRatio: 0.25,
    targetMoves: { min: 7, max: 10 },
    minimumMoves: 6,
    maxIdleRatio: 0.5,
    nearDuplicateDistance: 1,
  },
  medium: {
    difficulties: ["medium"],
    minVehicles: 8,
    maxVehicles: 12,
    truckRatio: 0.3,
    targetMoves: { min: 11, max: 15 },
    minimumMoves: 9,
    maxIdleRatio: 0.5,
    nearDuplicateDistance: 1,
  },
  hard: {
    difficulties: ["hard"],
    minVehicles: 9,
    maxVehicles: 13,
    truckRatio: 0.3,
    targetMoves: { min: 16, max: 22 },
    minimumMoves: 13,
    maxIdleRatio: 0.45,
    nearDuplicateDistance: 1,
  },
  expert: {
    difficulties: ["expert"],
    minVehicles: 10,
    maxVehicles: 13,
    truckRatio: 0.3,
    targetMoves: { min: 23, max: 33 },
    minimumMoves: 20,
    maxIdleRatio: 0.35,
    nearDuplicateDistance: 1,
  },
  // Random construction practically never reaches challenge depth (7,478 attempts in two minutes
  // found none): real challenge levels come from the offline state-space search (CLAUDE.md
  // section 27). So this preset also accepts expert results, which are labelled by what was
  // measured, and the player gets the hardest levels the generator can find rather than nothing.
  challenge: {
    difficulties: ["challenge", "expert"],
    minVehicles: 10,
    maxVehicles: 14,
    truckRatio: 0.3,
    targetMoves: { min: 30, max: 45 },
    minimumMoves: 27,
    maxIdleRatio: 0.35,
    nearDuplicateDistance: 1,
  },
};

/**
 * Builds a full config for a target difficulty.
 *
 * @param target - Band to aim for; selects the preset.
 * @param overrides - Fields to replace (at least a `seed` is recommended).
 * @returns A complete config for a 6×6 board with a right-hand exit unless overridden.
 */
export function createGeneratorConfig(
  target: Difficulty,
  overrides: Partial<GeneratorConfig> = {},
): GeneratorConfig {
  return {
    seed: "carshift",
    rows: 6,
    cols: 6,
    exitSide: "right",
    strategies: ["reverse-solve", "random-placement", "mutation"],
    maxAttemptsPerLevel: 200,
    timeBudgetMs: 20_000,
    // Same budget the game uses for hints: the bundled levels need at most about 35,000 states.
    solverMaxVisitedStates: 150_000,
    solverTimeLimitMs: 1500,
    ...GENERATOR_PRESETS[target],
    ...overrides,
  };
}

/**
 * Settings for a run that puts rocks and broken cars on every board. They take cells, so fewer vehicles
 * fit beside them: the vehicle range is lowered to what the board can hold.
 *
 * @param base - The plain config for the chosen difficulty (board size and vehicle range).
 * @param rocks - How many one-cell rocks every board gets.
 * @param wrecks - How many broken cars (two cells each) every board gets.
 * @returns Overrides to pass to {@link createGeneratorConfig}; empty when both counts are 0, so a plain
 *   run is exactly what it always was (same seed, same levels).
 */
export function obstacleOverrides(
  base: Pick<GeneratorConfig, "rows" | "cols" | "minVehicles" | "maxVehicles">,
  rocks: number,
  wrecks: number,
): Partial<GeneratorConfig> {
  if (rocks + wrecks === 0) return {};
  const fits = Math.floor((base.rows * base.cols - rocks - 2 * wrecks) / 2);
  const maxVehicles = Math.max(1, Math.min(base.maxVehicles, fits));
  return {
    obstacles: { rocks: [rocks, rocks], wrecks: [wrecks, wrecks] },
    maxVehicles,
    minVehicles: Math.min(base.minVehicles, maxVehicles),
  };
}

/**
 * Checks a config before any work starts, so bad input fails fast with a
 * clear message instead of looping through hopeless attempts.
 *
 * @param config - Config to check.
 * @throws RangeError describing the first problem found.
 */
export function assertValidGeneratorConfig(config: GeneratorConfig): void {
  const inRange = (n: number) =>
    Number.isInteger(n) && n >= MIN_BOARD_SIZE && n <= MAX_BOARD_SIZE;
  if (!inRange(config.rows) || !inRange(config.cols)) {
    throw new RangeError(`Board size must be ${MIN_BOARD_SIZE}–${MAX_BOARD_SIZE} on each side.`);
  }
  const horizontalExit = config.exitSide === "left" || config.exitSide === "right";
  const laneCount = horizontalExit ? config.rows : config.cols;
  if (config.exitIndex !== undefined && !(Number.isInteger(config.exitIndex) && config.exitIndex >= 0 && config.exitIndex < laneCount)) {
    throw new RangeError(`Exit index must be between 0 and ${laneCount - 1}.`);
  }
  if (!Number.isInteger(config.minVehicles) || config.minVehicles < 1 || config.maxVehicles < config.minVehicles) {
    throw new RangeError("Vehicle range must satisfy 1 ≤ minVehicles ≤ maxVehicles.");
  }
  // Blocks take cells too (a rock one, a broken car two), so fewer vehicles fit beside them.
  const blockCells = config.obstacles ? config.obstacles.rocks[1] + 2 * config.obstacles.wrecks[1] : 0;
  if (config.maxVehicles > Math.floor((config.rows * config.cols - blockCells) / 2)) {
    throw new RangeError("Too many vehicles for this board size.");
  }
  if (config.obstacles) {
    const { rocks, wrecks } = config.obstacles;
    const whole = [...rocks, ...wrecks].every((n) => Number.isInteger(n) && n >= 0);
    if (!whole || rocks[1] < rocks[0] || wrecks[1] < wrecks[0]) {
      throw new RangeError("Block counts must be whole numbers with min at most max.");
    }
  }
  if (config.truckRatio < 0 || config.truckRatio > 1) {
    throw new RangeError("truckRatio must be between 0 and 1.");
  }
  if (config.targetMoves.min < 1 || config.targetMoves.max < config.targetMoves.min) {
    throw new RangeError("targetMoves must satisfy 1 ≤ min ≤ max.");
  }
  if (config.difficulties.length === 0) throw new RangeError("Pick at least one accepted difficulty.");
  if (config.strategies.length === 0) throw new RangeError("Pick at least one strategy.");
  if (config.maxAttemptsPerLevel < 1) throw new RangeError("maxAttemptsPerLevel must be at least 1.");
}
