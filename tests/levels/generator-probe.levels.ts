import { mkdirSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { createGeneratorConfig, generateBatchSync } from "../../src/game/generator";

/**
 * Measures how the in-app generator does on each band: how long two levels take and whether the
 * attempt budget is enough. Writes `tmp-levels/generator-probe.txt`:
 * `npx vitest run -c vitest.levels.config.ts tests/levels/generator-probe.levels.ts`.
 * Set `PROBE_BANDS=challenge` and `PROBE_ATTEMPTS=3000` to probe one band with a bigger budget.
 */
it("probes the generator presets", () => {
  const lines: string[] = [];
  const bands = (process.env.PROBE_BANDS ?? "starter,easy,medium,hard,expert,challenge").split(",");
  const attempts = Number(process.env.PROBE_ATTEMPTS ?? "0");
  for (const band of bands as ("starter" | "easy" | "medium" | "hard" | "expert" | "challenge")[]) {
    const started = performance.now();
    const config = createGeneratorConfig(band, {
      seed: `probe-${band}`,
      ...(attempts ? { maxAttemptsPerLevel: attempts, timeBudgetMs: 120_000 } : {}),
    });
    const result = generateBatchSync(config, 2);
    const moves = result.levels.map((l) => l.solution.length).join(",");
    lines.push(
      `${band}: ${result.status}, ${result.levels.length}/2 levels (moves ${moves}), ${result.attempts} attempts, ${(performance.now() - started).toFixed(0)} ms`,
    );
  }
  mkdirSync("tmp-levels", { recursive: true });
  writeFileSync("tmp-levels/generator-probe.txt", `${lines.join("\n")}\n`);
}, 600_000);
