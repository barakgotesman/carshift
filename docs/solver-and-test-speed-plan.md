# Plan: faster solver, proof it matches the old one, faster tests

Written 2026-12-03, revised the same day with real measurements. Written so another session (or
model) can pick it up cold. Read "Where we are" and "Order of work" first; everything else is
reference.

## Where we are

Step 1 is **done and committed** (see "Progress log" at the end). Steps 2 to 7 are still to do.

| Piece | Status |
| --- | --- |
| New BFS solver, `src/game/solver/solver.ts` | Done. Same algorithm and move order, compact arrays and numeric keys. 27x to 47x faster. All 70 built-in levels solve in about 0.5 s in total (slowest 19 ms). |
| Shared helpers, `src/game/solver/compact.ts` | Done: `readVehicles`, `findGoal`, `VehicleInfo`. |
| State-space explorer, `src/game/solver/state-space.ts` | Done. Used by `pickStateByDistance` in `src/game/generator/strategies/walk.ts`. |
| Old algorithms kept as oracles | `tests/solver/reference-solver.ts`, `tests/generator/reference-walk.ts`. |
| Equivalence tests | `tests/solver/solver-equivalence.test.ts` passes. `tests/generator/state-space-equivalence.test.ts`: 3 of 4 pass, **`easy-02` times out** (23.6 s against a 20 s limit, because the reference is slow). |
| Level-pack test solves each level once (was twice) | Done. 2.6 s for all 70 levels. |

Known, intentional difference: for a search cut short by its state budget, `legalMovesGenerated`
counts the last state only partly. It only feeds difficulty scores of solved levels, it is
documented on the `SolverResult` type, and the equivalence test skips that counter for truncated
runs only.

## Measurements

Full suite, `npx vitest run`, nothing else running, 12-core machine:

| | Before | Now |
| --- | --- | --- |
| Wall time | 181 s (286 tests) | **54 s** (305 tests) |

Per file now (ms, slowest first). Files under 400 ms are omitted.

```
47958  tests/generator/state-space-equivalence.test.ts   <- runs the slow reference (one test times out)
19286  tests/level-select/level-select-page.test.tsx     <- jsdom UI
13663  tests/solver/solver-equivalence.test.ts           <- runs the slow reference
12164  tests/generator/generator.test.ts                 <- was ~55 s before the explorer change
 8233  tests/map-creator/map-creator-page.test.tsx       <- jsdom UI
 7865  tests/app-settings.test.tsx                       <- jsdom UI
 6666  tests/gameplay/gameplay-page.test.tsx             <- jsdom UI
 5420  tests/generator/generator-page.test.tsx           <- jsdom UI
 3094  tests/import-export/import-panel.test.tsx         <- jsdom UI
 2640  tests/data/level-packs.test.ts                    <- verifies all 70 levels
 1772  tests/app.test.tsx
```

Solver, new vs old, on the same levels:

```
starter-08  31,923 states   new 19 ms   old 726 ms   38x
easy-04     16,320 states   new 13 ms   old 470 ms   37x
medium-01    5,345 states   new  6 ms   old 159 ms   27x
hard-01     12,799 states   new  9 ms   old 440 ms   47x
```

What this means: **the product code is no longer the bottleneck.** Most of the remaining time is
(a) the two equivalence files re-running the deliberately slow reference on every test run
(about 62 s of CPU) and (b) jsdom UI tests (about 50 s of CPU).

## Order of work

Commit after each numbered step that leaves the gate green. Small commits are easier to review and
to undo than one big one.

### 1. Turn the gate green and make the equivalence tests cheap (biggest win)

Running the slow reference on every test run is the wrong design. Its answers never change unless
the levels or the reference change, so compute them once and store them.

1. Add `scripts/build-solver-goldens.ts` (run with `npx tsx` or a small vitest file under
   `tests/solver/goldens.build.ts` excluded from the normal run). It runs `referenceSolve` and
   `referencePickStateByDistance` and writes `tests/solver/goldens.json`:
   - per built-in level: `visitedStates`, `expandedStates`, `legalMovesGenerated`, `minimumMoves`,
     and the full `solution`;
   - a few budget-truncated runs (e.g. `maxVisitedStates` 1, 2, 50, 700 on one medium level);
   - `pickStateByDistance` results for a few levels x seeds x targets x caps (including cap 200);
   - a hash of each level's JSON, so a changed level is detected.
2. Rewrite both equivalence tests to compare the fast code against `goldens.json` (milliseconds,
   and now covering **all 70 levels**, not a sample). If a level's hash no longer matches, fail with
   a message saying to run the goldens script.
3. Keep one small live check against the reference (2 or 3 starter levels plus the truncated case)
   so the reference itself stays exercised, in a file that stays under ~3 s.
4. Add an npm script, e.g. `"test:goldens": "..."`, and mention it in CLAUDE.md section 27
   ("rebuild goldens after changing levels or the reference").

Done when: the full suite passes, and each equivalence file takes under 3 s.

### 2. Cover the code paths no test reaches yet

- **String-key fallback.** The solver and explorer switch from numeric keys to string keys when the
  product of vehicle spans exceeds 2^53. No bundled level hits that path. Add a test with a large
  board (e.g. 12x12 with many vehicles, built to stay solvable and small enough to search) and
  compare against the reference live; it must be quick.
- **Invalid geometry.** `readVehicles` returns `undefined` for out-of-board or overlapping input and
  the solver then reports "unsolvable, not truncated". Add a test so this contract is pinned down.
- **Every exit side.** Already covered by `handles every exit side`; keep it.

### 3. Speed up the jsdom UI tests

`level-select-page` alone takes 19 s. Profile one test before changing anything. Likely causes, to
confirm or rule out:

- Accessibility-tree queries (`getByRole(..., { name })`) over a page of 24 SVG level thumbnails
  are slow in jsdom. Prefer `within(<small region>)`, `getByText`, or a `data-testid` on the
  element being checked. One test in this file already reads the heading straight from the DOM for
  this reason.
- Each test re-renders the whole `App` with the router. Where a test only checks one screen,
  render just that page inside the providers.
- Lazy routes (Three.js, editor) import heavy modules per file.

Do not drop behaviour coverage. Change how elements are found, not what is checked.

### 4. Run pure tests in the Node environment

`vite.config.ts` sets `environment: "jsdom"` for every file, which builds a simulated browser per
file. These files use no DOM API (checked by searching for `render(`, `window.`, `document.`,
`localStorage`, `indexedDB`, `userEvent`):

```
tests/audio/sound-service.test.ts         tests/i18n-plural.test.ts
tests/data/level-packs.test.ts            tests/level-select/level-filter.test.ts
tests/engine/moves.test.ts                tests/map-creator/editor-state.test.ts
tests/engine/state-and-win.test.ts        tests/rendering/grid-mapper.test.ts
tests/engine/validation.test.ts           tests/seo/seo.test.ts
tests/format-time.test.ts                 tests/solver/solver.test.ts
tests/gameplay/drag-bounds.test.ts        tests/solver/solver-equivalence.test.ts
tests/gameplay/session.test.ts            tests/generator/generator.test.ts
                                          tests/generator/state-space-equivalence.test.ts
```

Add `// @vitest-environment node` to each, run each file alone, and revert any that fail (the
audio and seo tests may rely on globals from `tests/setup.ts` or jsdom). Expect a modest gain:
these files are already fast, so this mostly removes environment setup.

### 5. Split fast and full test commands

- `npm run test:fast`: everything except `tests/data`, `tests/generator/generator.test.ts` and the
  UI page tests. For use while editing.
- `npm test`: the full run. Required before every commit (CLAUDE.md quality gates).
- Update README and CLAUDE.md section 27.

### 6. Optional product improvement: smoother hints

`solveLevel` (async, used for hints and in the editor) pauses with a macrotask every 512 expansions.
The solver now does 512 expansions in about 1 ms, so the pauses can cost more than the work.
Switch to a time slice (yield only after about 8 ms of work). Keep cancellation: the abort signal is
checked every expansion. Measure a hint on the hardest level before and after.

### 7. Final gate and commit

`npx tsc -b`, `npx eslint .`, `npx vitest run` (three times in a row, to catch flaky timeouts),
`npm run build`. Report the real wall time. Commit and push following CLAUDE.md section 25 (no AI
attribution lines, detailed message).

## Definition of done

- Full suite passes three runs in a row with no timeouts.
- Full suite wall time **under 30 s** on this machine with nothing else running (it is 54 s now).
- No single test file over 5 s except the generator test (target under 8 s).
- Every bundled level is still verified through the real engine on every full run.
- The fast solver and explorer are proven equal to the references on all 70 levels (via goldens)
  and live on a small sample.

## Rules for any further speed work

- **Never change answers.** Any optimisation must match the reference: same solution, same counts,
  same chosen boards for the same seed. Do not delete the references.
- Keep move order identical to the engine's `getLegalMoves`: vehicles in level order; toward the
  start of the lane first, then toward the end; nearest destination first. Solutions, board
  numbering and seeded generator output depend on it.
- Do not weaken the level-pack test. It must verify every bundled level through `verifyLevelSync`
  (validate, solve, replay). Faster is fine; skipped is not.
- Do not lower `testTimeout` to hide slowness, and do not raise it to hide it either: fix the test.
- Every function needs a JSDoc comment and non-trivial blocks need a "why" comment (CLAUDE.md
  section 26).
- Do not run level searches, the browser or other heavy jobs during a full test run. CPU
  contention caused every random timeout seen so far.

## Tools

**Timing per file and per test.** Do not paste a long `node -e` one-liner into bash: regex
backslashes break it. Use a small script file instead (worth adding to the repo as
`scripts/test-timings.cjs`):

```js
// Usage: npx vitest run --reporter=json --outputFile=perf.json && node scripts/test-timings.cjs perf.json
const fs = require("fs");
const path = require("path");
const r = JSON.parse(fs.readFileSync(process.argv[2] ?? "perf.json", "utf8"));
const rel = (n) => path.relative(process.cwd(), n).split(path.sep).join("/");
for (const f of [...r.testResults].sort((a, b) => b.endTime - b.startTime - (a.endTime - a.startTime)))
  console.log(`${Math.round(f.endTime - f.startTime)}\t${rel(f.name)}`);
```

Delete `perf.json` afterwards; it is not for the repo.

**Profiling code.** Run the workload with `node --cpu-prof` against a small script and sum the self
time per function. Profiling through `npx` profiles the wrapper, not your code, so run `node`
directly. `vite-node` and `tsx` are not installed locally; installing `tsx` as a dev dependency is
reasonable if a step needs it (explain the addition, per CLAUDE.md).

## Not worth doing

- A* or bidirectional search: BFS on a 6x6 board already takes milliseconds.
- Raising vitest worker counts: the machine is already busy, and contention causes timeouts.
- Dropping the reference implementations once goldens exist: they are how goldens are rebuilt.

## Progress log

- **Step 1 done (2026-12-03).** Goldens built once from the references (`npm run test:goldens`, 121 s),
  stored in `tests/goldens/goldens.json`. `tests/solver/solver-equivalence.test.ts` and
  `tests/generator/state-space-equivalence.test.ts` now compare against them (all 70 levels, the
  cut-short cases, 24 board-choice cases) plus a small live check. Gate green: 414 tests pass.
  Full suite wall time: **29 s** (54 s before this step, 181 s at the start). Equivalence files:
  3.5 s and 3.1 s (were 13.7 s and 48 s). Added `scripts/test-timings.cjs`.
  Slowest files now: level-select-page 18.8 s, generator.test 11.9 s, app-settings 8.5 s,
  map-creator-page 7.9 s, gameplay-page 7.7 s, generator-page 5.7 s.

- **Step 2 done (2026-12-03).** `tests/solver/solver-edge-cases.test.ts` (7 tests, 4 s): string-key
  fallback on a 12x12 board with 18 vehicles (arrangements above 2^53), compared with the reference
  for both the solver and the explorer; malformed geometry returns "unsolvable, not truncated" and
  no state space; an escape car that cannot use the exit. Gate green: 421 tests, 30 s.

- **Step 3 done (2026-12-03).** The cost in the jsdom UI tests was not the queries (each is
  under 150 ms) but building the decorative level pictures: 24 `BoardThumb` SVGs took about 3 s on
  the level list. Tests that render many of them now stub `BoardThumb`
  (`vi.mock(".../BoardThumb")`); the real component is covered by the new
  `tests/level-select/board-thumb.test.tsx`. `gameplay-page.test.tsx` stubs the 3D modules
  (`BoardScene` throws exactly as without WebGL; Three.js and GSAP are no longer loaded).
  Files, alone: level-select 18.8 s to 3.1 s, app-settings 8.5 s to 1.2 s, gameplay 4.7 s to 1.6 s,
  map-creator 5.0 s to 3.0 s, generator-page 3.9 s to 2.0 s, import-panel 2.5 s to 1.3 s.
  Full suite: 423 tests, **24 s** (30 s before this step).
  Slowest file now: `tests/generator/generator.test.ts` at 11.6 s (next to profile).

- **Steps 4 to 7 done (2026-12-03).**
  - Step 4: 18 pure-logic test files run with `// @vitest-environment node`.
  - Step 5: `npm run test:fast` (171 tests, about 8 s wall) next to the full `npm run test`; documented
    in README and CLAUDE.md section 27.
  - Step 6: `generateBatch` (async generator) and the async solver now yield by time slice (about
    10 ms and 8 ms) instead of after every attempt or 512 expansions. Generator: 277 attempts took
    3.7 s async vs 0.23 s sync, because each hand-back cost about 13 ms in jsdom; the async
    generator test file fell from 5.0 s to 3.4 s. Async solve of the hardest level: 76 ms
    (31 ms sync).
  - Step 7: tsc, eslint and build clean; full suite run three times in a row, all 423 tests passing:
    **17 s, 17 s, 18 s** (181 s at the start of this plan).
  - Definition of done: under 30 s met; no flaky timeouts in three runs; every level still verified
    on every run. Slowest files now are the UI page tests and `generator.test.ts` (about 3 s alone).
    Per-file cap of 5 s: met even in the full parallel run (re-measured: slowest are level-select
    4.2 s, map-creator 4.1 s, gameplay 4.1 s; full suite 13 s, 423 tests). **All steps and the
    definition of done are complete.**

## Files touched so far

- New: `src/game/solver/compact.ts`, `src/game/solver/state-space.ts`,
  `tests/solver/reference-solver.ts`, `tests/solver/solver-equivalence.test.ts`,
  `tests/generator/reference-walk.ts`, `tests/generator/state-space-equivalence.test.ts`,
  `docs/solver-and-test-speed-plan.md`.
- Changed: `src/game/solver/solver.ts`, `src/game/solver/index.ts`,
  `src/game/generator/strategies/walk.ts`, `tests/data/level-packs.test.ts`.
