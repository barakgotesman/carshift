// @vitest-environment node
import { describe, expect, it } from "vitest";
import { frontierIndex, isLevelUnlocked } from "../../src/game/progression/unlock";

const LEVELS = ["a", "b", "c", "d", "e"].map((id) => ({ id }));

describe("level access", () => {
  it("opens every level for a new player", () => {
    const none = new Set<string>();
    expect(LEVELS.map((level) => isLevelUnlocked(LEVELS, none, level.id))).toEqual([true, true, true, true, true]);
  });

  it("keeps every level open whatever has been cleared", () => {
    const gap = new Set(["a", "d"]);
    expect(LEVELS.every((level) => isLevelUnlocked(LEVELS, gap, level.id))).toBe(true);
  });

  it("still reports the first uncleared level", () => {
    expect(frontierIndex(LEVELS, new Set())).toBe(0);
    expect(frontierIndex(LEVELS, new Set(["a", "b"]))).toBe(2);
    expect(frontierIndex(LEVELS, new Set(LEVELS.map((level) => level.id)))).toBe(LEVELS.length);
  });

  it("does not treat an id that is not in the list as open", () => {
    expect(isLevelUnlocked(LEVELS, new Set(["zzz"]), "zzz")).toBe(false);
    expect(isLevelUnlocked([], new Set(), "a")).toBe(false);
  });
});
