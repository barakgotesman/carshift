import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER } from "../../src/data/level-packs";
import type { Difficulty, ExitSide, LevelDefinition } from "../../src/game/engine";
import { LayoutIndex, canonicalLayoutKey } from "../../src/game/generator";
import { analyzeDifficulty, solveLevelSync, verifyLevelSync } from "../../src/game/solver";

/**
 * Turns the candidates found by `build.levels.ts` into new bundled levels. Not part of the normal
 * test run: `npx vitest run -c vitest.levels.config.ts tests/levels/assemble.levels.ts`.
 *
 * It de-duplicates against the existing pack and itself, re-verifies every candidate with the real
 * solver (exact minimum moves, and a search small enough for in-game hints), spreads levels over
 * all four exit sides, and rewrites every band file with the old levels first and the new ones
 * appended, easiest first. Existing level ids never change.
 *
 * Special levels (rocks and broken cars): inside each band's new wave, the levels at `SPECIAL_SLOTS`
 * (the 10th and 20th) are built from the `blk-*.json` candidates (made by `build.levels.ts` with the
 * `ROCKS_*` / `WRECKS_*` settings); every other slot comes from the plain `new-*` / `low-*` files. Nothing
 * marks them in the app: they are ordinary levels in the normal order. Each special level keeps the
 * order rule (not easier than the level before it, not harder than the one after) and its move count
 * stays inside the band's range; the classifier may place it one band away (blocks shrink the
 * search space, and it was fitted to plain boards), see `SPECIAL_CLASSIFIER_TOLERANCE`.
 *
 * Before a re-run, restore the band files: `git checkout src/data/built-in-levels`.
 * Tune the targets below, then run it again.
 */

const N = 6;
/** In-game hints and the "best possible" figure search with a 200k-state budget; stay well inside it. */
const MAX_VISITED = 150_000;

/** New levels per band and the optimal-move range each draws from (the band's own range). */
const NEW_PER_BAND = 20;
/** Positions (1-based, within a band's new wave) that get rocks and broken cars. */
const SPECIAL_SLOTS = [10, 20];
/**
 * How many bands away from its own band the app's classifier may rate a special level. Plain levels
 * must match exactly. Blocks shrink the search space, and the cut-offs were fitted to plain boards, so a
 * special level whose move count is inside its band can read one band easier.
 */
const SPECIAL_CLASSIFIER_TOLERANCE = 1;
const BANDS: { band: Difficulty; exportName: string; min: number; max: number }[] = [
  { band: "starter", exportName: "STARTER_LEVELS", min: 4, max: 6 },
  { band: "easy", exportName: "EASY_LEVELS", min: 7, max: 10 },
  { band: "medium", exportName: "MEDIUM_LEVELS", min: 11, max: 15 },
  { band: "hard", exportName: "HARD_LEVELS", min: 16, max: 22 },
  { band: "expert", exportName: "EXPERT_LEVELS", min: 23, max: 33 },
  { band: "challenge", exportName: "CHALLENGE_LEVELS", min: 34, max: 99 },
];
/** Verified candidates examined per move count (keeps shallow bands, which have thousands, quick). */
const VERIFY_PER_MOVES = 150;

/** One vehicle in the canonical frame (see build.levels.ts). */
interface V {
  h: boolean;
  len: 2 | 3;
  line: number;
  pos: number;
}
/** One fixed block in the canonical frame: a rock, or a broken car lying along a row (`h`) or a column. */
interface B {
  kind: "rock" | "wreck";
  row: number;
  col: number;
  h: boolean;
}
interface Candidate {
  moves: number;
  vehicles: V[];
  /** Rocks and broken cars; absent or empty for a plain board. */
  blocks?: B[];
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
 * @param bs - Canonical fixed blocks (rocks and broken cars), mapped like the vehicles.
 * @param side - Exit side.
 * @param mirror - Mirror the layout.
 * @param id - Level id.
 * @param title - Level title.
 * @param difficulty - Band.
 * @returns The level.
 */
function toLevel(
  vs: readonly V[],
  bs: readonly B[],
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
  // Blocks are mapped cell by cell, exactly like vehicles; a broken car's orientation follows its two end cells.
  const obstacles = bs.map((b) => {
    const canonical = b.kind === "rock" ? [[b.row, b.col]] : b.h ? [[b.row, b.col], [b.row, b.col + 1]] : [[b.row, b.col], [b.row + 1, b.col]];
    const cells = canonical.map(([r, c]) => mapCell(side, mirror, r!, c!));
    const rows = cells.map((cell) => cell[0]);
    const cols = cells.map((cell) => cell[1]);
    if (b.kind === "rock") return { kind: "rock" as const, row: rows[0]!, col: cols[0]! };
    const horizontal = new Set(rows).size === 1;
    return {
      kind: "wreck" as const,
      row: Math.min(...rows),
      col: Math.min(...cols),
      length: 2 as const,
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
    // Left out for a plain level, so those are exactly what they were before blocks existed.
    ...(obstacles.length > 0 ? { obstacles } : {}),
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
    // Rocks and broken cars are one line each too.
    .replace(/\{\s+"kind": "rock",\s+"row": (\d+),\s+"col": (\d+)\s+\}/g, '{ kind: "rock", row: $1, col: $2 }')
    .replace(
      /\{\s+"kind": "wreck",\s+"row": (\d+),\s+"col": (\d+),\s+"length": (\d),\s+"orientation": ("[^"]+")\s+\}/g,
      '{ kind: "wreck", row: $1, col: $2, length: $3, orientation: $4 }',
    )
    .replace(/"(\w+)":/g, "$1:")
    // The board is one line too, as in the hand-formatted files.
    .replace(/board: \{\s+rows: (\d+),\s+cols: (\d+),\s+exit: \{\s+side: ("[^"]+"),\s+index: (\d+)\s+\}\s+\}/g, "board: { rows: $1, cols: $2, exit: { side: $3, index: $4 } }");
  return `import type { LevelDefinition } from "../../game/engine";\n\n/** Bundled ${band} levels. Every layout is verified solvable by the test-suite. */\nexport const ${exportName}: readonly LevelDefinition[] = ${body};\n`;
}

/** Zero-padded id, matching the existing files (`starter-01`). */
const idOf = (band: string, n: number): string => `${band}-${String(n).padStart(2, "0")}`;

it("assembles new levels from the search results", () => {
  const rand = rng(20261210);
  const raw: Candidate[] = readdirSync("tmp-levels")
    .filter((f) => /^(new|low)-\d+\.json$/.test(f))
    .flatMap((f) => JSON.parse(readFileSync(`tmp-levels/${f}`, "utf8")) as Candidate[]);
  // Candidates with rocks and broken cars, for the special slots.
  const rawBlocks: Candidate[] = readdirSync("tmp-levels")
    .filter((f) => /^blk-\d+\.json$/.test(f))
    .flatMap((f) => JSON.parse(readFileSync(`tmp-levels/${f}`, "utf8")) as Candidate[])
    .filter((c) => (c.blocks?.length ?? 0) > 0);

  // Distinct layouts only, and none that already ships.
  const index = new LayoutIndex(2);
  for (const level of BUILT_IN_LEVELS) index.add(level);
  const used = new Set(BUILT_IN_LEVELS.map((l) => l.title));
  const title = (): string => {
    for (let tries = 0; ; tries++) {
      const t = `${ADJ[Math.floor(rand() * ADJ.length)]} ${NOUN[Math.floor(rand() * NOUN.length)]}`;
      if (!used.has(t) || tries > 5000) {
        used.add(t);
        return t;
      }
    }
  };

  /**
   * Groups distinct candidates by move count, then verifies a sample of each group with the real
   * solver (exact move count, and a search small enough for in-game hints).
   */
  const groupAndVerify = (candidates: readonly Candidate[]): { rawByMoves: Map<number, Candidate[]>; byMoves: Map<number, Candidate[]> } => {
    const rawByMoves = new Map<number, Candidate[]>();
    const seenKeys = new Set<string>();
    for (const c of candidates) {
      const probe = toLevel(c.vehicles, c.blocks ?? [], "right", false, "probe", "probe", "challenge");
      const key = canonicalLayoutKey(probe);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      (rawByMoves.get(c.moves) ?? rawByMoves.set(c.moves, []).get(c.moves)!).push(c);
    }
    const byMoves = new Map<number, Candidate[]>();
    for (const [moves, list] of rawByMoves) {
      const sample = [...list].sort(() => rand() - 0.5).slice(0, VERIFY_PER_MOVES * 3);
      for (const c of sample) {
        if ((byMoves.get(moves)?.length ?? 0) >= VERIFY_PER_MOVES) break;
        const probe = toLevel(c.vehicles, c.blocks ?? [], "right", false, "probe", "probe", "challenge");
        const result = verifyLevelSync(probe, { maxVisitedStates: 400_000, timeLimitMs: 20_000 });
        if (result.status !== "verified" || result.solver?.minimumMoves !== c.moves) continue;
        if ((result.solver?.visitedStates ?? 0) > MAX_VISITED) continue;
        (byMoves.get(moves) ?? byMoves.set(moves, []).get(moves)!).push(c);
      }
    }
    return { rawByMoves, byMoves };
  };
  const { rawByMoves, byMoves } = groupAndVerify(raw);
  const histogram = [...byMoves.entries()].sort((a, b) => a[0] - b[0]).map(([m, list]) => `${m}:${list.length}/${rawByMoves.get(m)!.length}`);
  console.log("verified/raw candidates by optimal moves:", histogram.join(" "));
  const special = groupAndVerify(rawBlocks);
  const specialHistogram = [...special.byMoves.entries()].sort((a, b) => a[0] - b[0]).map(([m, list]) => `${m}:${list.length}/${special.rawByMoves.get(m)!.length}`);
  console.log("special (blocks) verified/raw by optimal moves:", specialHistogram.join(" "));

  const sides: ExitSide[] = ["right", "left", "top", "bottom", "right", "bottom", "left", "top"];

  /**
   * Builds one level from a candidate on the next exit side, re-verifies it with the real solver
   * (the transform must not change the answer), requires the app's own difficulty score to agree
   * with the band, and registers it. Near-duplicates of an existing level are rejected, so a pick can
   * fail and the caller draws another.
   */
  const tryBuild = (band: Difficulty, c: Candidate, number: number, isSpecial = false): LevelDefinition | undefined => {
    const side = sides[number % sides.length]!;
    const mirror = rand() < 0.5;
    const level = toLevel(c.vehicles, c.blocks ?? [], side, mirror, idOf(band, number), "pending", band);
    const solved = solveLevelSync(level);
    if (solved.minimumMoves !== c.moves) throw new Error(`${level.id} changed answer after transform`);
    // The in-app classifier must put the level in the band it ships in (a special level may be one band off).
    const suggested = analyzeDifficulty(level, solved)?.suggestedDifficulty;
    const away = suggested === undefined ? 99 : Math.abs(DIFFICULTY_ORDER.indexOf(suggested) - DIFFICULTY_ORDER.indexOf(band));
    if (away > (isSpecial ? SPECIAL_CLASSIFIER_TOLERANCE : 0)) return undefined;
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
        if (level) levels.push(level);
        if (levels.length >= count) break;
      }
    }
    // Easiest first within the new wave; renumber to match the final order.
    const moves = new Map(levels.map((l) => [l, solveLevelSync(l).minimumMoves ?? 0] as const));
    levels.sort((x, y) => moves.get(x)! - moves.get(y)!);
    return levels.map((l, i) => ({ ...l, id: idOf(band, firstNumber + i) }));
  };

  /**
   * Picks a special level whose move count lies in `[lo, hi]` (nearest the middle first), built with
   * the next exit side and re-verified like any other new level.
   */
  const pickSpecial = (band: Difficulty, lo: number, hi: number, number: number): LevelDefinition | undefined => {
    const mid = (lo + hi) / 2;
    const counts = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid));
    for (const m of counts) {
      for (const c of [...(special.byMoves.get(m) ?? [])].sort(() => rand() - 0.5)) {
        const level = tryBuild(band, c, number, true);
        if (level) return level;
      }
    }
    return undefined;
  };

  const lines: string[] = [];
  for (const { band, exportName, min, max } of BANDS) {
    // The last special level closes the wave and must not be easier than the level before it, so the ordinary
    // levels stop at the deepest move count the special candidates can match.
    const specialTop = Math.max(...[...special.byMoves.keys()].filter((m) => m >= min && m <= max), min);
    const top = Math.max(min, Math.min(max, Math.max(...byMoves.keys()), specialTop));
    const moveCounts = Array.from({ length: top - min + 1 }, (_, i) => min + i);
    const old = BUILT_IN_LEVELS.filter((l) => l.difficulty === band);
    const plainCount = NEW_PER_BAND - SPECIAL_SLOTS.length;
    // The ordinary levels first (easiest first), then the specials are fitted into their slots.
    const plain = fillBand(band, moveCounts, plainCount, old.length + 1);
    const movesOf = (l: LevelDefinition): number => solveLevelSync(l).minimumMoves ?? 0;
    const fresh: LevelDefinition[] = [];
    let taken = 0;
    for (let slot = 1; slot <= NEW_PER_BAND; slot++) {
      if (SPECIAL_SLOTS.includes(slot)) {
        // Not easier than the level before it, and not harder than the next ordinary level (or the band top).
        const before = fresh[fresh.length - 1];
        const after = plain[taken];
        const lo = Math.max(min, before ? movesOf(before) : min);
        const hi = Math.min(max, after ? movesOf(after) : max);
        const level = pickSpecial(band, lo, Math.max(lo, hi), old.length + slot);
        if (!level) throw new Error(`${band}: no special candidate for slot ${slot} (moves ${lo}-${hi}); run more blk searches`);
        fresh.push(level);
      } else {
        const level = plain[taken++];
        if (!level) throw new Error(`${band}: ran out of ordinary levels at slot ${slot}`);
        fresh.push(level);
      }
    }
    const numbered = fresh.map((l, i) => ({ ...l, id: idOf(band, old.length + 1 + i) }));
    lines.push(`${band}: ${numbered.length} new, moves ${numbered.map((l) => movesOf(l)).join(",")}, special slots ${SPECIAL_SLOTS.join("/")} -> ${SPECIAL_SLOTS.map((slot) => numbered[slot - 1]?.id).join(", ")}`);
    writeFileSync(`src/data/built-in-levels/${band}.ts`, formatBand(band, exportName, [...old, ...numbered]));
  }
  console.log(lines.join("\n"));
  writeFileSync("tmp-levels/assemble.txt", `${lines.join("\n")}\n`);
}, 3_600_000);
