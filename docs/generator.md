# Level generator

Code: `src/game/generator`. Screen: `#/generate` (linked from My Maps).

The generator builds candidate layouts, and only the solver/verifier decides
whether a candidate becomes a level. Nothing is trusted because it "looks
playable".

## Pipeline (one attempt)

1. **Construct** a candidate with one of three strategies (below).
2. **Duplicate check** against `LayoutIndex` (cheap, so it runs before solving).
3. **Verify** with `verifyLevelSync`: validation, BFS solve within a budget,
   replay through `applyMove`, difficulty metrics.
4. **Quality filters** (`constraints.ts`): reject trivial levels (no direct
   blocker, or fewer moves than the preset's `minimumMoves`) and levels where
   too many vehicles never move in the shortest solution (`maxIdleRatio`).
5. **Difficulty filter**: the measured `suggestedDifficulty` must be in
   `config.difficulties`. The preset only steers construction; the solver's
   score decides acceptance.
6. **Final check** of the exact object returned: `validateLevel` plus a replay of
   the solution. The layout is then registered in the index.

Rejections are counted per reason (`RejectionStats`) so a poor preset is easy
to diagnose.

## Strategies

| Strategy | Idea | Solvable by construction |
| --- | --- | --- |
| `reverse-solve` | Pack vehicles around the escape vehicle with its lane empty, explore every reachable board, label each with its distance from a solved board (multi-source BFS), then pick one at the preset's `targetMoves`. | Yes (moves are reversible) |
| `random-placement` | Escape vehicle on its lane plus backtracking random placement. | No: the solver decides |
| `mutation` | Scramble an already verified level a few moves. Needs parent levels. | Yes |

Random walks alone were tried first and produced mostly 1–3 move puzzles, so
`reverse-solve` is the main strategy (weight 6, vs 1.5 and 2.5).

## Reproducibility

Every attempt has its own random stream seeded with `` `${seed}/${attempt}` ``,
stored in `GeneratedLevel.metadata.attemptSeed`. The same config and seed walk
the same candidate sequence, and `buildCandidate(config, attemptSeed)`
rebuilds one candidate exactly. Mutation candidates also need their parent
level (`metadata.parentId`). Changing construction rules bumps
`GENERATOR_VERSION`.

Level ids are `cs-gen-<hash of the canonical layout>`, so the same puzzle always
gets the same id and saving it twice does not create two copies.

## Deduplication

`canonicalLayoutKey` ignores vehicle ids and colours and treats the mirror image
across the exit lane as the same layout. `LayoutIndex` also rejects *near*
duplicates: layouts within `nearDuplicateDistance` vehicles of an accepted one
(1 by default; 0 for Starter, where 3–4 vehicles make "one differs" cover too
much of the layout space).

## Budgets and cancellation

- `maxAttemptsPerLevel × count` attempts in total, and `timeBudgetMs` wall time.
  Hitting either ends the run with `status: "budget-exhausted"` (fewer levels
  than requested; it does not mean the request is impossible).
- Each candidate is solved with `solverMaxVisitedStates` / `solverTimeLimitMs`;
  candidates that hit the limit are rejected as `unverified`.
- `reverse-solve` explores at most 25 000 boards per candidate.
- An `AbortSignal` stops a run after the current attempt (`status: "cancelled"`).

## Running it

- Tests/scripts: `generateBatchSync(config, count)`.
- Browser: `startGeneration(config, count, onProgress)` runs in a Web Worker
  (`generator.worker.ts`) and falls back to the cooperative async loop where
  workers are unavailable. The result's `cancel()` stops it.

## Known limits

- Difficulty bands come from the solver's score
  (`DEFAULT_DIFFICULTY_CONFIG`), which is not yet calibrated by playtests.
  Starter/Easy puzzles are short (2–3 moves); Hard/Expert take several seconds
  per level. "Challenge" is never generated: it stays hand-curated.
- Generated levels are not yet checked against built-in or already saved maps
  (the index cannot cross the worker boundary). Their ids are layout-derived, so
  an exact repeat overwrites its own earlier save instead of duplicating it.

## Rocks and broken cars

`GeneratorConfig.obstacles` (`{ rocks: [min, max]; wrecks: [min, max] }`) puts fixed blocks on every board
(see `docs/level-format.md`). They are chosen first, never in the escape vehicle's lane, and the vehicles are
packed around them; reverse-solve then labels the boards as usual, because blocks never move and every move
stays reversible. **When the option is absent the generator draws no random numbers for blocks**, so every
existing seed gives exactly the levels it gave before. The Generate screen offers 0-3 rocks and 0-2 broken
cars; `obstacleOverrides` lowers the vehicle range to what the board can hold. The duplicate key includes the
blocks, so two layouts that differ only in them are different puzzles.
