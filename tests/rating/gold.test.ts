// @vitest-environment node
import { describe, expect, it } from "vitest";
import { EMPTY_ACHIEVEMENTS } from "../../src/game/achievements/types";
import { evaluateAchievements } from "../../src/game/achievements/evaluate";
import { isGoldRun, type GoldRun } from "../../src/game/rating/gold";
import { recordCompletion } from "../../src/storage/progress-repository";
import { mergeProgressEntry } from "../../src/services/cloud/merge";

/** A clean, optimal run on a bundled level; each test breaks one rule. */
const clean: GoldRun = { moves: 12, optimal: 12, custom: false, undos: 0, hints: 0, restarts: 0, resumed: false };

describe("isGoldRun", () => {
  it("awards gold for the exact shortest solution with no help", () => {
    expect(isGoldRun(clean)).toBe(true);
  });

  it.each([
    ["one extra move", { moves: 13 }],
    ["an undo", { undos: 1 }],
    ["a hint", { hints: 1 }],
    ["a restart", { restarts: 1 }],
    ["a resumed play", { resumed: true }],
    ["a user-made map", { custom: true }],
    ["an unknown optimum", { optimal: undefined }],
  ])("does not award gold with %s", (_name, change) => {
    expect(isGoldRun({ ...clean, ...change })).toBe(false);
  });
});

describe("gold in saved progress", () => {
  const now = new Date("2026-12-16T10:00:00Z");

  it("saves gold on a first clear and never takes it back", () => {
    const first = recordCompletion(undefined, "easy-01", 8, now, 1000, true);
    expect(first.gold).toBe(true);
    const later = recordCompletion(first, "easy-01", 9, now, 2000, false);
    expect(later.gold).toBe(true);
  });

  it("adds gold to an earlier plain clear", () => {
    const plain = recordCompletion(undefined, "easy-01", 8, now, 1000);
    expect(plain.gold).toBeUndefined();
    expect(recordCompletion(plain, "easy-01", 8, now, 900, true).gold).toBe(true);
  });

  it("keeps a medal from either side in the cloud merge", () => {
    const a = { bestMoves: 8, completedAt: "2026-12-01T00:00:00Z", completions: 1 };
    const b = { ...a, bestMoves: 9, gold: true as const };
    expect(mergeProgressEntry(a, b).gold).toBe(true);
    expect(mergeProgressEntry(b, a).gold).toBe(true);
    expect(mergeProgressEntry(a, a).gold).toBeUndefined();
  });
});

describe("gold achievements", () => {
  const levels = [
    { id: "starter-01", difficulty: "starter" as const },
    { id: "challenge-01", difficulty: "challenge" as const },
  ];
  const optimals = { "starter-01": 4, "challenge-01": 35 };
  const entry = (gold?: boolean) => ({ bestMoves: 4, completions: 1, ...(gold ? { gold } : {}) });
  const ctx = (progress: Record<string, ReturnType<typeof entry>>) => ({
    levels,
    optimals,
    progress,
    maps: { created: 0, imported: 0 },
    signedIn: false,
  });

  it("unlocks the gold family from saved medals", () => {
    const result = evaluateAchievements(EMPTY_ACHIEVEMENTS, ctx({ "starter-01": entry(true), "challenge-01": entry(true) }));
    expect(result.unlocked).toEqual(
      expect.arrayContaining(["first-gold", "golden-grandmaster", "gold-big-brain", "heart-of-gold"]),
    );
    expect(result.unlocked).not.toContain("gold-rush");
  });

  it("gives nothing for levels cleared without a medal", () => {
    const result = evaluateAchievements(EMPTY_ACHIEVEMENTS, ctx({ "starter-01": entry() }));
    expect(result.unlocked).not.toContain("first-gold");
  });

  it("counts the run that just finished, before it is saved", () => {
    const result = evaluateAchievements(EMPTY_ACHIEVEMENTS, {
      ...ctx({}),
      event: {
        type: "run", levelId: "starter-01", custom: false, moves: 4, timeMs: 5000, optimal: 4,
        undos: 0, hints: 0, restarts: 0, resumed: false, firstClear: true, gold: true, at: new Date(),
      },
    });
    expect(result.unlocked).toContain("first-gold");
  });
});
