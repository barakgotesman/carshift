// @vitest-environment node
import { describe, expect, it } from "vitest";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import {
  ACHIEVEMENTS,
  EMPTY_ACHIEVEMENTS,
  LADDERS,
  evaluateAchievements,
  progressOf,
  type AchievementContext,
  type AchievementData,
  type AchievementEvent,
} from "../../src/game/achievements";
import en from "../../src/i18n/locales/en.json";
import he from "../../src/i18n/locales/he.json";

const LEVELS = BUILT_IN_LEVELS.map((level) => ({ id: level.id, difficulty: level.difficulty }));
const NOW = new Date("2026-12-10T12:00:00.000Z");

/** Progress where the first `n` levels are cleared in exactly the shortest number of moves (3 stars). */
function perfectProgress(n: number, ids = BUILT_IN_LEVELS.slice(0, n).map((level) => level.id)) {
  return Object.fromEntries(ids.map((id) => [id, { bestMoves: LEVEL_OPTIMALS[id]!, completions: 1 }]));
}

/** A context with sensible empty defaults. */
function context(overrides: Partial<AchievementContext> = {}): AchievementContext {
  return { levels: LEVELS, optimals: LEVEL_OPTIMALS, progress: {}, maps: { created: 0, imported: 0 }, signedIn: false, ...overrides };
}

/** Evaluates once from nothing and returns the unlocked ids. */
function unlockedBy(ctx: AchievementContext, data: AchievementData = EMPTY_ACHIEVEMENTS): string[] {
  return evaluateAchievements(data, ctx, NOW).unlocked;
}

/** A finished run on a bundled level with no help, unless changed. */
function run(overrides: Partial<Extract<AchievementEvent, { type: "run" }>> = {}): AchievementEvent {
  return {
    type: "run",
    levelId: "starter-01",
    custom: false,
    moves: LEVEL_OPTIMALS["starter-01"]!,
    timeMs: 30_000,
    undos: 0,
    hints: 0,
    restarts: 0,
    resumed: false,
    firstClear: true,
    at: new Date(2026, 11, 10, 15, 0, 0),
    ...overrides,
  };
}

describe("the catalog", () => {
  it("has unique ids", () => {
    const ids = ACHIEVEMENTS.map((definition) => definition.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a name and a description in both languages for every achievement, and none left over", () => {
    for (const language of [en, he] as Record<string, string>[]) {
      for (const definition of ACHIEVEMENTS) {
        expect(language[`ach.${definition.id}.name`], `${definition.id} name`).toBeTruthy();
        expect(language[`ach.${definition.id}.desc`], `${definition.id} description`).toBeTruthy();
      }
      const known = new Set(ACHIEVEMENTS.map((definition) => definition.id));
      const stray = Object.keys(language)
        .map((key) => /^ach\.(.+)\.(name|desc)$/.exec(key)?.[1])
        .filter((id): id is string => id !== undefined && !known.has(id));
      expect(stray).toEqual([]);
    }
  });

  it("defines every ladder with known ids, lowest level first", () => {
    const ids = new Set(ACHIEVEMENTS.map((definition) => definition.id));
    for (const [family, members] of Object.entries(LADDERS)) {
      members.forEach((id, index) => {
        expect(ids.has(id), `${family}: ${id}`).toBe(true);
        expect(ACHIEVEMENTS.find((definition) => definition.id === id)?.tier).toEqual({ family, level: index + 1 });
      });
    }
  });

  it("asks for more at every higher level of a ladder", () => {
    const facts = context({ progress: perfectProgress(BUILT_IN_LEVELS.length) });
    for (const members of Object.values(LADDERS)) {
      const goals = members.map((id) => progressOf(ACHIEVEMENTS.find((d) => d.id === id)!, facts, {}).goal);
      expect(goals).toEqual([...goals].sort((a, b) => a - b));
      expect(new Set(goals).size).toBe(goals.length);
    }
  });
});

describe("achievements earned from past progress", () => {
  it("unlocks nothing for a brand-new player", () => {
    expect(unlockedBy(context())).toEqual([]);
  });

  it("counts cleared levels at the exact thresholds", () => {
    expect(unlockedBy(context({ progress: perfectProgress(9) }))).toContain("first-escape");
    expect(unlockedBy(context({ progress: perfectProgress(9) }))).not.toContain("city-driver");
    expect(unlockedBy(context({ progress: perfectProgress(10) }))).toContain("city-driver");
    expect(unlockedBy(context({ progress: perfectProgress(24) }))).not.toContain("daily-commuter");
    expect(unlockedBy(context({ progress: perfectProgress(25) }))).toContain("daily-commuter");
  });

  it("unlocks the whole pack achievement only when every level is cleared", () => {
    const all = perfectProgress(BUILT_IN_LEVELS.length);
    expect(unlockedBy(context({ progress: all }))).toContain("master-of-the-road");
    const { [BUILT_IN_LEVELS[0]!.id]: _removed, ...missingOne } = all;
    void _removed;
    expect(unlockedBy(context({ progress: missingOne }))).not.toContain("master-of-the-road");
  });

  it("needs every level of a band for its band achievement", () => {
    const starters = BUILT_IN_LEVELS.filter((level) => level.difficulty === "starter").map((level) => level.id);
    expect(unlockedBy(context({ progress: perfectProgress(0, starters) }))).toContain("band-starter");
    expect(unlockedBy(context({ progress: perfectProgress(0, starters.slice(1)) }))).not.toContain("band-starter");
    expect(unlockedBy(context({ progress: perfectProgress(0, starters) }))).toContain("straight-a-student");
  });

  it("rates levels by their best move count: only shortest solutions earn three stars", () => {
    const sloppy = Object.fromEntries(
      BUILT_IN_LEVELS.slice(0, 10).map((level) => [level.id, { bestMoves: LEVEL_OPTIMALS[level.id]! + 50, completions: 1 }]),
    );
    expect(unlockedBy(context({ progress: sloppy }))).not.toContain("bullseye");
    expect(unlockedBy(context({ progress: perfectProgress(1) }))).toContain("bullseye");
    expect(unlockedBy(context({ progress: perfectProgress(9) }))).not.toContain("sharpshooter");
    expect(unlockedBy(context({ progress: perfectProgress(10) }))).toContain("sharpshooter");
  });

  it("counts total stars across levels (one star each for a sloppy clear)", () => {
    const sloppy = Object.fromEntries(
      BUILT_IN_LEVELS.slice(0, 100).map((level) => [level.id, { bestMoves: LEVEL_OPTIMALS[level.id]! + 500, completions: 1 }]),
    );
    expect(unlockedBy(context({ progress: sloppy }))).toContain("star-collector");
    const ninetyNine = Object.fromEntries(Object.entries(sloppy).slice(0, 99));
    expect(unlockedBy(context({ progress: ninetyNine }))).not.toContain("star-collector");
  });

  it("rewards long and hard levels and repeats", () => {
    const hardest = BUILT_IN_LEVELS.find((level) => LEVEL_OPTIMALS[level.id]! >= 40)!;
    expect(unlockedBy(context({ progress: perfectProgress(0, [hardest.id]) }))).toEqual(
      expect.arrayContaining(["long-haul", "big-brain"]),
    );
    const replayed = { "starter-01": { bestMoves: 4, completions: 10 } };
    expect(unlockedBy(context({ progress: replayed }))).toContain("deja-vu");
    expect(unlockedBy(context({ progress: { "starter-01": { bestMoves: 4, completions: 9 } } }))).not.toContain("deja-vu");
    const spread = Object.fromEntries(BUILT_IN_LEVELS.slice(0, 20).map((level) => [level.id, { bestMoves: 99, completions: 5 }]));
    expect(unlockedBy(context({ progress: spread }))).toContain("on-repeat");
  });

  it("counts maps by where they came from", () => {
    expect(unlockedBy(context({ maps: { created: 1, imported: 0 } }))).toContain("architect");
    expect(unlockedBy(context({ maps: { created: 4, imported: 0 } }))).not.toContain("city-planner");
    expect(unlockedBy(context({ maps: { created: 5, imported: 0 } }))).toContain("city-planner");
    expect(unlockedBy(context({ maps: { created: 0, imported: 1 } }))).toEqual(["good-neighbour"]);
  });

  it("unlocks cloud-nine for a signed-in player", () => {
    expect(unlockedBy(context({ signedIn: true }))).toEqual(["cloud-nine"]);
  });
});

describe("evaluation rules", () => {
  it("never unlocks twice and keeps the original unlock time", () => {
    const ctx = context({ progress: perfectProgress(12) });
    const first = evaluateAchievements(EMPTY_ACHIEVEMENTS, ctx, NOW);
    expect(first.unlocked.length).toBeGreaterThan(0);
    const later = evaluateAchievements(first.data, ctx, new Date("2027-01-01T00:00:00.000Z"));
    expect(later.unlocked).toEqual([]);
    expect(later.data.unlocked).toEqual(first.data.unlocked);
  });

  it("keeps an unlock even when progress later shrinks", () => {
    const first = evaluateAchievements(EMPTY_ACHIEVEMENTS, context({ progress: perfectProgress(10) }), NOW);
    const after = evaluateAchievements(first.data, context(), NOW);
    expect(after.data.unlocked["city-driver"]).toBe(first.data.unlocked["city-driver"]);
  });

  it("does not change its inputs", () => {
    const data: AchievementData = { unlocked: { x: NOW.toISOString() }, counters: { noHintRuns: 1 } };
    const copy = structuredClone(data);
    evaluateAchievements(data, context({ progress: perfectProgress(3) }), NOW);
    expect(data).toEqual(copy);
  });

  it("reports progress towards a goal, capped at the goal", () => {
    const ctx = context({ progress: perfectProgress(7) });
    const definition = ACHIEVEMENTS.find((d) => d.id === "city-driver")!;
    expect(progressOf(definition, ctx, {})).toEqual({ current: 7, goal: 10 });
    expect(progressOf(definition, context({ progress: perfectProgress(40) }), {})).toEqual({ current: 10, goal: 10 });
  });
});

describe("achievements earned while playing", () => {
  it("counts the run itself even though progress has not been saved yet", () => {
    const result = evaluateAchievements(EMPTY_ACHIEVEMENTS, context({ event: run() }), NOW);
    expect(result.unlocked).toEqual(expect.arrayContaining(["first-escape", "bullseye", "clean-getaway"]));
  });

  it("gives clean-getaway only for a three-star run with no hint, no undo and not resumed", () => {
    expect(unlockedBy(context({ event: run() }))).toContain("clean-getaway");
    expect(unlockedBy(context({ event: run({ undos: 1 }) }))).not.toContain("clean-getaway");
    expect(unlockedBy(context({ event: run({ hints: 1 }) }))).not.toContain("clean-getaway");
    expect(unlockedBy(context({ event: run({ resumed: true }) }))).not.toContain("clean-getaway");
    expect(unlockedBy(context({ event: run({ moves: 99 }) }))).not.toContain("clean-getaway");
    expect(unlockedBy(context({ event: run({ custom: true, levelId: "my-map" }) }))).not.toContain("clean-getaway");
  });

  it("recognises assisted and persistent play", () => {
    expect(unlockedBy(context({ event: run({ hints: 1 }) }))).toContain("asked-for-directions");
    expect(unlockedBy(context({ event: run({ undos: 20 }) }))).toContain("rewind-master");
    expect(unlockedBy(context({ event: run({ undos: 19 }) }))).not.toContain("rewind-master");
    expect(unlockedBy(context({ event: run({ restarts: 1 }) }))).toContain("second-wind");
    expect(unlockedBy(context({ event: run() }))).not.toContain("second-wind");
  });

  it("counts only first clears towards the no-hint and no-undo ladders", () => {
    let data = EMPTY_ACHIEVEMENTS;
    for (let i = 0; i < 9; i += 1) data = evaluateAchievements(data, context({ event: run({ firstClear: true }) }), NOW).data;
    expect(data.counters.noHintRuns).toBe(9);
    expect(data.unlocked["self-reliant"]).toBeUndefined();
    // Replays do not count: the same easy level cannot be farmed.
    data = evaluateAchievements(data, context({ event: run({ firstClear: false }) }), NOW).data;
    expect(data.counters.noHintRuns).toBe(9);
    // A resumed play, or one that used help, does not count either.
    data = evaluateAchievements(data, context({ event: run({ resumed: true }) }), NOW).data;
    data = evaluateAchievements(data, context({ event: run({ hints: 2 }) }), NOW).data;
    expect(data.counters.noHintRuns).toBe(9);
    const tenth = evaluateAchievements(data, context({ event: run() }), NOW);
    expect(tenth.unlocked).toContain("self-reliant");
  });

  it("only gives own-compass for a new hard-or-above level cleared without a hint", () => {
    const hard = BUILT_IN_LEVELS.find((level) => level.difficulty === "hard")!;
    const hardRun = { levelId: hard.id, moves: LEVEL_OPTIMALS[hard.id]! + 3 };
    expect(unlockedBy(context({ event: run(hardRun) }))).toContain("own-compass");
    expect(unlockedBy(context({ event: run({ ...hardRun, hints: 1 }) }))).not.toContain("own-compass");
    expect(unlockedBy(context({ event: run({ ...hardRun, firstClear: false }) }))).not.toContain("own-compass");
    expect(unlockedBy(context({ event: run() }))).not.toContain("own-compass");
  });

  it("rewards speed only on levels that are not trivial", () => {
    const six = BUILT_IN_LEVELS.find((level) => LEVEL_OPTIMALS[level.id]! >= 6)!;
    expect(unlockedBy(context({ event: run({ levelId: six.id, moves: 6, timeMs: 9_999 }) }))).toContain("speed-demon");
    expect(unlockedBy(context({ event: run({ levelId: six.id, moves: 6, timeMs: 10_001 }) }))).not.toContain("speed-demon");
    // starter-01 needs 4 moves: fast enough for lightning reflexes but never a speed demon.
    const fast = unlockedBy(context({ event: run({ timeMs: 4_000 }) }));
    expect(fast).toContain("lightning-reflexes");
    expect(fast).not.toContain("speed-demon");
    expect(unlockedBy(context({ event: run({ timeMs: 600_000 }) }))).toContain("scenic-route");
    expect(unlockedBy(context({ event: run({ timeMs: 599_999 }) }))).not.toContain("scenic-route");
  });

  it("rewards the time of day by local hour", () => {
    const at = (hour: number) => new Date(2026, 11, 10, hour, 30, 0);
    expect(unlockedBy(context({ event: run({ at: at(0) }) }))).toContain("night-owl");
    expect(unlockedBy(context({ event: run({ at: at(4) }) }))).toContain("night-owl");
    expect(unlockedBy(context({ event: run({ at: at(5) }) }))).not.toContain("night-owl");
    expect(unlockedBy(context({ event: run({ at: at(5) }) }))).toContain("early-bird");
    expect(unlockedBy(context({ event: run({ at: at(8) }) }))).not.toContain("early-bird");
    expect(unlockedBy(context({ event: run({ at: at(12) }) }))).toContain("lunch-break");
    expect(unlockedBy(context({ event: run({ at: at(15) }) }))).not.toEqual(expect.arrayContaining(["night-owl", "early-bird", "lunch-break"]));
  });

  it("gives lucky-seven for exactly seven moves", () => {
    expect(unlockedBy(context({ event: run({ moves: 7 }) }))).toContain("lucky-seven");
    expect(unlockedBy(context({ event: run({ moves: 8 }) }))).not.toContain("lucky-seven");
  });

  it("gives test-driver for a custom map and keeps bundled-only badges away from it", () => {
    const custom = unlockedBy(context({ event: run({ custom: true, levelId: "my-map", moves: 7, timeMs: 1_000 }) }));
    expect(custom).toContain("test-driver");
    expect(custom).not.toContain("lucky-seven");
    expect(custom).not.toContain("first-escape");
    expect(unlockedBy(context({ event: run() }))).not.toContain("test-driver");
  });

  it("handles one-off events and friend hints", () => {
    expect(unlockedBy(context({ event: { type: "map-shared" } }))).toEqual(["show-off"]);
    expect(unlockedBy(context({ event: { type: "language-changed" } }))).toEqual(["polyglot"]);
    const friend = evaluateAchievements(EMPTY_ACHIEVEMENTS, context({ event: { type: "friend-hints", count: 2 } }), NOW);
    expect(friend.unlocked).toEqual(["a-little-help"]);
    expect(friend.data.counters.friendHints).toBe(2);
    // A one-off event does not stay "true": the next check without it unlocks nothing new.
    expect(evaluateAchievements(EMPTY_ACHIEVEMENTS, context(), NOW).unlocked).toEqual([]);
  });

  it("counts days the daily goal was reached and climbs its ladder", () => {
    const first = evaluateAchievements(EMPTY_ACHIEVEMENTS, context({ event: { type: "daily-goal" } }), NOW);
    expect(first.unlocked).toEqual(["goal-getter"]);
    expect(first.data.counters.goalDays).toBe(1);
    // The seventh day unlocks the next step; a check without the event adds nothing.
    const sixDays = { unlocked: first.data.unlocked, counters: { goalDays: 6 } };
    const seventh = evaluateAchievements(sixDays, context({ event: { type: "daily-goal" } }), NOW);
    expect(seventh.unlocked).toEqual(["good-habit"]);
    expect(seventh.data.counters.goalDays).toBe(7);
    expect(evaluateAchievements(seventh.data, context(), NOW).unlocked).toEqual([]);
  });

  it("counts weekly challenges, and gives the ace feat only for a shortest solution", () => {
    const plain = evaluateAchievements(EMPTY_ACHIEVEMENTS, context({ event: { type: "weekly-challenge", perfect: false } }), NOW);
    expect(plain.unlocked).toEqual(["challenge-accepted"]);
    expect(plain.data.counters.weeklyClears).toBe(1);
    const ace = evaluateAchievements(EMPTY_ACHIEVEMENTS, context({ event: { type: "weekly-challenge", perfect: true } }), NOW);
    expect(ace.unlocked).toEqual(["challenge-accepted", "weekly-ace"]);
    // The fourth clear unlocks the next step of the ladder.
    const three = { unlocked: plain.data.unlocked, counters: { weeklyClears: 3 } };
    expect(evaluateAchievements(three, context({ event: { type: "weekly-challenge", perfect: false } }), NOW).unlocked).toEqual([
      "month-of-mondays",
    ]);
  });
});
