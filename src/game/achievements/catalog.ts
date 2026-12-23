import type { IconName } from "../../components/common/Icon";
import type { Difficulty } from "../engine";
import { starsFor, type Stars } from "../rating/stars";
import type { AchievementCategory, AchievementContext, AchievementEvent } from "./types";

/** The bands in play order (kept here so the pure module does not import app data). */
const BANDS: readonly Difficulty[] = ["starter", "easy", "medium", "hard", "expert", "challenge"];

/** A finished run, as carried by the run event. */
type RunEvent = Extract<AchievementEvent, { type: "run" }>;

/** Numbers worked out once per evaluation and shared by every rule. */
export interface Facts {
  /** Levels cleared at least once. */
  cleared: number;
  clearedByBand: Record<Difficulty, number>;
  bandSize: Record<Difficulty, number>;
  threeStars: number;
  threeStarsByBand: Record<Difficulty, number>;
  /** Sum of the stars earned on every level. */
  totalStars: number;
  totalCompletions: number;
  maxCompletions: number;
  /** Three-star levels whose shortest solution is at least 30 moves. */
  bigBrain: number;
  /** Cleared levels whose shortest solution is at least 40 moves. */
  longHaul: number;
  /** Levels with a gold medal. */
  gold: number;
  goldByBand: Record<Difficulty, number>;
  /** Gold levels whose shortest solution is at least 30 moves. */
  goldBigBrain: number;
  /** The event that caused this evaluation, when it was a finished run. */
  run?: RunEvent;
  /** Shortest solution of the level just run, when known. */
  runOptimal?: number;
  /** Stars the finished run earned, when it can be rated. */
  runStars?: Stars;
  /** Band of the level just run (undefined for custom maps). */
  runBand?: Difficulty;
  ctx: AchievementContext;
  counters: Readonly<Record<string, number>>;
}

/** One achievement. It unlocks once `measure` reaches `goal`. */
export interface AchievementDefinition {
  /** Saved with unlocks, so it must never be renamed. */
  id: string;
  category: AchievementCategory;
  icon: IconName;
  /** Target for count-based achievements; 1 for one-off feats. */
  goal?: (facts: Facts) => number;
  /** Current value. For one-off feats this is 1 only while the matching event is being handled. */
  measure: (facts: Facts) => number;
  /**
   * Set when this is one level of a ladder (the same goal at 10, 25, 50 ...). The page shows a ladder
   * as one card with its highest level, so a lower level never sits next to a higher one.
   */
  tier?: { family: string; level: number };
}

/**
 * Works out the shared numbers for one evaluation.
 *
 * @param ctx - What the evaluator may look at (with the progress already including the run).
 * @param counters - Running totals, already updated for the event.
 * @returns The facts every rule reads.
 */
export function buildFacts(ctx: AchievementContext, counters: Readonly<Record<string, number>>): Facts {
  const zero = () => Object.fromEntries(BANDS.map((band) => [band, 0])) as Record<Difficulty, number>;
  const clearedByBand = zero();
  const bandSize = zero();
  const threeStarsByBand = zero();
  const goldByBand = zero();
  let gold = 0;
  let goldBigBrain = 0;
  let cleared = 0;
  let threeStars = 0;
  let totalStars = 0;
  let totalCompletions = 0;
  let maxCompletions = 0;
  let bigBrain = 0;
  let longHaul = 0;
  for (const level of ctx.levels) {
    bandSize[level.difficulty] += 1;
    const record = ctx.progress[level.id];
    if (!record) continue;
    cleared += 1;
    clearedByBand[level.difficulty] += 1;
    totalCompletions += record.completions;
    maxCompletions = Math.max(maxCompletions, record.completions);
    const optimal = ctx.optimals[level.id];
    if (record.gold) {
      gold += 1;
      goldByBand[level.difficulty] += 1;
      if (optimal !== undefined && optimal >= 30) goldBigBrain += 1;
    }
    // Without a known optimum the level cannot be rated, so it earns no stars.
    if (optimal === undefined) continue;
    const stars = starsFor(record.bestMoves, optimal);
    totalStars += stars;
    if (optimal >= 40) longHaul += 1;
    if (stars === 3) {
      threeStars += 1;
      threeStarsByBand[level.difficulty] += 1;
      if (optimal >= 30) bigBrain += 1;
    }
  }
  const run = ctx.event?.type === "run" ? ctx.event : undefined;
  const runOptimal = run ? (ctx.optimals[run.levelId] ?? run.optimal) : undefined;
  const runBand = run && !run.custom ? ctx.levels.find((level) => level.id === run.levelId)?.difficulty : undefined;
  return {
    cleared,
    clearedByBand,
    bandSize,
    threeStars,
    threeStarsByBand,
    totalStars,
    totalCompletions,
    maxCompletions,
    bigBrain,
    longHaul,
    gold,
    goldByBand,
    goldBigBrain,
    ...(run ? { run } : {}),
    ...(run && runOptimal !== undefined ? { runOptimal, runStars: starsFor(run.moves, runOptimal) } : {}),
    ...(runBand ? { runBand } : {}),
    ctx,
    counters,
  };
}

/** A count-based rule: reaches its goal when `value` is at least `goal`. */
const count = (
  id: string,
  category: AchievementCategory,
  icon: IconName,
  goal: number | ((facts: Facts) => number),
  value: (facts: Facts) => number,
): AchievementDefinition => ({
  id,
  category,
  icon,
  goal: typeof goal === "number" ? () => goal : goal,
  measure: value,
});

/** A one-off feat: unlocks when `test` holds while its event is handled (or, for state-based ones, at any time). */
const feat = (
  id: string,
  category: AchievementCategory,
  icon: IconName,
  test: (facts: Facts) => boolean,
): AchievementDefinition => ({ id, category, icon, measure: (facts) => (test(facts) ? 1 : 0) });

/**
 * The run just finished, when it was a bundled level (custom maps are excluded from most badges so
 * they cannot be made trivially easy by design).
 *
 * @param facts - Numbers for this evaluation.
 * @returns The run, or undefined.
 */
const bundledRun = (facts: Facts): RunEvent | undefined => (facts.run && !facts.run.custom ? facts.run : undefined);

/**
 * A clean attempt: not resumed from a save and no hint or undo used.
 *
 * @param run - The finished run.
 * @returns True when no help was used.
 */
const unassisted = (run: RunEvent): boolean => !run.resumed && run.hints === 0 && run.undos === 0;

/**
 * A band's achievement: clear every level of it.
 *
 * @param band - The band.
 * @param icon - Badge icon.
 * @returns The definition.
 */
const bandClear = (band: Difficulty, icon: IconName) =>
  count(`band-${band}`, "bands", icon, (f) => Math.max(1, f.bandSize[band]), (f) => f.clearedByBand[band]);

/**
 * Every achievement, in display order within its category. Adding one is a new entry here plus its
 * `ach.<id>.name` and `ach.<id>.desc` strings in both locale files; ids are saved, so never rename one.
 */
const BASE_ACHIEVEMENTS: readonly AchievementDefinition[] = [
  // Journey: how many levels have been cleared.
  count("first-escape", "journey", "check", 1, (f) => f.cleared),
  count("city-driver", "journey", "check", 10, (f) => f.cleared),
  count("daily-commuter", "journey", "check", 25, (f) => f.cleared),
  count("road-regular", "journey", "levels", 50, (f) => f.cleared),
  count("taxi-driver", "journey", "levels", 100, (f) => f.cleared),
  count("road-legend", "journey", "levels", 200, (f) => f.cleared),
  count("master-of-the-road", "journey", "play", (f) => Math.max(1, f.ctx.levels.length), (f) => f.cleared),

  // Bands: finish a whole difficulty.
  bandClear("starter", "check"),
  bandClear("easy", "check"),
  bandClear("medium", "levels"),
  bandClear("hard", "levels"),
  bandClear("expert", "play"),
  bandClear("challenge", "star"),

  // Stars: the quality of the clears.
  count("bullseye", "stars", "star", 1, (f) => f.threeStars),
  count("sharpshooter", "stars", "star", 10, (f) => f.threeStars),
  count("perfectionist", "stars", "star", 50, (f) => f.threeStars),
  count("flawless-fleet", "stars", "star", 100, (f) => f.threeStars),
  count("star-collector", "stars", "star", 100, (f) => f.totalStars),
  count("constellation", "stars", "star", 300, (f) => f.totalStars),
  count("galaxy-brain", "stars", "star", 600, (f) => f.totalStars),
  count("straight-a-student", "stars", "star", (f) => Math.max(1, f.bandSize.starter), (f) => f.threeStarsByBand.starter),
  count("easy-does-it", "stars", "star", (f) => Math.max(1, f.bandSize.easy), (f) => f.threeStarsByBand.easy),

  // Gold: the shortest solution with no hint, undo or restart. Derived from the saved medals.
  count("first-gold", "stars", "star", 1, (f) => f.gold),
  count("gold-rush", "stars", "star", 10, (f) => f.gold),
  count("gold-standard", "stars", "star", 25, (f) => f.gold),
  count("gold-vault", "stars", "star", 50, (f) => f.gold),
  count("golden-age", "stars", "star", 100, (f) => f.gold),
  count("golden-grandmaster", "stars", "star", 1, (f) => f.goldByBand.challenge),
  count("gold-big-brain", "stars", "star", 1, (f) => f.goldBigBrain),
  count("heart-of-gold", "stars", "star", (f) => Math.max(1, f.bandSize.starter), (f) => f.goldByBand.starter),

  // Style: how you got there.
  feat("clean-getaway", "style", "star", (f) => {
    const run = bundledRun(f);
    return !!run && unassisted(run) && f.runStars === 3;
  }),
  count("self-reliant", "style", "hint", 10, (f) => f.counters.noHintRuns ?? 0),
  count("no-regrets", "style", "undo", 25, (f) => f.counters.noUndoRuns ?? 0),
  feat("second-wind", "style", "restart", (f) => (bundledRun(f)?.restarts ?? 0) >= 1),
  feat("rewind-master", "style", "undo", (f) => (f.run?.undos ?? 0) >= 20),
  feat("asked-for-directions", "style", "hint", (f) => (f.run?.hints ?? 0) >= 1),
  feat("own-compass", "style", "hint", (f) => {
    const run = bundledRun(f);
    return (
      !!run &&
      run.firstClear &&
      !run.resumed &&
      run.hints === 0 &&
      (f.runBand === "hard" || f.runBand === "expert" || f.runBand === "challenge")
    );
  }),

  // Speed: the clock, in either direction.
  feat("lightning-reflexes", "speed", "play", (f) => !!bundledRun(f) && f.run!.timeMs <= 5_000 && (f.runOptimal ?? 0) >= 4),
  feat("speed-demon", "speed", "play", (f) => !!bundledRun(f) && f.run!.timeMs <= 10_000 && (f.runOptimal ?? 0) >= 6),
  feat("scenic-route", "speed", "pause", (f) => !!bundledRun(f) && f.run!.timeMs >= 600_000),

  // Feats: unusual or hard things.
  count("grandmaster", "feats", "star", 1, (f) => f.threeStarsByBand.challenge),
  count("big-brain", "feats", "star", 1, (f) => f.bigBrain),
  count("long-haul", "feats", "levels", 1, (f) => f.longHaul),
  feat("lucky-seven", "feats", "star", (f) => bundledRun(f)?.moves === 7),
  count("deja-vu", "feats", "restart", 10, (f) => f.maxCompletions),
  count("on-repeat", "feats", "restart", 100, (f) => f.totalCompletions),

  // Clock: when you play.
  feat("night-owl", "clock", "pause", (f) => !!f.run && f.run.at.getHours() < 5),
  feat("early-bird", "clock", "sound", (f) => !!f.run && f.run.at.getHours() >= 5 && f.run.at.getHours() < 8),
  feat("lunch-break", "clock", "sound", (f) => !!f.run && f.run.at.getHours() === 12),

  // Creator: maps.
  count("architect", "creator", "levels", 1, (f) => f.ctx.maps.created),
  count("city-planner", "creator", "levels", 5, (f) => f.ctx.maps.created),
  count("urban-sprawl", "creator", "levels", 15, (f) => f.ctx.maps.created),
  count("good-neighbour", "creator", "install", 1, (f) => f.ctx.maps.imported),
  feat("show-off", "creator", "install", (f) => f.ctx.event?.type === "map-shared"),
  feat("test-driver", "creator", "play", (f) => f.run?.custom === true),

  // Social and cloud.
  feat("cloud-nine", "social", "cloud", (f) => f.ctx.signedIn),
  count("a-little-help", "social", "hint", 1, (f) => f.counters.friendHints ?? 0),

  // Daily goal: days the gentle goal was reached (a counter, since it cannot be derived from progress).
  count("goal-getter", "journey", "check", 1, (f) => f.counters.goalDays ?? 0),
  count("good-habit", "journey", "check", 7, (f) => f.counters.goalDays ?? 0),
  count("creature-of-habit", "journey", "levels", 30, (f) => f.counters.goalDays ?? 0),
  count("clockwork", "journey", "play", 100, (f) => f.counters.goalDays ?? 0),

  // Weekly challenge: weeks it was cleared (a counter), and clearing it with the shortest solution.
  count("challenge-accepted", "journey", "medal", 1, (f) => f.counters.weeklyClears ?? 0),
  count("month-of-mondays", "journey", "medal", 4, (f) => f.counters.weeklyClears ?? 0),
  count("season-ticket", "journey", "medal", 12, (f) => f.counters.weeklyClears ?? 0),
  count("half-year-hero", "journey", "medal", 26, (f) => f.counters.weeklyClears ?? 0),
  feat("weekly-ace", "feats", "star", (f) => f.ctx.event?.type === "weekly-challenge" && f.ctx.event.perfect),
  feat("polyglot", "social", "sound", (f) => f.ctx.event?.type === "language-changed"),
];

/**
 * Ladders: ids of the same goal at rising levels, lowest first. Only these are shown as one card
 * with levels; every other achievement stands alone.
 */
export const LADDERS: Readonly<Record<string, readonly string[]>> = {
  clears: ["first-escape", "city-driver", "daily-commuter", "road-regular", "taxi-driver", "road-legend", "master-of-the-road"],
  "three-stars": ["bullseye", "sharpshooter", "perfectionist", "flawless-fleet"],
  "total-stars": ["star-collector", "constellation", "galaxy-brain"],
  maps: ["architect", "city-planner", "urban-sprawl"],
  gold: ["first-gold", "gold-rush", "gold-standard", "gold-vault", "golden-age"],
  "daily-goal": ["goal-getter", "good-habit", "creature-of-habit", "clockwork"],
  weekly: ["challenge-accepted", "month-of-mondays", "season-ticket", "half-year-hero"],
};

/** Every achievement, with the ladder level filled in for the ones that belong to a ladder. */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = BASE_ACHIEVEMENTS.map((definition) => {
  for (const [family, ids] of Object.entries(LADDERS)) {
    const index = ids.indexOf(definition.id);
    if (index >= 0) return { ...definition, tier: { family, level: index + 1 } };
  }
  return definition;
});

/**
 * Looks up an achievement by id.
 *
 * @param id - Achievement id.
 * @returns The definition, or undefined for an id this version does not know.
 */
export function getAchievement(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((definition) => definition.id === id);
}
