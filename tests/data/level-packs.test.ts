// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  BUILT_IN_LEVELS,
  getLevelById,
  getLevelNumber,
  getNextLevel,
} from "../../src/data/level-packs";
import { validateLevel } from "../../src/game/engine";
import { verifyLevelSync } from "../../src/game/solver";

describe("built-in level pack", () => {
  it("has unique ids", () => {
    const ids = BUILT_IN_LEVELS.map((level) => level.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(BUILT_IN_LEVELS.map((level) => [level.id, level] as const))(
    "%s is valid, solvable, and its solution replays through the engine",
    (_id, level) => {
      expect(validateLevel(level).valid).toBe(true);
      // One search is enough: the verification already carries the solver result.
      const verification = verifyLevelSync(level);
      expect(verification.status).toBe("verified");
      expect(verification.solver?.minimumMoves).toBeGreaterThan(0);
    },
  );

  it("navigates in play order", () => {
    expect(getLevelNumber(BUILT_IN_LEVELS[0]!.id)).toBe(1);
    expect(getNextLevel(BUILT_IN_LEVELS[0]!.id)?.id).toBe(BUILT_IN_LEVELS[1]!.id);
    expect(getNextLevel(BUILT_IN_LEVELS[BUILT_IN_LEVELS.length - 1]!.id)).toBeUndefined();
    expect(getLevelById("nope")).toBeUndefined();
  });
});
