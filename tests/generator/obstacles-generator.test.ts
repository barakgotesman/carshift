// @vitest-environment node
import { describe, expect, it } from "vitest";
import { obstacleCells, validateLevel } from "../../src/game/engine";
import { createGeneratorConfig, createRng, generateBatchSync, obstacleOverrides } from "../../src/game/generator";
import { chooseObstacles } from "../../src/game/generator/strategies/layout";
import { replaySolution, verifyLevelSync } from "../../src/game/solver";

const SLOW = 60_000;

describe("choosing rocks and broken cars", () => {
  it("draws no random numbers when the config asks for no blocks, so old seeds are unchanged", () => {
    const config = createGeneratorConfig("starter", { seed: "x" });
    const used = createRng("stream");
    expect(chooseObstacles(config, used, 2)).toEqual([]);
    // The stream is exactly where a fresh one starts: nothing was consumed.
    expect(used.next()).toBe(createRng("stream").next());
  });

  it("keeps blocks on the board, out of the exit lane and apart from each other", () => {
    for (const exitSide of ["right", "left", "top", "bottom"] as const) {
      const config = createGeneratorConfig("medium", { exitSide, obstacles: { rocks: [2, 3], wrecks: [1, 2] } });
      for (let seed = 0; seed < 40; seed++) {
        const blocks = chooseObstacles(config, createRng(`b${exitSide}${seed}`), 2);
        if (!blocks) continue;
        expect(blocks.length).toBeGreaterThanOrEqual(3);
        const cells = obstacleCells({ obstacles: blocks });
        // No two blocks share a cell.
        expect(new Set(cells.map((c) => `${c.row},${c.col}`)).size).toBe(cells.length);
        for (const { row, col } of cells) {
          expect(row).toBeGreaterThanOrEqual(0);
          expect(row).toBeLessThan(config.rows);
          expect(col).toBeGreaterThanOrEqual(0);
          expect(col).toBeLessThan(config.cols);
          // The lane of the escape vehicle (row 2 for left/right, column 2 for top/bottom) stays clear.
          expect(exitSide === "left" || exitSide === "right" ? row : col).not.toBe(2);
        }
      }
    }
  });

  it("rejects block counts that do not make sense", () => {
    expect(() => generateBatchSync(createGeneratorConfig("starter", { obstacles: { rocks: [3, 1], wrecks: [0, 0] } }), 1)).toThrow(RangeError);
  });
});

describe("generating levels with blocks", () => {
  it("produces valid, solvable, replayable levels that keep their blocks", () => {
    const config = createGeneratorConfig("starter", {
      seed: "blocks",
      obstacles: { rocks: [1, 2], wrecks: [0, 1] },
    });
    const result = generateBatchSync(config, 2);
    expect(result.levels.length).toBeGreaterThan(0);
    for (const { level, solution } of result.levels) {
      expect(level.obstacles?.length).toBeGreaterThan(0);
      expect(validateLevel(level).valid).toBe(true);
      expect(replaySolution(level, solution).valid).toBe(true);
      expect(verifyLevelSync(level).status).toBe("verified");
    }
  }, SLOW);

  it("gives the same levels for the same seed", () => {
    const config = createGeneratorConfig("starter", { seed: "again", obstacles: { rocks: [1, 1], wrecks: [1, 1] } });
    const a = generateBatchSync(config, 2);
    const b = generateBatchSync(config, 2);
    expect(a.levels.map((l) => l.level)).toEqual(b.levels.map((l) => l.level));
  }, SLOW);

  it("never gives a plain config any blocks", () => {
    const result = generateBatchSync(createGeneratorConfig("starter", { seed: "plain" }), 2);
    for (const { level } of result.levels) expect(level).not.toHaveProperty("obstacles");
  }, SLOW);
});

describe("the generator screen's block settings", () => {
  it("changes nothing when there are no rocks and no broken cars", () => {
    const plain = createGeneratorConfig("expert", { seed: "p" });
    expect(obstacleOverrides(plain, 0, 0)).toEqual({});
  });

  it("asks for exactly that many blocks and lowers the vehicle range to what the board can hold", () => {
    const plain = createGeneratorConfig("expert", { seed: "p" });
    const overrides = obstacleOverrides(plain, 3, 2);
    expect(overrides.obstacles).toEqual({ rocks: [3, 3], wrecks: [2, 2] });
    // 36 cells minus 3 rocks and 2 two-cell broken cars leaves room for 14 vehicles of two cells.
    expect(overrides.maxVehicles).toBeLessThanOrEqual(14);
    expect(overrides.minVehicles).toBeLessThanOrEqual(overrides.maxVehicles!);
    // The result is a config the generator accepts.
    expect(() => generateBatchSync(createGeneratorConfig("expert", { seed: "p", maxAttemptsPerLevel: 1, ...overrides }), 1)).not.toThrow();
  });

  it("works for every difficulty the screen offers, with the most blocks it allows", () => {
    for (const band of ["starter", "easy", "medium", "hard", "expert"] as const) {
      const plain = createGeneratorConfig(band, { seed: "p" });
      const config = createGeneratorConfig(band, { seed: "p", maxAttemptsPerLevel: 1, ...obstacleOverrides(plain, 3, 2) });
      expect(() => generateBatchSync(config, 1), band).not.toThrow();
    }
  });
});
