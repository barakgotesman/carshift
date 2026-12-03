/**
 * Offline level search: hill-climbs 6x6 layouts toward long shortest solutions
 * and writes the verified candidates to a JSON file.
 *
 * Dev tool only (not bundled). It works in a canonical frame where the escape
 * vehicle is horizontal and exits right; `toLevel` later rotates/flips the
 * result so the shipped levels use every exit side. The BFS here uses the same
 * move rule as the game (one move = one vehicle sliding any legal distance) and
 * the win rule (escape leading end flush with the exit edge); the test-suite
 * re-verifies every shipped level through the real engine and solver.
 *
 * Usage: node scripts/search-levels.mjs <seed> <minTarget> <maxTarget> <seconds> <out.json> [seedCandidates.json]
 * The optional last argument restarts the climb from the best layouts of an earlier run.
 */
import { readFileSync, writeFileSync } from "node:fs";

const N = 6;

/** Small deterministic PRNG (mulberry32). */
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

/**
 * Shortest solution length of a layout (vehicles[0] is the escape car, moving
 * right along its row), or -1 when unsolvable / over budget.
 * A vehicle is { h: bool, len, line, pos }: `line` is its fixed row (horizontal)
 * or column (vertical), `pos` its start index along the axis.
 */
function solve(vs, cap = 400000) {
  const n = vs.length;
  const start = vs.map((v) => v.pos);
  const key = (p) => String.fromCharCode(...p);
  const seen = new Set([key(start)]);
  let frontier = [start];
  let depth = 0;
  const grid = new Int8Array(N * N);
  const goal = N - vs[0].len;
  if (start[0] === goal) return { moves: 0, visited: 1 };
  while (frontier.length) {
    depth++;
    const next = [];
    for (const p of frontier) {
      grid.fill(-1);
      for (let i = 0; i < n; i++) {
        const v = vs[i];
        for (let k = 0; k < v.len; k++) {
          grid[v.h ? v.line * N + p[i] + k : (p[i] + k) * N + v.line] = i;
        }
      }
      for (let i = 0; i < n; i++) {
        const v = vs[i];
        const at = (q) => (v.h ? grid[v.line * N + q] : grid[q * N + v.line]);
        for (let q = p[i] - 1; q >= 0 && at(q) < 0; q--) push(p, i, q);
        for (let q = p[i] + v.len; q < N && at(q) < 0; q++) push(p, i, q - v.len + 1);
      }
    }
    function push(p, i, newPos) {
      const np = p.slice();
      np[i] = newPos;
      const k = key(np);
      if (seen.has(k)) return;
      seen.add(k);
      if (i === 0 && newPos === goal) {
        next.length = 0;
        next.found = true;
      }
      if (!next.found) next.push(np);
    }
    if (next.found) return { moves: depth, visited: seen.size };
    if (seen.size > cap) return { moves: -1, visited: seen.size };
    frontier = next;
  }
  return { moves: -1, visited: seen.size };
}

/** Cells covered by a vehicle, as indices. */
function cellsOf(v) {
  const out = [];
  for (let k = 0; k < v.len; k++) out.push(v.h ? v.line * N + v.pos + k : (v.pos + k) * N + v.line);
  return out;
}

/** True if the layout has no overlaps. */
function valid(vs) {
  const used = new Set();
  for (const v of vs) {
    for (const c of cellsOf(v)) {
      if (used.has(c)) return false;
      used.add(c);
    }
  }
  return true;
}

const [, , seedArg, minArg, maxArg, secArg, outArg, seedFile] = process.argv;
const rand = rng(Number(seedArg));
const minTarget = Number(minArg);
const maxTarget = Number(maxArg);
const deadline = Date.now() + Number(secArg) * 1000;
const results = [];

/** Random vehicle that is not the escape car. */
function randomVehicle() {
  const h = rand() < 0.5;
  const len = rand() < 0.28 ? 3 : 2;
  return { h, len, line: Math.floor(rand() * N), pos: Math.floor(rand() * (N - len + 1)) };
}

/** Random starting layout: escape car on a random row plus filler vehicles. */
function randomLayout() {
  const row = 1 + Math.floor(rand() * 4);
  const elen = rand() < 0.12 ? 3 : 2;
  const vs = [{ h: true, len: elen, line: row, pos: Math.floor(rand() * (N - elen)) }];
  const want = 6 + Math.floor(rand() * 7);
  for (let tries = 0; vs.length < want && tries < 200; tries++) {
    const c = randomVehicle();
    if (valid([...vs, c])) vs.push(c);
  }
  return vs;
}

/** One random edit: relocate, flip, resize, add or remove a vehicle. */
function mutate(vs) {
  const out = vs.map((v) => ({ ...v }));
  const r = rand();
  if (r < 0.45 && out.length > 1) {
    const i = 1 + Math.floor(rand() * (out.length - 1));
    const v = out[i];
    if (rand() < 0.5) v.pos = Math.floor(rand() * (N - v.len + 1));
    else {
      v.line = Math.floor(rand() * N);
      v.pos = Math.floor(rand() * (N - v.len + 1));
    }
  } else if (r < 0.6 && out.length > 1) {
    const i = 1 + Math.floor(rand() * (out.length - 1));
    out[i] = randomVehicle();
  } else if (r < 0.72 && out.length > 1) {
    const i = 1 + Math.floor(rand() * (out.length - 1));
    const v = out[i];
    v.len = v.len === 2 ? 3 : 2;
    v.pos = Math.min(v.pos, N - v.len);
  } else if (r < 0.88 && out.length < 14) {
    out.push(randomVehicle());
  } else if (out.length > 5) {
    out.splice(1 + Math.floor(rand() * (out.length - 1)), 1);
  } else if (rand() < 0.3) {
    // Occasionally shift the escape car to another row/start.
    out[0].line = 1 + Math.floor(rand() * 4);
    out[0].pos = Math.floor(rand() * (N - out[0].len));
  }
  return out;
}

const seeds = seedFile
  ? JSON.parse(readFileSync(seedFile, "utf8")).sort((a, b) => b.moves - a.moves || b.visited - a.visited)
  : [];
const seenLayouts = new Set();
let restarts = 0;
while (Date.now() < deadline) {
  restarts++;
  let cur;
  if (seedFile && rand() < 0.9) {
    // Continue from one of the strongest layouts found by an earlier run.
    const top = seeds.slice(0, 40);
    cur = top[Math.floor(rand() * top.length)].vehicles.map((v) => ({ ...v }));
  } else cur = randomLayout();
  const first = valid(cur) ? solve(cur) : { moves: -1 };
  let curScore = first.moves;
  let stall = 0;
  for (let step = 0; step < 6000 && Date.now() < deadline && stall < 1500; step++) {
    const cand = mutate(cur);
    if (!valid(cand)) continue;
    const res = solve(cand);
    if (res.moves < 0) continue;
    // Bias toward harder boards, but never overshoot the band ceiling.
    if (res.moves > maxTarget) continue;
    const worseByOne = res.moves === curScore - 1 && rand() < 0.05;
    if (res.moves >= curScore || worseByOne) {
      stall = res.moves > curScore ? 0 : stall + 1;
      cur = cand;
      curScore = res.moves;
      if (curScore >= minTarget) {
        const sig = JSON.stringify(cur.map((v) => [v.h, v.len, v.line, v.pos]));
        if (!seenLayouts.has(sig)) {
          seenLayouts.add(sig);
          results.push({ vehicles: cur, moves: res.moves, visited: res.visited });
        }
      }
    } else stall++;
  }
}

writeFileSync(outArg, JSON.stringify(results));
console.log(`seed ${seedArg}: ${restarts} restarts, ${results.length} candidates`);
