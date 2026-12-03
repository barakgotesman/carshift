import { mkdirSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { DEFAULT_DIFFICULTY_CONFIG, analyzeDifficulty, solveLevelSync } from "../../src/game/solver";

/**
 * Compares the solver's difficulty score with the bands the bundled levels were authored in, to
 * calibrate the thresholds in `DEFAULT_DIFFICULTY_CONFIG`. Writes `tmp-levels/calibrate.txt`:
 * `npx vitest run -c vitest.levels.config.ts tests/levels/calibrate.levels.ts`.
 */
it("calibrates the difficulty score against the bundled bands", () => {
  const bands = ["starter", "easy", "medium", "hard", "expert", "challenge"] as const;
  const rows = BUILT_IN_LEVELS.map((level) => {
    const solver = solveLevelSync(level);
    const analysis = analyzeDifficulty(level, solver)!;
    return { band: level.difficulty, moves: solver.minimumMoves!, score: analysis.score, suggested: analysis.suggestedDifficulty, m: analysis.metrics };
  });
  const lines: string[] = ["band: n, score min / p10 / median / p90 / max, moves min-max, current suggestions"];
  for (const band of bands) {
    const mine = rows.filter((r) => r.band === band);
    const scores = mine.map((r) => r.score).sort((a, b) => a - b);
    const at = (q: number) => scores[Math.min(scores.length - 1, Math.floor(q * scores.length))]!.toFixed(1);
    const moves = mine.map((r) => r.moves);
    const suggestions: Record<string, number> = {};
    for (const r of mine) suggestions[r.suggested] = (suggestions[r.suggested] ?? 0) + 1;
    lines.push(
      `${band}: ${mine.length}, ${scores[0]!.toFixed(1)} / ${at(0.1)} / ${at(0.5)} / ${at(0.9)} / ${scores[scores.length - 1]!.toFixed(1)}, moves ${Math.min(...moves)}-${Math.max(...moves)}, ${JSON.stringify(suggestions)}`,
    );
  }
  lines.push(`current thresholds: ${JSON.stringify(DEFAULT_DIFFICULTY_CONFIG.thresholds)} top=${DEFAULT_DIFFICULTY_CONFIG.top}`);
  // Raw rows for fitting, one per level.
  lines.push("band,moves,score,blockers,depth,temp,vehicles,visited,branching,repeat");
  for (const r of rows) {
    lines.push(`${r.band},${r.moves},${r.score.toFixed(2)},${r.m.directBlockers},${r.m.dependencyDepth},${r.m.temporaryMoves},${r.m.vehicleCount},${r.m.visitedStates},${r.m.averageBranchingFactor.toFixed(2)},${r.m.repeatedVehicleMoves ? 1 : 0}`);
  }
  mkdirSync("tmp-levels", { recursive: true });
  writeFileSync("tmp-levels/calibrate.txt", `${lines.join("\n")}\n`);
}, 600_000);
