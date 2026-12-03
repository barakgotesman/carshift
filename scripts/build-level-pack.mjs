/**
 * Turns the candidate files written by search-levels.mjs into the bundled
 * level-pack TypeScript files under src/data/built-in-levels/.
 *
 * Per band it keeps a diverse subset (no two levels within a few vehicles of
 * each other), orders it easiest-first by optimal move count, then rotates /
 * mirrors each canonical (exit-right) layout so the pack uses every exit side
 * and exit position. Dev tool only: the test-suite re-verifies every shipped
 * level through the real engine and solver.
 *
 * Usage: node scripts/build-level-pack.mjs <candidateDir>
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const N = 6;
const dir = process.argv[2];

/** Bands: how many levels to keep and the optimal-move window each draws from. */
const BANDS = [
  { id: "starter", label: "STARTER", count: 8, min: 4, max: 6, minVehicles: 5, sides: ["right", "right", "right", "left", "top", "bottom", "right", "left"] },
  { id: "easy", label: "EASY", count: 12, min: 7, max: 10, minVehicles: 7 },
  { id: "medium", label: "MEDIUM", count: 14, min: 11, max: 15, minVehicles: 8 },
  { id: "hard", label: "HARD", count: 14, min: 16, max: 22, minVehicles: 9 },
  { id: "expert", label: "EXPERT", count: 12, min: 23, max: 31, minVehicles: 9 },
  { id: "challenge", label: "CHALLENGE", count: 10, min: 30, max: 99, minVehicles: 9, spread: 2 },
];

const ADJ = ["Quiet", "Rusty", "Narrow", "Crimson", "Hidden", "Tight", "Midnight", "Golden", "Hollow", "Silent", "Broken", "Iron", "Lazy", "Brisk", "Foggy", "Crooked", "Sunken", "Stubborn", "Distant", "Tangled", "Patient", "Cunning", "Winding", "Clever", "Dusty", "Frozen", "Wild", "Narrowing", "Hasty", "Mellow"];
const NOUN = ["Alley", "Depot", "Crossing", "Garage", "Ramp", "Yard", "Detour", "Lot", "Bridge", "Tunnel", "Junction", "Dock", "Terminal", "Lane", "Plaza", "Gate", "Ferry", "Square", "Passage", "Shortcut", "Loop", "Harbor", "Quarter", "Bypass", "Hill"];

/** Deterministic PRNG so the pack is reproducible from the same candidates. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261203);

/** Reads every candidate for a band, tagged with its move count. */
function load(band) {
  const out = [];
  for (const f of readdirSync(dir)) {
    if (!f.startsWith(`c-${band.id}-`)) continue;
    out.push(...JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
  }
  return out.filter((c) => c.moves >= band.min && c.moves <= band.max && c.vehicles.length >= band.minVehicles);
}

/** Vehicles of a layout as comparable strings. */
const sig = (c) => c.vehicles.map((v) => `${v.h ? "h" : "v"}${v.len}${v.line}${v.pos}`);

/** How many vehicles of `a` are absent from `b` (cheap layout distance). */
function distance(a, b) {
  const sb = new Set(sig(b));
  return sig(a).filter((s) => !sb.has(s)).length;
}

/** Picks `count` diverse candidates spread evenly across the move range. */
function pick(band, pool) {
  pool.sort((a, b) => a.moves - b.moves || a.visited - b.visited);
  const chosen = [];
  for (let slot = 0; slot < band.count; slot++) {
    // Aim for evenly spaced move counts from min to max.
    const want = band.min + ((band.max - band.min) * slot) / Math.max(1, band.count - 1);
    const sorted = [...pool].sort((a, b) => Math.abs(a.moves - want) - Math.abs(b.moves - want) || b.visited - a.visited);
    const hit = sorted.find((c) => chosen.every((o) => distance(c, o) >= (band.spread ?? 4) && distance(o, c) >= (band.spread ?? 4)));
    if (hit) chosen.push(hit);
  }
  return chosen.sort((a, b) => a.moves - b.moves || a.visited - b.visited);
}

/** Maps a canonical (exit-right) cell onto the chosen exit side. */
function mapCell(side, mirror, r, c) {
  if (mirror) r = N - 1 - r;
  switch (side) {
    case "right": return [r, c];
    case "left": return [r, N - 1 - c];
    case "bottom": return [c, r];
    case "top": return [N - 1 - c, r];
  }
}

/** Converts a canonical candidate into a LevelDefinition-shaped object. */
function toLevel(band, index, cand, side, mirror, title) {
  const vehicles = [];
  let car = 0;
  cand.vehicles.forEach((v, i) => {
    const cells = [];
    for (let k = 0; k < v.len; k++) cells.push(v.h ? [v.line, v.pos + k] : [v.pos + k, v.line]);
    const mapped = cells.map(([r, c]) => mapCell(side, mirror, r, c));
    const rows = mapped.map((m) => m[0]);
    const cols = mapped.map((m) => m[1]);
    const horizontal = new Set(rows).size === 1 && v.len > 0 && new Set(cols).size > 1;
    const row = Math.min(...rows);
    const col = Math.min(...cols);
    const id = i === 0 ? "escape" : `${v.len === 3 ? "t" : "c"}${++car}`;
    vehicles.push({ id, kind: i === 0 ? "escape" : v.len === 3 ? "truck" : "car", row, col, length: v.len, orientation: horizontal ? "horizontal" : "vertical" });
  });
  const escapeRow = mirror ? N - 1 - cand.vehicles[0].line : cand.vehicles[0].line;
  return {
    schemaVersion: 1,
    id: `${band.id}-${String(index + 1).padStart(2, "0")}`,
    title,
    board: { rows: N, cols: N, exit: { side, index: escapeRow } },
    escapeVehicleId: "escape",
    difficulty: band.id,
    vehicles,
  };
}

const usedTitles = new Set();
/** Unique pseudo-random "Adjective Noun" title. */
function makeTitle() {
  for (;;) {
    const t = `${ADJ[Math.floor(rand() * ADJ.length)]} ${NOUN[Math.floor(rand() * NOUN.length)]}`;
    if (!usedTitles.has(t)) {
      usedTitles.add(t);
      return t;
    }
  }
}

const SIDES = ["right", "right", "left", "top", "bottom"];
for (const band of BANDS) {
  const picked = pick(band, load(band));
  console.log(band.id, "picked", picked.length, "of", band.count, picked.map((p) => p.moves).join(","));
  const levels = picked.map((cand, i) => {
    const side = band.sides ? band.sides[i % band.sides.length] : SIDES[Math.floor(rand() * SIDES.length)];
    return toLevel(band, i, cand, side, rand() < 0.5, makeTitle());
  });
  const body = JSON.stringify(levels, null, 2)
    // Compact the vehicle rows to one line each, matching the existing files.
    .replace(/\{\s+"id": ("[^"]+"),\s+"kind": ("[^"]+"),\s+"row": (\d+),\s+"col": (\d+),\s+"length": (\d),\s+"orientation": ("[^"]+")\s+\}/g, '{ id: $1, kind: $2, row: $3, col: $4, length: $5, orientation: $6 }')
    .replace(/"board": \{\s+"rows": 6,\s+"cols": 6,\s+"exit": \{\s+"side": ("\w+"),\s+"index": (\d)\s+\}\s+\}/g, 'board: { rows: 6, cols: 6, exit: { side: $1, index: $2 } }')
    .replace(/"(\w+)":/g, "$1:");
  const exportName = `${band.label}_LEVELS`;
  writeFileSync(
    `src/data/built-in-levels/${band.id}.ts`,
    `import type { LevelDefinition } from "../../game/engine";\n\n/** Bundled ${band.id} levels. Every layout is verified solvable by the test-suite. */\nexport const ${exportName}: readonly LevelDefinition[] = ${body};\n`,
  );
}
