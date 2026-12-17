import { mkdirSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import type { LevelDefinition } from "../../src/game/engine";
import { exploreStateSpace } from "../../src/game/solver";

/**
 * Offline search for hard levels. Not part of the normal test run: start it with
 * `SEED=1 SECONDS=300 npx vitest run -c vitest.levels.config.ts tests/levels/build.levels.ts`
 * (several processes with different seeds can run in parallel) and then assemble the results with
 * `tests/levels/assemble.levels.ts`.
 *
 * How it finds hard boards: for a layout it maps EVERY reachable board with the fast state-space
 * explorer and labels each with its exact distance to a solved board (a multi-source breadth-first
 * search over reversible moves). The deepest boards of the component are the hardest puzzles it
 * contains, and their distance is their exact minimum number of moves. A hill climb then edits the
 * layout (move, resize, add, remove vehicles) to find components with deeper boards.
 *
 * Everything is in a canonical frame (6x6, escape car horizontal, exit on the right); the assembler
 * rotates and mirrors levels onto other exit sides and verifies each one with the real solver.
 *
 * Rocks and broken cars: set `ROCKS_MIN`/`ROCKS_MAX` and `WRECKS_MIN`/`WRECKS_MAX` (both default to 0,
 * which searches plain boards exactly as before). Blocks never move, so every move is still
 * reversible and the exact distances stay valid; the explorer already treats them as walls. They are
 * kept out of the escape car's row, and the search can nudge them as part of the hill climb.
 */

const N = 6;
/** Components bigger than this are skipped: their levels would exceed the in-game hint budget. */
const CAP = 250_000;
/** Boards at least this deep are recorded as candidates. */
const RECORD_MIN = Number(process.env.RECORD_MIN ?? "31");
/** Boards deeper than this are not recorded (lets shallow bands collect only their own depths). */
const RECORD_MAX = Number(process.env.RECORD_MAX ?? "99");
/** `RANDOM=1` skips the deep hill climb: random layouts plus a short random walk, for shallow bands. */
const RANDOM_MODE = process.env.RANDOM === "1";
/** Filler vehicle count range for random starting layouts. */
const VEH_MIN = Number(process.env.VEH_MIN ?? "8");
const VEH_MAX = Number(process.env.VEH_MAX ?? "13");
/** File prefix for the output, so shallow and deep runs do not overwrite each other. */
const OUT = process.env.OUT ?? "new";
/** How many rocks and broken cars each starting layout gets (0 to 0 = a plain board). */
const ROCKS_MIN = Number(process.env.ROCKS_MIN ?? "0");
const ROCKS_MAX = Number(process.env.ROCKS_MAX ?? "0");
const WRECKS_MIN = Number(process.env.WRECKS_MIN ?? "0");
const WRECKS_MAX = Number(process.env.WRECKS_MAX ?? "0");

/** One vehicle in the canonical frame: `line` is its fixed row (horizontal) or column. */
interface V {
  h: boolean;
  len: 2 | 3;
  line: number;
  pos: number;
}

/** One fixed block in the canonical frame: a rock (one cell) or a broken car (two cells, `h` = lying along a row). */
interface B {
  kind: "rock" | "wreck";
  row: number;
  col: number;
  h: boolean;
}

/** A recorded candidate board. */
interface Candidate {
  moves: number;
  vehicles: V[];
  /** Rocks and broken cars (empty for a plain board). */
  blocks: B[];
  /** Boards in the component (a size hint). */
  component: number;
}

/**
 * Small deterministic random generator (mulberry32).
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
 * Cells covered by a vehicle, as board indices.
 *
 * @param v - Vehicle.
 * @returns Cell indices.
 */
function cellsOf(v: V): number[] {
  return Array.from({ length: v.len }, (_, k) => (v.h ? v.line * N + v.pos + k : (v.pos + k) * N + v.line));
}

/**
 * Cells covered by a fixed block, as board indices (cells off the board are returned as -1).
 *
 * @param b - Block.
 * @returns Cell indices.
 */
function blockCellsOf(b: B): number[] {
  const cells = b.kind === "rock" ? [[b.row, b.col]] : b.h ? [[b.row, b.col], [b.row, b.col + 1]] : [[b.row, b.col], [b.row + 1, b.col]];
  return cells.map(([r, c]) => (r! < 0 || r! >= N || c! < 0 || c! >= N ? -1 : r! * N + c!));
}

/**
 * Checks that no two vehicles or blocks overlap, and that no block stands in the escape car's row.
 *
 * @param vs - Vehicles, escape car first.
 * @param bs - Fixed blocks.
 * @returns True when the layout is legal.
 */
function valid(vs: readonly V[], bs: readonly B[] = []): boolean {
  const used = new Set<number>();
  for (const v of vs) {
    for (const c of cellsOf(v)) {
      if (used.has(c)) return false;
      used.add(c);
    }
  }
  const lane = vs[0]?.line ?? -1;
  for (const b of bs) {
    for (const c of blockCellsOf(b)) {
      // Off the board, on a vehicle or another block, or in the escape car's row (it could never leave).
      if (c < 0 || used.has(c) || Math.floor(c / N) === lane) return false;
      used.add(c);
    }
  }
  return true;
}

/**
 * Converts a canonical layout to a level the engine understands (exit on the right of the
 * escape car's row; vehicle 0 is the escape car).
 *
 * @param vs - Vehicles, escape car first.
 * @returns A level definition.
 */
function toLevel(vs: readonly V[], bs: readonly B[] = []): LevelDefinition {
  let car = 0;
  return {
    schemaVersion: 1,
    id: "search",
    title: "search",
    difficulty: "challenge",
    board: { rows: N, cols: N, exit: { side: "right", index: vs[0]!.line } },
    escapeVehicleId: "escape",
    vehicles: vs.map((v, i) => ({
      id: i === 0 ? "escape" : `v${++car}`,
      kind: i === 0 ? "escape" : v.len === 3 ? "truck" : "car",
      row: v.h ? v.line : v.pos,
      col: v.h ? v.pos : v.line,
      length: v.len,
      orientation: v.h ? "horizontal" : "vertical",
    })),
    // Left out for a plain board, so those levels stay exactly as before.
    ...(bs.length > 0
      ? {
          obstacles: bs.map((b) =>
            b.kind === "rock"
              ? { kind: "rock" as const, row: b.row, col: b.col }
              : { kind: "wreck" as const, row: b.row, col: b.col, length: 2 as const, orientation: b.h ? ("horizontal" as const) : ("vertical" as const) },
          ),
        }
      : {}),
  };
}

/** What exploring a layout's whole component tells us. */
interface Evaluation {
  depth: number;
  /** Boards at the deepest level, as canonical layouts. */
  deepest: V[][];
  /** Boards one step shallower than the deepest. */
  nearDeepest: V[][];
  component: number;
}

/**
 * Maps the whole component of a layout and finds its deepest boards.
 *
 * @param vs - Layout to explore.
 * @param bs - Fixed blocks on the board.
 * @returns The evaluation, or `undefined` when the component is too big or has no solved board.
 */
function evaluate(vs: readonly V[], bs: readonly B[] = []): Evaluation | undefined {
  const level = toLevel(vs, bs);
  const space = exploreStateSpace(level, CAP);
  if (!space || space.count >= CAP || space.solved.length === 0) return undefined;

  // Multi-source BFS from every solved board; moves are reversible, so this is exact.
  const dist = new Int32Array(space.count).fill(-1);
  const queue: number[] = [];
  for (const s of space.solved) {
    dist[s] = 0;
    queue.push(s);
  }
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]!;
    for (let at = space.neighbourStart[cur]!; at < space.neighbourStart[cur + 1]!; at++) {
      const next = space.neighbours[at]!;
      if (dist[next] === -1) {
        dist[next] = dist[cur]! + 1;
        queue.push(next);
      }
    }
  }
  const depth = dist[queue[queue.length - 1]!]!;

  /** Converts board `index` back to a canonical layout. */
  const layoutOf = (index: number): V[] => {
    const positions = space.positionsOf(index);
    return vs.map((v, i) => {
      const id = level.vehicles[i]!.id;
      const p = positions[id]!;
      return { ...v, pos: v.h ? p.col : p.row };
    });
  };
  const deepest: V[][] = [];
  const nearDeepest: V[][] = [];
  for (let i = 0; i < dist.length; i++) {
    if (dist[i] === depth && deepest.length < 8) deepest.push(layoutOf(i));
    else if (dist[i] === depth - 1 && nearDeepest.length < 6) nearDeepest.push(layoutOf(i));
  }
  return { depth, deepest, nearDeepest, component: space.count };
}

it("searches for hard layouts", () => {
  const seed = Number(process.env.SEED ?? "1");
  const seconds = Number(process.env.SECONDS ?? "120");
  const rand = rng(seed * 7919 + 13);
  const deadline = Date.now() + seconds * 1000;
  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  let evaluated = 0;
  let best = 0;

  /** Random vehicle that is not the escape car. */
  const randomVehicle = (): V => {
    const h = rand() < 0.5;
    const len: 2 | 3 = rand() < 0.28 ? 3 : 2;
    return { h, len, line: Math.floor(rand() * N), pos: Math.floor(rand() * (N - len + 1)) };
  };
  /** Random block (not yet checked against the board). */
  const randomBlock = (kind: B["kind"]): B => {
    const h = rand() < 0.5;
    return kind === "rock"
      ? { kind, h: true, row: Math.floor(rand() * N), col: Math.floor(rand() * N) }
      : { kind, h, row: Math.floor(rand() * (h ? N : N - 1)), col: Math.floor(rand() * (h ? N - 1 : N)) };
  };
  /** Random starting layout: escape car, then rocks and broken cars, then filler vehicles. */
  const randomLayout = (): { vs: V[]; bs: B[] } => {
    const elen: 2 | 3 = rand() < 0.1 ? 3 : 2;
    const vs: V[] = [{ h: true, len: elen, line: 1 + Math.floor(rand() * 4), pos: Math.floor(rand() * (N - elen)) }];
    const bs: B[] = [];
    const rocks = ROCKS_MIN + Math.floor(rand() * (ROCKS_MAX - ROCKS_MIN + 1));
    const wrecks = WRECKS_MIN + Math.floor(rand() * (WRECKS_MAX - WRECKS_MIN + 1));
    // Blocks go down first (wrecks, the bigger ones, before rocks), so the vehicles are packed around them.
    for (const kind of [...Array<B["kind"]>(wrecks).fill("wreck"), ...Array<B["kind"]>(rocks).fill("rock")]) {
      for (let tries = 0; tries < 80; tries++) {
        const b = randomBlock(kind);
        if (valid(vs, [...bs, b])) {
          bs.push(b);
          break;
        }
      }
    }
    const want = VEH_MIN + Math.floor(rand() * (VEH_MAX - VEH_MIN + 1));
    for (let tries = 0; vs.length < want && tries < 300; tries++) {
      const c = randomVehicle();
      if (valid([...vs, c], bs)) vs.push(c);
    }
    return { vs, bs };
  };
  /** Moves one block somewhere else (blocks are part of the hill climb, so the search can reshape them). */
  const mutateBlocks = (bs: readonly B[]): B[] => {
    if (bs.length === 0) return [];
    const out = bs.map((b) => ({ ...b }));
    const i = Math.floor(rand() * out.length);
    out[i] = randomBlock(out[i]!.kind);
    return out;
  };
  /** One random edit of a layout. */
  const mutate = (vs: readonly V[]): V[] => {
    const out = vs.map((v) => ({ ...v }));
    const r = rand();
    const pick = () => 1 + Math.floor(rand() * (out.length - 1));
    if (r < 0.45 && out.length > 1) {
      const v = out[pick()]!;
      if (rand() < 0.5) v.pos = Math.floor(rand() * (N - v.len + 1));
      else {
        v.line = Math.floor(rand() * N);
        v.pos = Math.floor(rand() * (N - v.len + 1));
      }
    } else if (r < 0.6 && out.length > 1) {
      out[pick()] = randomVehicle();
    } else if (r < 0.72 && out.length > 1) {
      const v = out[pick()]!;
      v.len = v.len === 2 ? 3 : 2;
      v.pos = Math.min(v.pos, N - v.len);
    } else if (r < 0.88 && out.length < 15) {
      out.push(randomVehicle());
    } else if (out.length > 6) {
      out.splice(pick(), 1);
    }
    return out;
  };
  /** Records the deepest boards of an evaluation as candidates. */
  const record = (evaluation: Evaluation, bs: readonly B[]): void => {
    if (evaluation.depth < RECORD_MIN) return;
    const boards = [...evaluation.deepest, ...evaluation.nearDeepest.map((b) => b)];
    for (const board of boards) {
      const depth = evaluation.deepest.includes(board) ? evaluation.depth : evaluation.depth - 1;
      if (depth < RECORD_MIN || depth > RECORD_MAX) continue;
      const key = JSON.stringify([board.map((v) => [v.h, v.len, v.line, v.pos]), bs.map((b) => [b.kind, b.row, b.col, b.h])]);
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({ moves: depth, vehicles: board, blocks: bs.map((b) => ({ ...b })), component: evaluation.component });
    }
  };
  const save = (): void => {
    mkdirSync("tmp-levels", { recursive: true });
    writeFileSync(`tmp-levels/${OUT}-${seed}.json`, JSON.stringify(candidates));
  };

  let lastSave = Date.now();
  while (Date.now() < deadline) {
    let start = randomLayout();
    let cur = start.vs;
    let curBs = start.bs;
    let curEval = valid(cur, curBs) ? evaluate(cur, curBs) : undefined;
    let stall = 0;
    for (let step = 0; step < (RANDOM_MODE ? 40 : 4000) && Date.now() < deadline && stall < 60; step++) {
      if (!curEval) {
        // Not solvable or too large: try a different start instead of climbing from nothing.
        start = randomLayout();
        cur = start.vs;
        curBs = start.bs;
        curEval = valid(cur, curBs) ? evaluate(cur, curBs) : undefined;
        evaluated++;
        stall++;
        continue;
      }
      // Mostly edit the vehicles; now and then move a block instead (only when there are blocks).
      const nextBs = curBs.length > 0 && rand() < 0.15 ? mutateBlocks(curBs) : curBs;
      const next = nextBs === curBs ? mutate(cur) : cur;
      if (!valid(next, nextBs)) continue;
      const nextEval = evaluate(next, nextBs);
      evaluated++;
      if (!nextEval) {
        stall++;
        continue;
      }
      record(nextEval, nextBs);
      // Climb on the deepest board of the component; accept sideways moves to wander plateaus.
      if (RANDOM_MODE || nextEval.depth >= curEval.depth) {
        stall = nextEval.depth > curEval.depth ? 0 : stall + 1;
        cur = next;
        curBs = nextBs;
        curEval = nextEval;
        best = Math.max(best, curEval.depth);
      } else {
        stall++;
      }
      if (Date.now() - lastSave > 30_000) {
        save();
        lastSave = Date.now();
      }
    }
  }
  save();
  writeFileSync(`tmp-levels/log-${OUT}-${seed}.txt`, `seed ${seed}: evaluated ${evaluated}, best depth ${best}, candidates ${candidates.length}\n`);
}, 3_600_000);
