// @vitest-environment node
import { describe, expect, it } from "vitest";
import { frontierIndex, isLevelUnlocked } from "../../src/game/progression/unlock";

const LEVELS = ["a", "b", "c", "d", "e"].map((id) => ({ id }));

describe("ordered progression", () => {
  it("opens only the first level for a new player", () => {
    const none = new Set<string>();
    expect(frontierIndex(LEVELS, none)).toBe(0);
    expect(LEVELS.map((level) => isLevelUnlocked(LEVELS, none, level.id))).toEqual([true, false, false, false, false]);
  });

  it("opens the next level after each one that is cleared", () => {
    const two = new Set(["a", "b"]);
    expect(frontierIndex(LEVELS, two)).toBe(2);
    expect(LEVELS.map((level) => isLevelUnlocked(LEVELS, two, level.id))).toEqual([true, true, true, false, false]);
  });

  it("opens everything once the last level is cleared", () => {
    const all = new Set(LEVELS.map((level) => level.id));
    expect(frontierIndex(LEVELS, all)).toBe(LEVELS.length);
    expect(LEVELS.every((level) => isLevelUnlocked(LEVELS, all, level.id))).toBe(true);
  });

  it("keeps a level open when it was cleared past a gap (progress from before the rule)", () => {
    const gap = new Set(["a", "d"]);
    expect(frontierIndex(LEVELS, gap)).toBe(1);
    expect(LEVELS.map((level) => isLevelUnlocked(LEVELS, gap, level.id))).toEqual([true, true, false, true, false]);
  });

  it("does not treat an id that is not in the list as open", () => {
    expect(isLevelUnlocked(LEVELS, new Set(["zzz"]), "zzz")).toBe(false);
    expect(isLevelUnlocked([], new Set(), "a")).toBe(false);
  });
});
