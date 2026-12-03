import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { solveLevelSync } from "../../src/game/solver";

/**
 * Prints the optimal moves and search size of every bundled level, by band, to `tmp-levels/report.txt`
 * (`npx vitest run -c vitest.levels.config.ts tests/levels/report.levels.ts`). Use it to check that
 * each band is ordered easiest first and to see where the hardest levels stand.
 */
it("reports the bundled pack", () => {
  const lines: string[] = [`total levels: ${BUILT_IN_LEVELS.length}`];
  for (const band of ["starter", "easy", "medium", "hard", "expert", "challenge"]) {
    const levels = BUILT_IN_LEVELS.filter((l) => l.difficulty === band);
    const rows = levels.map((l) => {
      const r = solveLevelSync(l);
      return { id: l.id, moves: r.minimumMoves ?? -1, visited: r.visitedStates };
    });
    const ordered = rows.every((row, i) => i === 0 || row.moves >= rows[i - 1]!.moves);
    lines.push(`${band}: ${rows.length} levels, ordered easiest-first: ${ordered}, max visited ${Math.max(...rows.map((r) => r.visited))}`);
    lines.push(`  moves: ${rows.map((r) => r.moves).join(",")}`);
  }
  writeFileSync("tmp-levels/report.txt", `${lines.join("\n")}\n`);
}, 600_000);
