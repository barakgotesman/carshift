import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import type { Difficulty, ExitSide, LevelDefinition } from "../../src/game/engine";
import { LayoutIndex, canonicalLayoutKey } from "../../src/game/generator";
import { verifyLevelSync } from "../../src/game/solver";

/**
 * Turns the candidates found by `build.levels.ts` into new bundled levels. Not part of the normal
 * test run: `npx vitest run -c vitest.levels.config.ts tests/levels/assemble.levels.ts`.
 *
 * It de-duplicates against the existing pack and itself, re-verifies every candidate with the real
 * solver (exact minimum moves, and a search small enough for in-game hints), spreads levels over
 * all four exit sides, and rewrites `expert.ts` and `challenge.ts` with the old levels first and
 * the new ones appended, hardest last. Existing level ids never change.
 *
 * Tune the targets below, then run it again.
 */

const N = 6;
/** In-game hints and the "best possible" figure search with a 200k-state budget; stay well inside it. */
const MAX_VISITED = 150_000;

/** New levels per band, and the optimal-move range each draws from. */
const EXPERT = { count: 25, min: 31, max: 33 };
/** Challenge takes the hardest candidates: every move count from `min` upward. */
const CHALLENGE = { count: 75, min: 34 };

/** One vehicle in the canonical frame (see build.levels.ts). */
interface V {
  h: boolean;
  len: 2 | 3;
  line: number;
  pos: number;
}
interface Candidate {
  moves: number;
  vehicles: V[];
  component: number;
}

/**
 * Small deterministic random generator (mulberry32), so the same candidates give the same pack.
 *
 * @param seed - Integer seed.
 * @returns A function returning floats in [0, 1).
 */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Maps a canonical cell (exit on the right) onto the chosen exit side, optionally mirrored.
 *
 * @param side - Wanted exit side.
 * @param mirror - Flip across the exit lane's axis first.
 * @param r - Canonical row.
 * @param c - Canonical column.
 * @returns The cell on the final board.
 */
function mapCell(side: ExitSide, mirror: boolean, r: number, c: number): [number, number] {
  if (mirror) r = N - 1 - r;
  switch (side) {
    case "right":
      return [r, c];
    case "left":
      return [r, N - 1 - c];
    case "bottom":
      return [c, r];
    case "top":
      return [N - 1 - c, r];
  }
}

/**
 * Builds a level from a canonical layout on a chosen exit side.
 *
 * @param vs - Canonical vehicles, escape car first.
 * @param side - Exit side.
 * @param mirror - Mirror the layout.
 * @param id - Level id.
 * @param title - Level title.
 * @param difficulty - Band.
 * @returns The level.
 */
function toLevel(
  vs: readonly V[],
  side: ExitSide,
  mirror: boolean,
  id: string,
  title: string,
  difficulty: Difficulty,
): LevelDefinition {
  let car = 0;
  const vehicles = vs.map((v, i) => {
    const cells = Array.from({ length: v.len }, (_, k) =>
      mapCell(side, mirror, v.h ? v.line : v.pos + k, v.h ? v.pos + k : v.line),
    );
    const rows = cells.map((cell) => cell[0]);
    const cols = cells.map((cell) => cell[1]);
    const horizontal = new Set(rows).size === 1 && new Set(cols).size > 1;
    return {
      id: i === 0 ? "escape" : `${v.len === 3 ? "t" : "c"}${++car}`,
      kind: (i === 0 ? "escape" : v.len === 3 ? "truck" : "car") as "escape" | "truck" | "car",
      row: Math.min(...rows),
      col: Math.min(...cols),
      length: v.len,
      orientation: (horizontal ? "horizontal" : "vertical") as "horizontal" | "vertical",
    };
  });
  const escapeLine = mirror ? N - 1 - vs[0]!.line : vs[0]!.line;
  return {
    schemaVersion: 1,
    id,
    title,
    board: { rows: N, cols: N, exit: { side, index: escapeLine } },
    escapeVehicleId: "escape",
    difficulty,
    vehicles,
  };
}

const ADJ = ["Quiet", "Rusty", "Narrow", "Crimson", "Hidden", "Tight", "Midnight", "Golden", "Hollow", "Silent", "Broken", "Iron", "Lazy", "Brisk", "Foggy", "Crooked", "Sunken", "Stubborn", "Distant", "Tangled", "Patient", "Cunning", "Winding", "Clever", "Dusty", "Frozen", "Wild", "Hasty", "Mellow", "Gritty", "Rainy", "Neon", "Velvet", "Copper", "Amber", "Jagged", "Sleepy", "Bright", "Muddy", "Polar"];
const NOUN = ["Alley", "Depot", "Crossing", "Garage", "Ramp", "Yard", "Detour", "Lot", "Bridge", "Tunnel", "Junction", "Dock", "Terminal", "Lane", "Plaza", "Gate", "Ferry", "Square", "Passage", "Shortcut", "Loop", "Harbor", "Quarter", "Bypass", "Hill", "Market", "Station", "Tower", "Maze", "Route"];

/**
 * Formats a band's levels as the TypeScript file the pack imports.
 *
 * @param band - Band id.
 * @param exportName - Exported constant name.
 * @param levels - Levels, in play order.
 * @returns File contents.
 */
function formatBand(band: string, exportName: string, levels: readonly LevelDefinition[]): string {
  const body = JSON.stringify(levels, null, 2)
    // One line per vehicle, matching the other band files.
    .replace(
      /\{\s+"id": ("[^"]+"),\s+"kind": ("[^"]+"),\s+"row": (\d+),\s+"col": (\d+),\s+"length": (\d),\s+"orientation": ("[^"]+")\s+\}/g,
      "{ id: $1, kind: $2, row: $3, col: $4, length: $5, orientation: $6 }",
    )
    .replace(/"(\w+)":/g, "$1:");
  return `import type { LevelDefinition } from "../../game/engine";\n\n/** Bundled ${band} levels. Every layout is verified solvable by the test-suite. */\nexport const ${exportName}: readonly LevelDefinition[] = ${body};\n`;
}

it("assembles new levels from the search results", () => {
  const rand = rng(20261204);
  const raw: Candidate[] = readdirSync("tmp-levels")
    .filter((f) => /^new-\d+\.json$/.test(f))
    .flatMap((f) => JSON.parse(readFileSync(`tmp-levels/${f}`, "utf8")) as Candidate[]);

  // Distinct layouts only, and none that already ships.
  const index = new LayoutIndex(2);
  for (const level of BUILT_IN_LEVELS) index.add(level);
  const used = new Set(BUILT_IN_LEVELS.map((l) => l.title));
  const title = (): string => {
    for (;;) {
      const t = `${ADJ[Math.floor(rand() * ADJ.length)]} ${NOUN[Math.floor(rand() * NOUN.length)]}`;
      if (!used.has(t)) {
        used.add(t);
        return t;
      }
    }
  };

  // Verify every distinct candidate in canonical form (cheap) before choosing.
  const byMoves = new Map<number, Candidate[]>();
  const seenKeys = new Set<string>();
  for (const c of raw) {
    const probe = toLevel(c.vehicles, "right", false, "probe", "probe", "challenge");
    const key = canonicalLayoutKey(probe);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const result = verifyLevelSync(probe, { maxVisitedStates: 400_000, timeLimitMs: 20_000 });
    if (result.status !== "verified" || result.solver?.minimumMoves !== c.moves) continue;
    if ((result.solver?.visitedStates ?? 0) > MAX_VISITED) continue;
    (byMoves.get(c.moves) ?? byMoves.set(c.moves, []).get(c.moves)!).push(c);
  }
  const histogram = [...byMoves.entries()].sort((a, b) => a[0] - b[0]).map(([m, list]) => `${m}:${list.length}`);
  console.log("verified candidates by optimal moves:", histogram.join(" "));

  const sides: ExitSide[] = ["right", "left", "top", "bottom", "right", "bottom", "left", "top"];

  /**
   * Builds one level from a candidate on the next exit side, re-verifies it with the real solver
   * (the transform must not change the answer) and registers it. Near-duplicates of an existing
   * level are rejected, so a pick can fail and the caller draws another.
   */
  const tryBuild = (band: Difficulty, c: Candidate, number: number): LevelDefinition | undefined => {
    const side = sides[number % sides.length]!;
    const mirror = rand() < 0.5;
    const level = toLevel(c.vehicles, side, mirror, `${band}-${number}`, "pending", band);
    if (!index.add(level)) return undefined;
    const verified = verifyLevelSync(level, { maxVisitedStates: 400_000, timeLimitMs: 20_000 });
    if (verified.status !== "verified" || verified.solver?.minimumMoves !== c.moves) {
      throw new Error(`${level.id} failed re-verification after transform: ${verified.status}`);
    }
    return { ...level, title: title() };
  };

  /**
   * Fills a band: draws candidates round-robin across the allowed move counts (so the ladder of
   * difficulty stays even), skipping rejected ones, until `count` levels exist or candidates run out.
   */
  const fillBand = (band: Difficulty, moveCounts: number[], count: number, firstNumber: number): LevelDefinition[] => {
    const pools = new Map(moveCounts.map((m) => [m, [...(byMoves.get(m) ?? [])].sort(() => rand() - 0.5)]));
    const levels: LevelDefinition[] = [];
    // Round after round, take the next candidate of each move count that still has some.
    for (let progress = true; progress && levels.length < count; ) {
      progress = false;
      for (const m of moveCounts) {
        const c = pools.get(m)?.pop();
        if (!c) continue;
        progress = true;
        const level = tryBuild(band, c, firstNumber + levels.length);
        if (level) levels.push({ ...level, id: `${band}-${firstNumber + levels.length}` });
        if (levels.length >= count) break;
      }
    }
    // Easiest first, so each band keeps getting harder; renumber to match the final order.
    const moves = new Map(levels.map((l) => [l, verifyLevelSync(l).solver?.minimumMoves ?? 0] as const));
    levels.sort((x, y) => moves.get(x)! - moves.get(y)!);
    return levels.map((l, i) => ({ ...l, id: `${band}-${firstNumber + i}` }));
  };

  const maxMoves = Math.max(...byMoves.keys());
  const expertMoves = Array.from({ length: EXPERT.max - EXPERT.min + 1 }, (_, i) => EXPERT.min + i);
  // Challenge takes every move count from its minimum up to the hardest found.
  const challengeMoves = Array.from({ length: maxMoves - CHALLENGE.min + 1 }, (_, i) => CHALLENGE.min + i);

  const oldExpert = BUILT_IN_LEVELS.filter((l) => l.difficulty === "expert");
  const oldChallenge = BUILT_IN_LEVELS.filter((l) => l.difficulty === "challenge");
  const newExpert = fillBand("expert", expertMoves, EXPERT.count, oldExpert.length + 1);
  const newChallenge = fillBand("challenge", challengeMoves, CHALLENGE.count, oldChallenge.length + 1);

  const summary = (levels: LevelDefinition[]): string => {
    const moves = levels.map((l) => verifyLevelSync(l).solver?.minimumMoves ?? 0);
    return `${levels.length} levels, moves ${moves.join(",")}`;
  };
  console.log("new expert:", summary(newExpert));
  console.log("new challenge:", summary(newChallenge));

  writeFileSync("src/data/built-in-levels/expert.ts", formatBand("expert", "EXPERT_LEVELS", [...oldExpert, ...newExpert]));
  writeFileSync("src/data/built-in-levels/challenge.ts", formatBand("challenge", "CHALLENGE_LEVELS", [...oldChallenge, ...newChallenge]));
}, 3_600_000);
