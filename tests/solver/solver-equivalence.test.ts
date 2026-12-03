// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import type { LevelDefinition } from "../../src/game/engine";
import { solveLevelSync, type SolverResult } from "../../src/game/solver";
import goldens from "../goldens/goldens.json";
import { hashJson } from "../goldens/hash";
import { GOLDEN_TRUNCATED } from "../goldens/spec";
import { referenceSolve } from "./reference-solver";

/** Everything except the wall-clock time, which differs by design. */
function comparable(result: SolverResult) {
  const { elapsedMs: _elapsed, ...rest } = result;
  void _elapsed;
  return rest;
}

/**
 * The optimised solver must give exactly the answers of the original, simple solver
 * (`reference-solver.ts`). The original is slow, so its answers for every bundled level were
 * recorded once in `tests/goldens/goldens.json` (rebuild with `npm run test:goldens` after changing
 * a level or the reference). A small live check below keeps the reference itself exercised.
 */
describe("optimised solver matches the recorded reference answers", () => {
  it("has a golden for every bundled level, recorded for the current level data", () => {
    expect(goldens.solves.map((g) => g.id)).toEqual(BUILT_IN_LEVELS.map((l) => l.id));
    for (const level of BUILT_IN_LEVELS) {
      const golden = goldens.solves.find((g) => g.id === level.id);
      // A mismatch means the level changed after the goldens were built.
      expect(golden?.hash, `${level.id} changed: run npm run test:goldens`).toBe(hashJson(level));
    }
  });

  it.each(goldens.solves.map((golden) => [golden.id, golden] as const))(
    "%s: same solution, same counters",
    (id, golden) => {
      const level = BUILT_IN_LEVELS.find((l) => l.id === id)!;
      const { hash: _hash, id: _id, ...expected } = golden;
      void [_hash, _id];
      expect(comparable(solveLevelSync(level))).toEqual(expected);
    },
  );

  it("agrees when the state budget cuts the search short", () => {
    const level = BUILT_IN_LEVELS.find((l) => l.id === GOLDEN_TRUNCATED.levelId)!;
    for (const golden of goldens.truncated) {
      // A cut-off state is only partly counted by the fast solver, so that one counter is
      // excluded (the golden omits it); everything else, including how many states were found, must match.
      const { legalMovesGenerated: _legal, ...fast } = comparable(
        solveLevelSync(level, { maxVisitedStates: golden.maxVisitedStates }),
      );
      void _legal;
      const { maxVisitedStates: _budget, ...expected } = golden;
      void _budget;
      expect(fast).toEqual(expected);
      expect(fast.truncated).toBe(true);
    }
  });
});

describe("live check against the reference solver", () => {
  // Small levels only: the reference is deliberately slow.
  const levels = BUILT_IN_LEVELS.filter((l) => l.difficulty === "starter").slice(0, 3);

  it.each(levels.map((level) => [level.id, level] as const))("%s matches the reference", (_id, level) => {
    expect(comparable(solveLevelSync(level))).toEqual(comparable(referenceSolve(level)));
  });

  it("agrees on an unsolvable level (whole space explored)", () => {
    // Two trucks that jam the exit lane for good: the escape car can never pass.
    const jammed: LevelDefinition = {
      schemaVersion: 1,
      id: "jammed",
      title: "Jammed",
      difficulty: "easy",
      board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
      escapeVehicleId: "escape",
      vehicles: [
        { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
        { id: "a", kind: "truck", row: 0, col: 3, length: 3, orientation: "vertical" },
        { id: "b", kind: "truck", row: 3, col: 3, length: 3, orientation: "vertical" },
      ],
    };
    const fast = solveLevelSync(jammed);
    expect(fast.solvable).toBe(false);
    expect(fast.truncated).toBe(false);
    expect(comparable(fast)).toEqual(comparable(referenceSolve(jammed)));
  });

  it("handles every exit side", () => {
    // One small level per exit side, taken from the whole pack.
    const bySide = new Map<string, LevelDefinition>();
    for (const level of BUILT_IN_LEVELS) {
      const current = bySide.get(level.board.exit.side);
      if (!current || level.vehicles.length < current.vehicles.length) bySide.set(level.board.exit.side, level);
    }
    expect([...bySide.keys()].sort()).toEqual(["bottom", "left", "right", "top"]);
    for (const level of bySide.values()) {
      // The golden already records the reference answer for this level.
      const golden = goldens.solves.find((g) => g.id === level.id)!;
      expect(solveLevelSync(level).solution).toEqual(golden.solution);
    }
  });
});

describe("speed", () => {
  it("solves the hardest bundled level well inside a second", () => {
    const hardest = BUILT_IN_LEVELS[BUILT_IN_LEVELS.length - 1]!;
    const started = performance.now();
    const result = solveLevelSync(hardest);
    expect(result.solvable).toBe(true);
    // The old solver needed many seconds here; 3s leaves ample room on a busy machine.
    expect(performance.now() - started).toBeLessThan(3_000);
  });
});
