// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createInitialState, isSolved, validateLevel } from "../../src/game/engine";
import {
  LayoutIndex,
  buildCandidate,
  canonicalLayoutKey,
  createGeneratorConfig,
  createRng,
  generateBatch,
  generateBatchSync,
  generateLevel,
} from "../../src/game/generator";
import { replaySolution, solveLevelSync } from "../../src/game/solver";
import { makeLevel, simpleLevel, vehicle } from "../engine/fixtures";

describe("seeded RNG", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRng("seed");
    const b = createRng("seed");
    expect(Array.from({ length: 8 }, () => a.next())).toEqual(Array.from({ length: 8 }, () => b.next()));
  });

  it("gives different sequences for different seeds", () => {
    expect(createRng("a/1").next()).not.toBe(createRng("a/2").next());
  });

  it("stays inside int() bounds and shuffles without mutating the input", () => {
    const rng = createRng(1);
    for (let i = 0; i < 200; i++) {
      const n = rng.int(2, 5);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
    }
    const input = [1, 2, 3, 4, 5];
    const shuffled = rng.shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...shuffled].sort()).toEqual(input);
  });

  it("throws when picking from an empty list", () => {
    expect(() => createRng(1).pick([])).toThrow(RangeError);
  });
});

describe("layout deduplication", () => {
  it("ignores vehicle ids and colours", () => {
    const a = makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("x", "car", 0, 3, "v")]);
    const b = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      { ...vehicle("renamed", "car", 0, 3, "v"), color: "#ff0000" },
    ]);
    expect(canonicalLayoutKey(a)).toBe(canonicalLayoutKey(b));
  });

  it("treats a mirror image across the exit lane as the same layout", () => {
    // Exit on row 2; the mirror of row r is 5 - r (for a 1-high horizontal car).
    const a = makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("x", "car", 0, 3, "h")]);
    const b = makeLevel(
      [vehicle("escape", "escape", 3, 0, "h"), vehicle("x", "car", 5, 3, "h")],
      { board: { rows: 6, cols: 6, exit: { side: "right", index: 3 } } },
    );
    expect(canonicalLayoutKey(a)).toBe(canonicalLayoutKey(b));
  });

  it("keeps genuinely different layouts apart", () => {
    const a = makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("x", "car", 0, 3, "v")]);
    const b = makeLevel([vehicle("escape", "escape", 2, 0, "h"), vehicle("x", "car", 3, 3, "v")]);
    expect(canonicalLayoutKey(a)).not.toBe(canonicalLayoutKey(b));
  });

  it("rejects exact duplicates and honours the near-duplicate distance", () => {
    const base = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      vehicle("a", "car", 0, 3, "v"),
      vehicle("b", "car", 4, 4, "h"),
    ]);
    const nudged = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      vehicle("a", "car", 0, 3, "v"),
      vehicle("b", "car", 5, 4, "h"),
    ]);
    const strict = new LayoutIndex(0);
    expect(strict.add(base)).toBe(true);
    expect(strict.add(base)).toBe(false);
    expect(strict.add(nudged)).toBe(true);

    const loose = new LayoutIndex(1);
    expect(loose.add(base)).toBe(true);
    expect(loose.add(nudged)).toBe(false);
    expect(loose.size).toBe(1);
  });
});

/** Generation runs a real solver per candidate, so these tests get a generous timeout. */
const SLOW = 90_000;

describe("generator", () => {
  it("produces identical levels for identical seeds", () => {
    const config = createGeneratorConfig("starter", { seed: "repeat" });
    const first = generateBatchSync(config, 3);
    const second = generateBatchSync(config, 3);
    expect(first.levels).toHaveLength(3);
    expect(first.levels.map((l) => l.level)).toEqual(second.levels.map((l) => l.level));
  }, SLOW);

  it("produces different levels for different seeds", () => {
    const a = generateLevel(createGeneratorConfig("easy", { seed: "one" }));
    const b = generateLevel(createGeneratorConfig("easy", { seed: "two" }));
    expect(a?.metadata.layoutKey).not.toBe(b?.metadata.layoutKey);
  });

  it("only returns valid, solvable, replayable levels in the requested band", () => {
    for (const target of ["starter", "easy", "medium"] as const) {
      const result = generateBatchSync(createGeneratorConfig(target, { seed: `valid-${target}` }), 2);
      expect(result.status).toBe("complete");
      for (const generated of result.levels) {
        const { level, solution, analysis } = generated;
        expect(validateLevel(level).valid).toBe(true);
        expect(isSolved(level, createInitialState(level))).toBe(false);
        expect(replaySolution(level, solution).valid).toBe(true);
        expect(analysis.suggestedDifficulty).toBe(target);
        expect(level.difficulty).toBe(target);
        // An independent solve must agree with the reported shortest solution.
        expect(solveLevelSync(level).minimumMoves).toBe(solution.length);
      }
    }
  }, SLOW);

  it("never returns duplicate layouts within a batch", () => {
    const { levels } = generateBatchSync(createGeneratorConfig("easy", { seed: "dupes" }), 6);
    const keys = levels.map((l) => l.metadata.layoutKey);
    expect(new Set(keys).size).toBe(keys.length);
  }, SLOW);

  it("avoids layouts already present in a supplied index", () => {
    const config = createGeneratorConfig("starter", { seed: "known" });
    const first = generateLevel(config);
    expect(first).toBeDefined();
    const index = new LayoutIndex(config.nearDuplicateDistance);
    index.add(first!.level);
    const second = generateLevel(config, { index });
    expect(second?.metadata.layoutKey).not.toBe(first?.metadata.layoutKey);
  });

  it("can reproduce a level from its recorded attempt seed", () => {
    const config = createGeneratorConfig("starter", { seed: "provenance", strategies: ["reverse-solve"] });
    const generated = generateLevel(config);
    expect(generated).toBeDefined();
    const rebuilt = buildCandidate(config, generated!.metadata.attemptSeed);
    expect(rebuilt && canonicalLayoutKey(rebuilt.level)).toBe(generated!.metadata.layoutKey);
  });

  it("stops at the attempt budget instead of looping", () => {
    // An impossible request: expert-only acceptance from 3 vehicles.
    const config = createGeneratorConfig("starter", {
      seed: "budget",
      difficulties: ["expert"],
      maxAttemptsPerLevel: 15,
    });
    const result = generateBatchSync(config, 2);
    expect(result.status).toBe("budget-exhausted");
    expect(result.attempts).toBe(30);
    expect(result.levels).toHaveLength(0);
  });

  it("respects the time budget", () => {
    const config = createGeneratorConfig("expert", { seed: "time", timeBudgetMs: 1, maxAttemptsPerLevel: 10_000 });
    const result = generateBatchSync(config, 50);
    expect(result.status).toBe("budget-exhausted");
    expect(result.elapsedMs).toBeLessThan(5_000);
  });

  it("rejects invalid configs with a clear error", () => {
    expect(() => generateBatchSync(createGeneratorConfig("easy", { rows: 1 }), 1)).toThrow(RangeError);
    expect(() => generateBatchSync(createGeneratorConfig("easy", { minVehicles: 9, maxVehicles: 4 }), 1)).toThrow(RangeError);
    expect(() => generateBatchSync(createGeneratorConfig("easy", { exitIndex: 9 }), 1)).toThrow(RangeError);
  });

  it("supports every exit side", () => {
    for (const exitSide of ["left", "right", "top", "bottom"] as const) {
      const generated = generateLevel(createGeneratorConfig("starter", { seed: `side-${exitSide}`, exitSide }));
      expect(generated?.level.board.exit.side).toBe(exitSide);
      expect(generated && replaySolution(generated.level, generated.solution).valid).toBe(true);
    }
  });

  it("does not mutate a level supplied as a mutation parent", () => {
    const parentSnapshot = JSON.stringify(simpleLevel);
    generateBatchSync(
      createGeneratorConfig("starter", { seed: "parent", strategies: ["mutation"] }),
      1,
      { parents: [simpleLevel] },
    );
    expect(JSON.stringify(simpleLevel)).toBe(parentSnapshot);
  });
});

describe("async batch generation", () => {
  it("reports progress and finishes", async () => {
    const progress: number[] = [];
    const result = await generateBatch(createGeneratorConfig("starter", { seed: "async" }), 2, {
      onProgress: (p) => progress.push(p.generated),
    });
    expect(result.status).toBe("complete");
    expect(result.levels).toHaveLength(2);
    expect(progress.length).toBe(result.attempts);
    expect(progress.at(-1)).toBe(2);
  }, SLOW);

  it("stops promptly when cancelled", async () => {
    const controller = new AbortController();
    const result = await generateBatch(createGeneratorConfig("medium", { seed: "cancel" }), 50, {
      signal: controller.signal,
      onProgress: (p) => {
        if (p.attempts >= 3) controller.abort();
      },
    });
    expect(result.status).toBe("cancelled");
    expect(result.attempts).toBeLessThan(10);
  }, SLOW);
});
