// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { createRng } from "../../src/game/generator";
import { pickStateByDistance } from "../../src/game/generator/strategies/walk";
import goldens from "../goldens/goldens.json";
import { hashJson } from "../goldens/hash";
import { referencePickStateByDistance } from "./reference-walk";

/**
 * `pickStateByDistance` (built on the fast state-space explorer) must choose exactly the board the
 * original engine-based version chose for the same random stream. The original is very slow, so its
 * choices were recorded once in `tests/goldens/goldens.json` (rebuild with `npm run test:goldens`
 * after changing a level or the reference). A tiny live check keeps the reference itself exercised.
 */
describe("pickStateByDistance matches the recorded reference choices", () => {
  it("recorded the goldens for the current level data", () => {
    for (const levelId of new Set(goldens.picks.map((p) => p.levelId))) {
      const level = BUILT_IN_LEVELS.find((l) => l.id === levelId)!;
      const stale = goldens.picks.find((p) => p.levelId === levelId && p.hash !== hashJson(level));
      expect(stale, `${levelId} changed: run npm run test:goldens`).toBeUndefined();
    }
  });

  it.each(goldens.picks.map((pick, i) => [`${pick.levelId} seed ${pick.seed} cap ${pick.cap} #${i}`, pick] as const))(
    "%s",
    (_name, pick) => {
      const level = BUILT_IN_LEVELS.find((l) => l.id === pick.levelId)!;
      const chosen = pickStateByDistance(level, createRng(pick.seed), pick.target, pick.cap);
      expect(chosen ?? null).toEqual(pick.state);
    },
  );
});

describe("live check against the reference", () => {
  // A small space (first starter level) with a tight cap, so the slow reference stays quick.
  it("picks the same board as the reference when the cap cuts exploration short", () => {
    const level = BUILT_IN_LEVELS[0]!;
    for (const seed of ["x", "y"]) {
      const target = { min: 3, max: 6 };
      expect(pickStateByDistance(level, createRng(seed), target, 150)).toEqual(
        referencePickStateByDistance(level, createRng(seed), target, 150),
      );
    }
  });
});
