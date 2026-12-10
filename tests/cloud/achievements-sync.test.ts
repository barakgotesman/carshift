// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { AchievementData } from "../../src/game/achievements";
import { mergeAchievements, mergeSaves } from "../../src/services/cloud/merge";
import { EMPTY_SAVE, parseCloudState, toCloudState, type SaveData } from "../../src/services/cloud/snapshot";

const NOW = Date.parse("2026-12-10T12:00:00.000Z");
const a: AchievementData = {
  unlocked: { "first-escape": "2026-12-03T10:00:00.000Z", "city-driver": "2026-12-05T10:00:00.000Z" },
  counters: { noHintRuns: 4, friendHints: 1 },
};
const b: AchievementData = {
  unlocked: { "first-escape": "2026-12-01T10:00:00.000Z", bullseye: "2026-12-06T10:00:00.000Z" },
  counters: { noHintRuns: 2, noUndoRuns: 7 },
};

describe("mergeAchievements", () => {
  it("keeps every unlock from both sides with the earliest time, and the larger total", () => {
    expect(mergeAchievements(a, b)).toEqual({
      unlocked: {
        "first-escape": "2026-12-01T10:00:00.000Z",
        "city-driver": "2026-12-05T10:00:00.000Z",
        bullseye: "2026-12-06T10:00:00.000Z",
      },
      counters: { noHintRuns: 4, friendHints: 1, noUndoRuns: 7 },
    });
  });

  it("does not depend on the order of the sides", () => {
    expect(mergeAchievements(a, b)).toEqual(mergeAchievements(b, a));
  });

  it("never loses anything: every id and total of either side survives", () => {
    const merged = mergeAchievements(a, b)!;
    for (const side of [a, b]) {
      for (const id of Object.keys(side.unlocked)) expect(merged.unlocked[id]).toBeDefined();
      for (const [name, value] of Object.entries(side.counters)) expect(merged.counters[name]).toBeGreaterThanOrEqual(value);
    }
  });

  it("returns the other side when one is missing, and nothing when both are", () => {
    expect(mergeAchievements(a, undefined)).toEqual(a);
    expect(mergeAchievements(undefined, b)).toEqual(b);
    expect(mergeAchievements(undefined, undefined)).toBeUndefined();
  });

  it("does not change its inputs", () => {
    const copy = structuredClone([a, b]);
    mergeAchievements(a, b);
    expect([a, b]).toEqual(copy);
  });
});

describe("saves with achievements", () => {
  it("carries merged achievements through mergeSaves, and leaves them out when neither side has any", () => {
    const withA: SaveData = { ...EMPTY_SAVE, achievements: a };
    const withB: SaveData = { ...EMPTY_SAVE, achievements: b };
    expect(mergeSaves(withA, withB, NOW).achievements).toEqual(mergeAchievements(a, b));
    expect("achievements" in mergeSaves(EMPTY_SAVE, EMPTY_SAVE, NOW)).toBe(false);
  });

  it("round-trips through the stored cloud form", () => {
    const stored = toCloudState({ ...EMPTY_SAVE, achievements: a });
    expect(parseCloudState(stored)?.achievements).toEqual(a);
  });

  it("reads an older document that has no achievements", () => {
    const stored = toCloudState(EMPTY_SAVE);
    expect("achievements" in stored).toBe(false);
    expect(parseCloudState(stored)).toEqual({ progress: {}, deletedMaps: {} });
  });

  it("drops damaged achievements instead of rejecting the whole save", () => {
    const stored = { ...toCloudState({ ...EMPTY_SAVE, achievements: a }), achievements: { unlocked: { x: "not a date" }, counters: {} } };
    const parsed = parseCloudState(stored);
    expect(parsed).toBeDefined();
    expect(parsed?.achievements).toBeUndefined();
  });
});
