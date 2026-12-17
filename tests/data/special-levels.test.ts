// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER, getLevelNumber } from "../../src/data/level-packs";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { validateLevel } from "../../src/game/engine";
import { verifyLevelSync } from "../../src/game/solver";

/**
 * Levels with rocks and broken cars: the 10th and 20th of each band's newest wave (owner decision
 * 2026-12-17, docs/decisions/0008-level-obstacles.md). Everything else has no blocks.
 */
const SPECIAL_IDS = [
  "starter-38",
  "starter-48",
  "easy-42",
  "easy-52",
  "medium-44",
  "medium-54",
  "hard-44",
  "hard-54",
  "expert-67",
  "expert-77",
  "challenge-115",
  "challenge-125",
];

/** How many levels each band had before this wave: they are never changed. */
const OLD_COUNTS: Record<string, number> = { starter: 28, easy: 32, medium: 34, hard: 34, expert: 57, challenge: 105 };

describe("levels with rocks and broken cars", () => {
  it("are exactly the 10th and 20th new level of every band, and nothing else has blocks", () => {
    const withBlocks = BUILT_IN_LEVELS.filter((l) => (l.obstacles?.length ?? 0) > 0).map((l) => l.id);
    expect(withBlocks.sort()).toEqual([...SPECIAL_IDS].sort());
  });

  it("have a sensible number of blocks, and at least one of the two kinds per level", () => {
    for (const id of SPECIAL_IDS) {
      const level = BUILT_IN_LEVELS.find((l) => l.id === id)!;
      expect(level.obstacles!.length, id).toBeGreaterThanOrEqual(1);
      expect(level.obstacles!.length, id).toBeLessThanOrEqual(6);
      expect(validateLevel(level).valid, id).toBe(true);
    }
  });

  it("are solvable with the real solver, with the shortest solution recorded for stars and hints", () => {
    for (const id of SPECIAL_IDS) {
      const level = BUILT_IN_LEVELS.find((l) => l.id === id)!;
      const result = verifyLevelSync(level, { maxVisitedStates: 200_000 });
      expect(result.status, id).toBe("verified");
      expect(LEVEL_OPTIMALS[id], id).toBe(result.solver?.minimumMoves);
    }
  });

  it("sit at the right place in the order: not easier than the level before, not harder than the one after", () => {
    for (const band of DIFFICULTY_ORDER) {
      const levels = BUILT_IN_LEVELS.filter((l) => l.difficulty === band);
      const wave = levels.slice(OLD_COUNTS[band]);
      expect(wave, band).toHaveLength(20);
      const moves = wave.map((l) => LEVEL_OPTIMALS[l.id]!);
      for (let i = 1; i < moves.length; i++) expect(moves[i]!, `${band} slot ${i + 1}`).toBeGreaterThanOrEqual(moves[i - 1]!);
      // Slots 10 and 20 are the special ones.
      expect(wave[9]!.obstacles?.length ?? 0, `${band} slot 10`).toBeGreaterThan(0);
      expect(wave[19]!.obstacles?.length ?? 0, `${band} slot 20`).toBeGreaterThan(0);
    }
  });

  it("keep every level's place in the numbering for the levels that existed before", () => {
    // The first levels of each band keep their ids; special levels are ordinary entries in the normal order.
    expect(BUILT_IN_LEVELS[0]!.id).toBe("starter-01");
    expect(getLevelNumber("starter-38")).toBe(38);
    expect(BUILT_IN_LEVELS.filter((l) => l.difficulty === "starter")).toHaveLength(48);
  });
});
