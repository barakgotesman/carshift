# CarShift --- Project Blueprint & Claude Code Instructions

> **Product tagline:** Think smart. Move smart.\
> **Project type:** Mobile-first vehicle-sliding logic puzzle\
> **Architecture:** Frontend-only game; the only server component is the
> optional Google cloud save (section 28)\
> **Primary language of this document:** English\
> **Supported game languages:** English and Hebrew (RTL)

This document is the product brief, technical architecture,
implementation guide, and working agreement for building **CarShift**.
Treat it as the source of truth unless the project owner explicitly
changes a requirement.

------------------------------------------------------------------------

## 1. Product Vision

CarShift is an original sliding-vehicle puzzle game. The player moves
vehicles along a grid to clear a path for a designated escape vehicle.
Vehicles may only move along their orientation and may not overlap or
leave the board.

The experience should feel polished, intuitive, satisfying, and
welcoming to a broad audience: children, casual players, and experienced
puzzle fans.

CarShift may be inspired by the broad *sliding-block traffic puzzle*
mechanic, but it must have its own: - Brand identity, name, visual
language, UI, illustrations, sounds, copy, and animations. - Original
puzzle layouts and level-generation pipeline. - Data model, game engine,
editor, and solver implementation.

Do not copy proprietary level cards, artwork, logos, text, distinctive
UI, or other protected assets from existing games. Do not use another
game's brand name in CarShift's product UI or marketing.

### Product principles

1.  **Mobile first:** design and implement for touch screens first, then
    enhance for tablets and desktop.
2.  **Easy to understand:** the first interaction should teach the core
    mechanic without a long tutorial.
3.  **Fair difficulty:** every published level must be validated as
    solvable.
4.  **Clear progression:** players should understand their current
    level, difficulty, and progress.
5.  **Creative play:** users can create, test, export, import, and share
    their own maps.
6.  **Offline-friendly:** the initial app works entirely in the browser
    after it has loaded.
7.  **Accessible:** support keyboard, touch, reduced motion, readable
    contrast, and scalable text.
8.  **Originality:** generated levels and all visual/audio assets should
    be original or appropriately licensed.

------------------------------------------------------------------------

## 2. Technology Stack

Use the following stack:

-   **React** with functional components and hooks.
-   **TypeScript** with strict type checking.
-   **Vite** as the development/build tool.
-   **Tailwind CSS** for responsive styling and design tokens.
-   **Three.js** for the board and vehicles, rendered from a top-down
    orthographic camera.
-   **GSAP** for movement, transitions, feedback, and UI animations.
-   **Python** for offline generation/processing of sound assets.
-   **Vitest** for unit and integration tests.
-   **Playwright** for critical browser flows and responsive smoke
    tests.
-   **Zod** for runtime validation of imported JSON and persisted data.

Do not introduce a backend, hosted API, cloud database, authentication
service, or server-side dependency in the initial version.

**Exception (owner decision, 2026-12-08):** the optional Google cloud save
(Firebase Authentication and Firestore, section 28) is allowed. It is
lazy-loaded and the game works fully without it.

**Exception (owner decision, 2026-12-08):** "Ask a friend for a hint" (section 7) uses two
Vercel Functions in `api/` that write Firestore with `firebase-admin`. They exist only for
signed-in players' hint links and their IP rate limits; see
`docs/decisions/0004-friend-hint-link.md`. Do not add any other backend, hosted API, or
server-side dependency without asking.

**Exception (owner decision, 2026-12-10):** the owner-only admin panel (`#/admin`) uses one more
Vercel Function, `api/admin.ts`, that reads Firebase Authentication and Firestore with
`firebase-admin`. It lists players by account id (never by name or email), answers only account ids
listed in the server setting `ADMIN_UIDS`, and has one write: setting a player's hint stock
(owner decision 2026-12-11, `docs/decisions/0007-admin-set-hints.md`). See
`docs/decisions/0006-admin-panel.md`. Do not add any other backend, hosted API, or server-side
dependency without asking.

**Exception (owner decision, 2026-12-25):** "Play together" (section 30) runs a small Node WebSocket
server (`server/`, package `ws`) hosted on Railway. It keeps rooms in memory only (no database, no
logs about players) and imports the shared pure game modules. See `docs/decisions/0012-multiplayer.md`.

### Three.js visual direction

Three.js is a rendering technology, not a requirement to make the game
look like a 3D game.

The board must be viewed strictly from above: - Use an orthographic
camera positioned directly above the board. - Keep the camera aligned to
the board; no perspective camera, orbit controls, tilted view, or camera
rotation. - Use flat or subtly shaded geometry, clean silhouettes,
restrained shadows, and simple highlights. - Vehicles should read
clearly as top-down cars/trucks. - Avoid realistic 3D perspective,
complex materials, and visual clutter. - The visual result should feel
like a polished 2D board game, even though Three.js renders it.

Prefer simple geometry and materials over external models. Keep gameplay
visuals crisp at different device pixel ratios.

### Python and sound

Python is used as an **offline asset-production tool**, not as a runtime
dependency.

Create Python scripts that generate or process original sound effects
and export browser-ready files such as WAV/OGG (choose a format
supported by the build/browser targets). The React application must play
prebuilt sound assets using the browser's audio APIs; users should not
need Python installed.

Create original short sounds for: - Vehicle movement / sliding. -
Vehicle placement or snapping into a grid cell. - Successful level
completion. - Invalid move feedback (subtle; do not punish the
player). - Button/UI interaction. - Optional hint or undo feedback.

Keep sounds short, low-volume by default, and non-intrusive. Include
mute and volume controls. Respect browser autoplay restrictions:
initialize audio only after a user gesture. Avoid using copyrighted
sound samples.

------------------------------------------------------------------------

## 3. Core Game Rules

### Board

-   Default board: **6 columns × 6 rows**.
-   The board size should be configurable in the data model so future
    variants can be explored, but the first release should focus on 6×6.
-   The escape vehicle is placed on a designated exit row and exits
    through a designated board edge.
-   The default escape direction is right, but model the exit direction
    explicitly so the engine is not hard-coded to one direction.
-   All vehicles occupy consecutive cells in a straight line.
-   A vehicle has a fixed orientation: horizontal or vertical.
-   Vehicles move only along their orientation.
-   Vehicles may not overlap, rotate, teleport, or leave the board
    during normal movement.
-   A move may slide a vehicle one or more cells, provided every
    traversed and destination cell is clear.
-   A level is solved when the escape vehicle reaches and passes through
    its designated exit.

### Vehicle types

Support at least: - **Car:** length 2 cells. - **Truck:** length 3
cells. - **Escape vehicle:** usually length 2; configurable as a vehicle
property.

Vehicle length must be stored in level data, not inferred from artwork.

### Interaction

Touch-first interaction: - Drag a vehicle along its permitted axis. -
Snap the vehicle to valid grid positions. - Do not allow diagonal
movement. - Provide a clear pressed/selected state. - Give gentle
feedback when a move is blocked. - Avoid requiring pixel-perfect
dragging. - Support tap-to-select followed by arrow controls as an
alternative.

Desktop: - Mouse drag. - Arrow keys to move the selected vehicle. - Tab
navigation and visible focus states for controls.

The engine, not the renderer, decides whether a move is valid. The
renderer must never be the source of truth for vehicle positions.

### Game controls

Include: - Undo. - Redo. - Restart level. - Hint. - Level selection /
level list. - Pause or settings panel. - Sound toggle and volume. -
Optional move counter and timer (timer should be optional and never
required to solve a level).

Do not penalize experimentation. Undo and restart must be easy to find,
especially on mobile.

------------------------------------------------------------------------

## 4. Difficulty, Age Range, and Progression

CarShift should support children, families, casual players, and advanced
puzzle solvers. Do not equate age with ability. Use difficulty labels
and optional assistance rather than assuming a player's skill based on
age.

Suggested difficulty bands:

  -----------------------------------------------------------------------
  Difficulty              Intended experience     Design guidance
  ----------------------- ----------------------- -----------------------
  Starter                 First-time players and  Few vehicles, obvious
                          younger children        dependencies, short
                                                  solutions

  Easy                    Casual play             Simple blocking
                                                  relationships and
                                                  limited planning

  Medium                  Players familiar with   Several dependencies;
                          the rules               planning ahead is
                                                  useful

  Hard                    Experienced players     Longer dependency
                                                  chains and constrained
                                                  movement

  Expert                  Puzzle enthusiasts      Complex interactions
                                                  and longer optimal
                                                  solutions

  Challenge               Optional advanced       Carefully curated
                          content                 unusual or highly
                                                  constrained puzzles
  -----------------------------------------------------------------------

These are product categories, not fixed universal move-count
definitions. Calibrate thresholds using playtesting and solver metrics.

### Difficulty classification

The solver should calculate objective metrics for each level: - Minimum
number of moves, where one move means moving one vehicle any legal
distance to a new position. - Number of distinct states explored by the
solver. - Number of vehicles. - Number of vehicles directly blocking the
escape path. - Dependency depth / dependency graph complexity. - Number
of useful temporary moves (moves that do not immediately reduce the
number of blockers). - Branching factor: number of legal moves available
across reachable states. - Whether a vehicle must be moved more than
once in an optimal solution.

Use a weighted score to suggest a difficulty band, but keep the score
explainable and tuneable. Do not classify difficulty using vehicle count
or minimum moves alone. A level with a short solution can still be
difficult if its dependencies are unintuitive.

The map editor assigns the difficulty itself from the measured score (decision 2026-12-03:
authors do not pick it, so a map cannot be mislabelled). The measured metrics and the band
are shown on the Check tab. Existing maps keep their stored band until they are saved again.

### Age-friendly options

-   Optional visual hints and guided first moves.
-   No forced timer.
-   Large touch targets.
-   Simple language mode / short instructions.
-   High-contrast mode.
-   Reduced-motion mode.
-   Optional sound and haptics (haptics only where supported).
-   No flashing effects.
-   Difficulty selection should be based on preference, not age gates.

------------------------------------------------------------------------

## 5. Level Data Model

Keep game data separate from React components and Three.js rendering.

Use typed, versioned data. Do not store Three.js objects, GSAP
timelines, DOM nodes, or React state in level JSON.

Example TypeScript model:

``` ts
export type Orientation = "horizontal" | "vertical";
export type ExitSide = "left" | "right" | "top" | "bottom";
export type Difficulty =
  | "starter"
  | "easy"
  | "medium"
  | "hard"
  | "expert"
  | "challenge";

export interface VehicleDefinition {
  id: string;
  kind: "car" | "truck" | "escape";
  row: number;       // zero-based
  col: number;       // zero-based
  length: 2 | 3;
  orientation: Orientation;
  color?: string;    // validated against the app palette
}

export interface LevelDefinition {
  schemaVersion: 1;
  id: string;
  title: string;
  description?: string;
  board: {
    rows: number;
    cols: number;
    exit: {
      side: ExitSide;
      index: number; // row for left/right, column for top/bottom
    };
  };
  escapeVehicleId: string;
  difficulty: Difficulty;
  vehicles: VehicleDefinition[];
  author?: {
    displayName?: string;
  };
  createdAt?: string; // ISO-8601
  tags?: string[];
}
```

### Coordinate convention

-   `row` and `col` are zero-based.
-   `row` increases downward.
-   `col` increases to the right.
-   A horizontal vehicle occupies `(row, col)` through
    `(row, col + length - 1)`.
-   A vertical vehicle occupies `(row, col)` through
    `(row + length - 1, col)`.
-   The stored row/col represent the top-most or left-most occupied
    cell.
-   Vehicle IDs must be unique within a level.
-   The escape vehicle must exist and must have `kind: "escape"`.

### Data validation

Validate every level before play or import: - Supported schema
version. - Valid board dimensions and safe upper bounds. - Valid exit
side and exit index. - Unique, non-empty vehicle IDs. - Valid integer
coordinates and vehicle lengths. - Vehicles entirely within the board. -
No overlapping cells. - Exactly one escape vehicle, matching
`escapeVehicleId`. - Escape vehicle orientation and position must align
with the exit. - Every vehicle must use a supported kind and
orientation. - No unsupported or executable data.

Use Zod schemas for runtime validation. Provide human-readable
validation errors. Never evaluate imported content as JavaScript.

------------------------------------------------------------------------

### Fixed blocks (rocks and broken cars)

Owner decision 2026-12-17 (`docs/decisions/0008-level-obstacles.md`). `LevelDefinition` has an optional
`obstacles?: StaticBlock[]` (`{kind:"rock",row,col}` or `{kind:"wreck",row,col,length,orientation}`). Blocks are
**not vehicles**: they never appear in `GameState`, `vehicles` or the move count. Omit the field (never write
`obstacles: []`) so older levels and their goldens hashes are unchanged; `schemaVersion` stays 1 (additive optional
field). The engine paints them into `buildOccupancy` with `OBSTACLE_ID`; callers that look occupancy up as vehicle ids
must skip it (`isObstacleId`). The two fast solver copies start each board from `staticMask(level)`. See
`docs/level-format.md`.

------------------------------------------------------------------------

## 6. Puzzle Engine

Create a pure TypeScript game engine independent of React and Three.js.

Suggested API:

``` ts
validateLevel(level: unknown): ValidationResult;
createInitialState(level: LevelDefinition): GameState;
getLegalMoves(level: LevelDefinition, state: GameState): Move[];
canApplyMove(level: LevelDefinition, state: GameState, move: Move): boolean;
applyMove(level: LevelDefinition, state: GameState, move: Move): GameState;
isSolved(level: LevelDefinition, state: GameState): boolean;
serializeState(state: GameState): string;
```

### State model

Represent the current puzzle state as vehicle positions keyed by vehicle
ID. Keep immutable state transitions so undo/redo and tests are
reliable.

``` ts
export interface VehiclePosition {
  row: number;
  col: number;
}

export interface GameState {
  positions: Record<string, VehiclePosition>;
  moveCount: number;
  historyIndex?: number;
}
```

The level definition contains static vehicle metadata. The game state
contains only mutable positions and session counters.

### Move model

A move should describe: - Vehicle ID. - Starting row/column. -
Destination row/column.

A move can slide multiple cells in one action. The engine must verify
the entire movement path is clear, not just the final cell.

### Engine requirements

-   Pure functions wherever practical.
-   No DOM, React, Three.js, audio, or GSAP dependencies.
-   Deterministic behavior.
-   Explicit validation and error results.
-   Unit tests for all movement directions and edge cases.
-   No mutation of the input level or state.

------------------------------------------------------------------------

## 7. Solver and Solution Verification

Build a real solver; do not trust a generated layout merely because it
looks playable.

### Solver requirements

Implement Breadth-First Search (BFS) first for reliable shortest-path
solutions on the standard 6×6 board. Consider A\* later if performance
profiling shows a need.

Important: define a solver move consistently. For CarShift, one move is
one vehicle sliding any legal positive distance along its axis, stopping
at a legal cell. If the player moves a vehicle one cell and then moves
it again later, that is a separate move.

The solver must: 1. Convert a board state into a canonical hash/key. 2.
Avoid revisiting previously explored states. 3. Generate every legal
move. 4. Detect the solved state. 5. Reconstruct a shortest solution
path. 6. Return useful metrics (visited states, solution move count,
elapsed time). 7. Support cancellation / a maximum-state budget so the
UI cannot freeze.

Suggested API:

``` ts
export interface SolverResult {
  solvable: boolean;
  solution?: Move[];
  minimumMoves?: number;
  visitedStates: number;
  elapsedMs: number;
  truncated: boolean;
}

solveLevel(
  level: LevelDefinition,
  options?: {
    maxVisitedStates?: number;
    timeLimitMs?: number;
  }
): Promise<SolverResult>;
```

For the initial version, a synchronous pure solver may be used in tests
and a Web Worker wrapper may be added for browser use. Prefer a Web
Worker for larger generation batches so the UI remains responsive.

### Solution verification

Every generated or imported user-created map should be checked: -
Structurally valid. - Solvable within the configured solver budget. -
Has a reconstructed solution that can be replayed through the game
engine. - Ends in a solved state. - Has no illegal move in its solution
sequence.

The verifier should replay the full solution using the same `applyMove`
function used by gameplay. Avoid separate, inconsistent movement rules
in the solver.

If the solver hits its budget, report **"Not verified within the current
search limit"**, not "unsolvable".

### Hints

A hint can reveal: - The next vehicle to move. - The next legal
destination. - Optionally animate the suggested move.

Hints must use a verified solver solution. Do not hard-code hints per
level.

Hint allowance (decision 2026-12-04, project owner; maximum raised from 5 to 7 on 2026-12-08):
a player holds at most **7 hints** and one new hint recharges every **2 hours** while below 7 (rules in
`src/game/hints/hint-stock.ts`, saved in localStorage by `src/storage/hint-repository.ts`).
A hint is spent only when a new one is actually shown; re-showing the hint already on the
board and positions with no hint are free. The game screen's hint key shows only the count;
the countdown to the next hint and the rule are on the level list (`HintsStatus`). The
allowance is local to the browser, so it is a pacing mechanic, not anti-cheat.

Daily goal (decision 2026-12-23, project owner; `docs/decisions/0010-daily-goal.md`): clearing 3 different
bundled levels in one local day adds **one hint**, once per day, capped at 7 (`claimGoalClear` in
`src/services/daily/daily-service.ts`, rules in `src/game/daily/daily-goal.ts`). There is no goal streak or
penalty, user-made maps never count, and the goal state (`carshift.daily-goal`) is local only. The days it was
reached feed the `goal-getter` achievement ladder through the `goalDays` counter.

Weekly challenge (decision 2026-12-23, project owner; `docs/decisions/0011-weekly-challenge.md`): Home shows one
hard bundled Challenge level (shortest solution 36+ moves) per Monday-to-Sunday week, the same for every
player (`src/game/daily/weekly-challenge.ts`, `src/services/daily/weekly-service.ts`). It gives no hints, only
the `challenge-accepted` achievement ladder and `weekly-ace`; its state (`carshift.weekly`) is local only.

Friend hints (decision 2026-12-08, project owner): a signed-in player can share a private link
(`#/help/<token>`); a friend who presses "Give a hint" on it gives that player one hint, with no
account needed. At most **3 friend hints per rolling 24 hours** (not a calendar day) per
player, and one hint per friend (network address) per player per 24 hours. Two Vercel Functions
in `api/` enforce this (rules in `api/_lib/hint-gift-core.ts`, tested without Firebase), with
layered IP limits: Vercel Firewall rule, cheap pre-checks, a per-instance limit, then a shared
per-address limit in Firestore. Addresses are stored only as a keyed hash. The player's device
claims gifts during sync (`claimGifts`) and adds them with `addHints`, capped at 7. The server
needs the secrets `FIREBASE_SERVICE_ACCOUNT` and `HINT_IP_SECRET` (setup in
`docs/cloud-sync.md`); never give them a `VITE_` prefix.

------------------------------------------------------------------------

## 8. Procedural Level Generator

Create an original level generator. It must produce valid, solvable,
varied layouts rather than placing random vehicles and hoping they work.

### Recommended generation pipeline

1.  **Configuration:** receive board size, difficulty target, vehicle
    count range, vehicle mix, and generation budget.
2.  **Candidate creation:** build a candidate arrangement using legal
    grid positions and orientations.
3.  **Constraint checks:** reject overlap, invalid boundaries, invalid
    exit alignment, and impossible vehicle definitions.
4.  **Solver validation:** run the solver to confirm solvability and
    obtain a shortest solution.
5.  **Quality analysis:** calculate difficulty metrics and structural
    variety.
6.  **Filtering:** reject candidates outside the requested difficulty
    range or with undesirable patterns.
7.  **Deduplication:** canonicalize layouts and reject duplicates /
    near-duplicates.
8.  **Final verification:** replay the solution and validate the
    candidate again.
9.  **Output:** return a level definition plus generator metadata and
    solver metrics.

### Generator features

-   Seeded randomness so a generated level can be reproduced.
-   Difficulty target and optional difficulty range.
-   Minimum/maximum vehicle counts.
-   Configurable car/truck ratio.
-   Configurable board size (initially focus on 6×6).
-   Generation time / attempt budget.
-   Duplicate detection.
-   Preview of the candidate.
-   Batch generation.
-   Save selected candidates to the local level library.

### Generation strategies

Use a mixture of: - Constraint-based placement. - Backtracking when
placement conflicts occur. - Reverse-solving / goal-state construction
where useful. - Mutation of known internally generated valid layouts. -
Solver-guided filtering.

Do not make generation depend exclusively on random placement. It will
waste time producing mostly invalid or trivial states.

### Quality filters

Avoid: - Trivial levels with no meaningful blockers. - Levels with many
vehicles that do not affect the solution. - Repeated layouts with only
cosmetic changes. - Extremely long solver runs. - Levels where the
escape path is permanently impossible. - Levels that are technically
solvable but rely on confusing or accidental-looking arrangements.

A generated level must be treated as a candidate until the verifier
approves it.

------------------------------------------------------------------------

## 9. Map Creator (Level Editor)

Build a dedicated editor so users can create their own maps without
writing JSON.

### Editor capabilities

-   Select board size (6×6 initially; future sizes configurable).
-   Choose exit side and exit position.
-   Add a car (length 2) or truck (length 3).
-   Choose horizontal or vertical orientation.
-   Drag vehicles to position them on the grid.
-   Rotate a vehicle only while editing, never during gameplay.
-   Select and delete a vehicle.
-   Set the escape vehicle.
-   Choose a title, description, tags, and difficulty.
-   Undo/redo editor actions.
-   Clear board / start from template.
-   Preview the level exactly as it will appear in gameplay.
-   Run validation.
-   Run solver and show solution / minimum moves.
-   Show suggested difficulty and metrics.
-   Save locally.
-   Export JSON.
-   Import JSON.
-   Generate a shareable JSON file.
-   Duplicate an existing map.

### Editor validation feedback

Show actionable messages such as: - "Vehicle A overlaps vehicle B." -
"This vehicle extends beyond the board." - "The escape vehicle does not
align with the exit." - "This layout has not been verified yet." - "No
solution was found within the current search budget."

Do not silently move vehicles to unexpected positions. If snapping is
used, preview the target position and clearly indicate invalid
placement.

### Creator UX

On mobile: - Keep the board central and large. - Use a compact vehicle
toolbox. - Avoid tiny drag handles. - Provide tap-to-select and
tap-to-place as an alternative to dragging. - Keep validation and export
actions reachable without covering the board. - Use bottom sheets or
drawers for secondary settings.

------------------------------------------------------------------------

## 10. JSON Import, Export, and Sharing

Sharing maps must work without a server.

### Export

-   Export one level as a `.json` file.
-   Include `schemaVersion`.
-   Include only level data and safe metadata; never include runtime
    state, code, scripts, or executable content.
-   Generate a readable, formatted JSON file.
-   Use a safe filename derived from the title and a stable ID.
-   Provide a "Copy JSON" option where supported.
-   Use the Web Share API when available, with a file-sharing fallback
    where supported.
-   If native sharing is unavailable, provide a download and clear
    instructions to send the file to a friend.

### Import

-   Accept a `.json` file through a file input.
-   Optionally support paste JSON.
-   Parse as plain JSON.
-   Validate using Zod.
-   Enforce file-size and schema limits.
-   Reject malformed, unsupported, or unsafe data.
-   Run structural validation and solver verification.
-   Show a preview and validation summary before saving.
-   Never overwrite an existing map silently.
-   Handle duplicate IDs by generating a new local ID while preserving
    the imported source ID as metadata if useful.

### Share flow

1.  Creator selects **Share map**.
2.  CarShift validates the map.
3.  If valid and solvable, export a JSON file.
4.  User sends the file through their preferred app.
5.  Friend opens CarShift and selects **Import map**.
6.  CarShift validates, previews, and adds the map to the friend's local
    library.

No account, backend, or online map service is required.

### Suggested JSON example

``` json
{
  "schemaVersion": 1,
  "id": "cs-custom-0001",
  "title": "First Escape",
  "description": "A short original challenge.",
  "board": {
    "rows": 6,
    "cols": 6,
    "exit": {
      "side": "right",
      "index": 2
    }
  },
  "escapeVehicleId": "escape",
  "difficulty": "easy",
  "vehicles": [
    {
      "id": "escape",
      "kind": "escape",
      "row": 2,
      "col": 0,
      "length": 2,
      "orientation": "horizontal"
    },
    {
      "id": "car-a",
      "kind": "car",
      "row": 0,
      "col": 2,
      "length": 2,
      "orientation": "vertical"
    }
  ]
}
```

This is a schema illustration, not a guaranteed solvable level. The
validator and solver must approve every imported map.

------------------------------------------------------------------------

## 11. Persistence and Data Ownership

The game runs entirely from browser storage and needs no backend. An
optional cloud copy (section 28) is merged in only after a player signs in.
Use browser storage deliberately and document exactly what is stored where.

### Storage strategy

Use: - **IndexedDB** for user-created maps and larger structured local
collections. - **localStorage** for small settings and lightweight
progress metadata. - **Static JSON files bundled with the app** for
built-in level packs. - **Downloadable JSON files** for sharing and
backups.

Do not use localStorage as a database for an unlimited map library. Do
not store Three.js objects, textures, audio buffers, GSAP timelines, or
large binary assets in localStorage.

### Proposed local data

  -----------------------------------------------------------------------
  Data                    Storage                 Notes
  ----------------------- ----------------------- -----------------------
  Built-in level packs    Static JSON in          Read-only app content
                          `public/levels` or      
                          imported TS/JSON data   

  Current level progress  localStorage or         Store completion and
                          IndexedDB               best metrics

  User-created maps       IndexedDB               Full level JSON

  Imported maps           IndexedDB               Validated level JSON
                                                  and import metadata

  User settings           localStorage            Sound, language,
                                                  reduced motion, theme

  Active session          React state; optionally Do not persist every
                          sessionStorage          animation frame

  Sound files             Static assets           Generated before build

  Generator presets       Versioned static JSON / App defaults
                          TypeScript config       
  -----------------------------------------------------------------------

Cloud copy (optional): Firebase Authentication and Firestore, only after
Google sign-in; see section 28 and `docs/cloud-sync.md`. Sync bookkeeping
(`carshift.sync-meta`) and the device safety copy (`carshift.device-backup`)
live in localStorage.

### Storage modules

Create a storage abstraction so components never access browser storage
directly.

Example API:

``` ts
interface LevelRepository {
  list(): Promise<LevelDefinition[]>;
  getById(id: string): Promise<LevelDefinition | undefined>;
  save(level: LevelDefinition): Promise<void>;
  delete(id: string): Promise<void>;
  export(levelId: string): Promise<Blob>;
  import(file: File): Promise<ImportResult>;
}

interface ProgressRepository {
  getProgress(levelId: string): Promise<LevelProgress | undefined>;
  saveProgress(progress: LevelProgress): Promise<void>;
  getAllProgress(): Promise<LevelProgress[]>;
}
```

Use IndexedDB through a small typed repository module (native IndexedDB
or a lightweight library such as `idb`). Keep storage implementation
replaceable. The optional cloud save is a replica behind
`src/services/cloud`; it does not replace these repositories.

### Reliability

-   Handle unavailable or blocked storage gracefully.
-   Catch quota errors and show a helpful message.
-   Validate persisted data when reading it.
-   Include data schema versions and migration functions.
-   Players can keep maps safe with per-map export (My Maps) and the
    optional cloud save. The bulk map backup in Settings was removed on
    2026-12-08.
-   Do not claim data is synced across devices unless the player is signed
    in to cloud save; otherwise it is local to the browser/device.
-   Explain that clearing browser data may remove local progress and
    maps.

------------------------------------------------------------------------

## 12. Internationalization: English and Hebrew

Support English and Hebrew from the beginning.

-   Default language can be English; provide a language switcher.
-   Hebrew must use correct RTL layout.
-   Use `dir="rtl"` for Hebrew and `dir="ltr"` for English at the
    application root.
-   Prefer CSS logical properties (`margin-inline-start`,
    `padding-inline-end`, etc.) over left/right-specific styles.
-   Keep game coordinates and board orientation independent of text
    direction. Do not mirror the actual puzzle grid when switching
    language.
-   Keep vehicle movement and exit direction based on game data, not
    locale.
-   External IDs, JSON keys, code, and filenames remain
    language-neutral.
-   Store translation strings in separate locale files.
-   Do not hard-code UI text inside game engine modules.
-   Check mixed-direction strings such as IDs, numbers, and keyboard
    shortcuts.

Suggested structure:

``` text
src/
  i18n/
    index.ts
    locales/
      en.json
      he.json
```

Use a lightweight translation solution or a small typed dictionary.
Avoid adding a large dependency unless required.

------------------------------------------------------------------------

## 13. UI / UX and Visual Design

### Brand direction

Brand: **CarShift**

Suggested tagline: **Think smart. Move smart.**

Create a distinct identity. Do not imitate the visual identity of
another traffic puzzle game.

Suggested visual qualities: - Friendly, modern, polished, and playful
without looking only for children. - Strong contrast between board,
vehicles, and target/escape vehicle. - Rounded but restrained shapes. -
Clear vehicle silhouettes from directly above. - Subtle shadows and
highlights for depth, without a tilted 3D look. - Calm backgrounds that
keep attention on the puzzle. - Distinct colors for vehicle categories,
with the escape vehicle visually prominent. - Do not rely on color alone
to communicate state; also use outlines, icons, or patterns.

### Main screens

1.  **Home**
    -   Continue playing.
    -   Choose difficulty.
    -   Daily / featured challenge (can be locally selected in the
        initial version; do not imply a live daily service).
    -   Map Creator.
    -   My Maps.
    -   Settings.
2.  **Level selection**
    -   Difficulty categories.
    -   Level cards with completion state.
    -   Progress indicator.
    -   Clear locked/unlocked rules if progression gating is used.
3.  **Gameplay**
    -   Board as the main focus.
    -   Exit indicator.
    -   Move counter.
    -   Undo, redo, restart, hint.
    -   Level title and difficulty.
    -   Completion overlay.
4.  **Level completion**
    -   Positive, concise feedback.
    -   Move count and optional optimal comparison.
    -   Next level.
    -   Replay.
    -   Return to level list.
5.  **Map Creator**
    -   Board editor.
    -   Vehicle toolbox.
    -   Exit settings.
    -   Validation and solver panel.
    -   Save / export / share.
6.  **My Maps**
    -   Created maps.
    -   Imported maps.
    -   Search / filter.
    -   Edit, play, duplicate, export, delete.
7.  **Settings**
    -   Language.
    -   Sound / volume.
    -   Reduced motion.
    -   High contrast.
    -   Haptics toggle if supported.
    -   Cloud save (sign in, sync, sign out, delete account). The bulk
        map backup / restore was removed on 2026-12-08.

### Mobile layout

-   Portrait mode is the primary target.
-   Board should fit within the visible viewport without requiring page
    scrolling during gameplay on common phone sizes.
-   Use `100dvh` carefully and account for safe-area insets.
-   Keep primary actions reachable by thumb.
-   Use minimum 44×44 CSS-pixel touch targets where practical.
-   Avoid hover-only interactions.
-   Prevent accidental page scrolling while dragging a vehicle on the
    board, without blocking normal page scrolling elsewhere.
-   Support landscape as a secondary layout.
-   On narrow devices, place controls in a bottom action bar or compact
    panel.
-   Use responsive board sizing based on available width and height; do
    not hard-code one phone resolution.

### Responsive testing

Test at minimum: - 320px wide small phone. - 360px and 390px common
phone widths. - 430px large phone. - 768px tablet portrait. - 1024px
tablet landscape. - Desktop wide viewport.

------------------------------------------------------------------------

## 14. Three.js Rendering Architecture

Keep Three.js isolated from React UI and puzzle rules.

Suggested responsibilities: - `BoardScene`: create and dispose the
Three.js scene. - `BoardRenderer`: render board cells, exit, and vehicle
visuals. - `VehicleMeshFactory`: create top-down vehicle visuals by kind
and color. - `PointerController`: translate pointer input into grid
selection and drag intent. - `GridMapper`: convert between screen
coordinates and board cells. - `RenderStateAdapter`: map engine state to
render positions. - `AnimationController`: coordinate GSAP movement with
rendering.

### Rendering rules

-   Orthographic camera directly above the board.
-   No perspective or camera orbit.
-   Fixed board orientation.
-   Board grid and vehicles must align exactly to logical cells.
-   Use responsive renderer sizing and update camera bounds on resize.
-   Set an appropriate pixel ratio cap to avoid excessive GPU load on
    mobile.
-   Dispose geometries, materials, textures, renderers, and listeners
    when scenes unmount.
-   Avoid creating a new renderer on every React render.
-   Avoid React state updates on every animation frame.
-   Keep rendering performance stable on mid-range mobile devices.

### Input and animation flow

1.  Pointer event begins on a vehicle.
2.  Pointer controller determines the selected vehicle and allowed axis.
3.  Drag preview computes a candidate grid destination.
4.  Engine validates the proposed move.
5.  UI displays valid/invalid feedback.
6.  On release, engine applies a valid move.
7.  GSAP animates the visual vehicle to the committed position.
8.  Sound plays after a successful committed move.
9.  React state updates from the new engine state.

The engine state is authoritative. If animation is interrupted, the
renderer must resynchronize to the engine state.

Use GSAP timelines for: - Vehicle sliding and snapping. - Selection
emphasis. - Level-completion celebration. - Hint highlighting. - Screen
transitions and panels.

Respect `prefers-reduced-motion` and the in-app reduced-motion setting.
Provide a reduced or instant transition mode.

------------------------------------------------------------------------

## 15. Sound System

Create a centralized sound service.

Suggested API:

``` ts
type SoundName =
  | "vehicle-slide"
  | "vehicle-snap"
  | "move-invalid"
  | "level-complete"
  | "ui-click"
  | "hint";

interface SoundService {
  unlock(): Promise<void>;
  play(name: SoundName, options?: { volume?: number }): void;
  setMuted(muted: boolean): void;
  setVolume(volume: number): void;
  dispose(): void;
}
```

-   Generate original assets with Python scripts in `tools/audio/`.
-   Store final browser-ready audio files under `public/audio/`.
-   Store the generation script and any generation settings alongside
    the assets.
-   Keep sound playback optional and non-blocking.
-   Avoid overlapping repeated slide sounds excessively; throttle or
    reuse audio nodes responsibly.
-   Handle missing audio assets gracefully.
-   Provide a silent fallback if audio cannot initialize.

Python scripts should be deterministic where possible and include
comments describing the sound-generation parameters. Do not require
Python at runtime.

------------------------------------------------------------------------

## 16. Suggested Project Structure

Use a feature-oriented structure with clear ownership. Adjust only when
implementation demonstrates a real need.

``` text
carshift/
├── CLAUDE.md
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── index.html
├── public/
│   ├── icons/
│   ├── audio/
│   └── levels/
│       ├── starter/
│       ├── easy/
│       ├── medium/
│       ├── hard/
│       ├── expert/
│       └── challenge/
├── tools/
│   └── audio/
│       ├── generate_sounds.py
│       ├── requirements.txt
│       └── README.md
├── scripts/
│   ├── validate-levels.ts
│   └── generate-level-pack.ts
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   └── providers/
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   └── feedback/
│   ├── features/
│   │   ├── home/
│   │   ├── gameplay/
│   │   ├── level-select/
│   │   ├── map-creator/
│   │   ├── my-maps/
│   │   ├── sharing/
│   │   └── settings/
│   ├── game/
│   │   ├── engine/
│   │   │   ├── types.ts
│   │   │   ├── validation.ts
│   │   │   ├── occupancy.ts
│   │   │   ├── moves.ts
│   │   │   ├── state.ts
│   │   │   └── win-condition.ts
│   │   ├── solver/
│   │   │   ├── solver.ts
│   │   │   ├── state-key.ts
│   │   │   ├── solution-replay.ts
│   │   │   └── difficulty.ts
│   │   ├── generator/
│   │   │   ├── generator.ts
│   │   │   ├── constraints.ts
│   │   │   ├── strategies/
│   │   │   ├── deduplication.ts
│   │   │   └── presets.ts
│   │   └── rendering/
│   │       ├── BoardScene.ts
│   │       ├── BoardRenderer.ts
│   │       ├── VehicleMeshFactory.ts
│   │       ├── GridMapper.ts
│   │       ├── PointerController.ts
│   │       └── AnimationController.ts
│   ├── data/
│   │   ├── built-in-levels/
│   │   └── level-packs.ts
│   ├── storage/
│   │   ├── indexed-db.ts
│   │   ├── level-repository.ts
│   │   ├── progress-repository.ts
│   │   ├── settings-repository.ts
│   │   └── migrations/
│   ├── services/
│   │   ├── audio/
│   │   ├── import-export/
│   │   └── sharing/
│   ├── i18n/
│   │   ├── index.ts
│   │   └── locales/
│   │       ├── en.json
│   │       └── he.json
│   ├── hooks/
│   ├── styles/
│   ├── types/
│   ├── utils/
│   └── main.tsx
├── tests/
│   ├── engine/
│   ├── solver/
│   ├── generator/
│   ├── import-export/
│   └── e2e/
└── docs/
    ├── architecture.md
    ├── level-format.md
    ├── generator.md
    └── decisions/
```

### Folder ownership rules

-   `src/game/engine`: pure puzzle rules and state transitions only.
-   `src/game/solver`: search, solution reconstruction, and difficulty
    metrics.
-   `src/game/generator`: candidate creation and quality filtering.
-   `src/game/rendering`: Three.js and pointer-to-grid interaction only.
-   `src/features`: user-facing screens and feature composition.
-   `src/storage`: all browser persistence.
-   `src/services`: audio, sharing, and import/export integrations.
-   `src/data`: bundled read-only level packs.
-   `tools`: developer-only Python utilities and asset-generation
    scripts.
-   `tests`: automated tests organized by domain.

Do not place all application logic in `App.tsx`. Do not put solver or
movement logic inside React components.

------------------------------------------------------------------------

## 17. State Management

Start with React state and context for small global concerns. Add a
state library only if real complexity requires it.

Suggested separation: - Gameplay session state: active level, positions,
move history, completion. - UI state: active screen, open dialogs,
selected vehicle, panels. - Settings state: language, sound, reduced
motion, contrast. - Persistence state: loading/saving status and storage
errors.

Avoid duplicating the same game state in React and Three.js.
React/engine state is authoritative; Three.js is a visual projection.

Use immutable updates. Keep undo/redo history in a dedicated gameplay
session controller or reducer.

------------------------------------------------------------------------

## 18. Accessibility and Inclusive Design

-   All controls must have accessible names.
-   Provide keyboard support for gameplay and editor actions.
-   Maintain visible focus indicators.
-   Ensure sufficient color contrast.
-   Never rely on color alone to identify the escape vehicle or move
    validity.
-   Respect browser and in-app reduced-motion preferences.
-   Support text scaling without clipping critical controls.
-   Use clear, concise instructions.
-   Provide sound controls and do not make sound essential to
    understanding the game.
-   Avoid rapid flashing, intense screen shake, or disorienting camera
    effects.
-   Ensure touch targets are comfortably sized.

------------------------------------------------------------------------

## 19. Performance and Quality

Performance targets: - Smooth interactions on common mid-range mobile
devices. - Avoid long main-thread solver or generator tasks. - Use Web
Workers for expensive batch generation or solving when needed. - Limit
device pixel ratio for Three.js rendering. - Avoid unnecessary React
re-renders. - Dispose of Three.js resources and GSAP timelines. -
Lazy-load nonessential screens and tools if bundle size grows. - Keep
audio files small.

Quality gates: - `npm run typecheck` passes. - `npm run lint` passes. -
`npm run test` passes. - `npm run build` passes. - Critical Playwright
flows pass on mobile viewport. - Every built-in level validates and has
a verified solution. - Import/export round-trip tests pass. - Hebrew RTL
layout is checked manually and automatically where possible.

------------------------------------------------------------------------

## 20. Testing Strategy

### Engine tests

Test: - Horizontal and vertical movement. - Forward and backward
movement. - Multi-cell movement. - Blocked movement. - Board
boundaries. - Vehicle overlap. - Exit alignment. - Solved and unsolved
states. - Immutability. - Undo/redo state restoration.

### Solver tests

Test: - Known solvable test fixtures. - Known unsolvable fixtures. -
Shortest path on small fixtures where expected paths are known. -
State-key uniqueness and canonicalization. - Solution replay. - Search
budget and timeout behavior. - Cancellation if supported.

### Generator tests

Test: - Seed reproducibility. - Validity of every generated candidate. -
Solver verification. - Difficulty target filtering. - Duplicate
rejection. - Generation budget behavior. - No infinite loops.

### Import/export tests

Test: - Valid JSON import. - Invalid JSON. - Unsupported schema
version. - Oversized file. - Duplicate IDs. - Invalid coordinates. -
Overlapping vehicles. - Unsolvable map. - Export/import round trip. -
Malicious strings are displayed as text and never executed.

### UI / E2E tests

Test: - Start a level and move a vehicle by touch/pointer. - Undo, redo,
restart, and hint. - Complete a level. - Create and save a map. -
Validate and solve a map. - Export and re-import a map. - Switch
English/Hebrew and verify directionality. - Sound toggle and
reduced-motion settings. - Mobile layout without accidental page
scrolling during board drag.

------------------------------------------------------------------------

## 21. Privacy and Security

By default CarShift does not collect personal information or send
gameplay data to a server. The only exception is the optional Google cloud
save (section 28): a player who signs in sends their own save to their
private space in Firebase.

-   No accounts unless the player chooses cloud save. Sign-in is optional,
    for ages 13 and over, and the app stores only the Google account id.
    Settings shows the player's own Google name and photo while signed in
    (read at runtime, never stored); the email is never read.
-   No analytics SDK unless explicitly approved later.
-   The owner can view signed-in players' progress, achievements and hints in an owner-only admin
    page, listed by account id only (owner decision 2026-12-10). Players who never sign in are not
    visible, and no analytics or anonymous tracking exists or may be added without asking. The
    privacy page says this.
-   No external map upload or remote level service. Cloud save is private
    to the player and never shared.
-   Imported JSON is untrusted input.
-   Validate types, ranges, lengths, and file size.
-   Never execute imported strings.
-   Render user-provided text as text, not HTML.
-   Do not include secrets or API keys in the frontend. The Firebase web
    settings are not secrets (they only identify the project); access is
    protected by sign-in and the Firestore rules.
-   Clearly explain local-only storage and backup limitations, and what
    cloud save stores (the privacy page).

------------------------------------------------------------------------

## 22. Development Phases

Build in small, verifiable phases. Do not attempt the full feature set
in one giant implementation.

### Phase 1 --- Foundation

-   Initialize Vite + React + TypeScript.
-   Configure Tailwind.
-   Add strict TypeScript settings and linting.
-   Set up test infrastructure.
-   Establish app shell, routing, design tokens, and English/Hebrew
    direction handling.
-   Add a concise README with setup commands.

**Acceptance:** app runs, builds, typechecks, and displays responsive
shell in both languages.

### Phase 2 --- Pure Game Engine

-   Define level and state types.
-   Implement validation, occupancy grid, legal moves, state
    transitions, and win condition.
-   Add unit tests and hand-authored test fixtures.

**Acceptance:** engine works independently of React and Three.js; all
rules are tested.

### Phase 3 --- Solver

-   Implement BFS shortest-path solver.
-   Add canonical state keys, visited-state tracking, solution
    reconstruction, replay verification, and limits.
-   Add difficulty metrics.

**Acceptance:** known fixtures solve correctly; generated solution can
be replayed through the engine.

### Phase 4 --- First Playable Game

-   Add Three.js top-down board.
-   Render vehicles and exit.
-   Add touch and mouse interaction.
-   Integrate GSAP movement.
-   Add undo, redo, restart, and completion feedback.
-   Add a small original starter level pack.

**Acceptance:** a user can play and complete a level on a phone and
desktop.

### Phase 5 --- Persistence and Progress

-   Add IndexedDB repository.
-   Add local progress and settings.
-   Add migrations and storage error handling.
-   Add backup/export of user-created maps.

**Acceptance:** progress and custom maps survive reloads in the same
browser.

### Phase 6 --- Map Creator

-   Add editor tools and placement validation.
-   Add solver panel and difficulty metrics.
-   Add local save, duplicate, and preview.

**Acceptance:** a user can create a valid map, solve it, and save it
locally.

### Phase 7 --- Generator

-   Add seeded candidate generation.
-   Add solver-guided filtering, difficulty classification, and
    deduplication.
-   Add batch generation with progress and cancellation.

**Acceptance:** generator returns only verified levels within a
configured budget.

### Phase 8 --- JSON Sharing

-   Add export, import, preview, and validation.
-   Add Web Share API where supported and download fallback.
-   Add round-trip tests.

**Acceptance:** two users can exchange a map file and play the same
level without a server.

### Phase 9 --- Audio and Polish

-   Generate original sounds with Python.
-   Add sound service and settings.
-   Polish transitions, responsive layouts, accessibility, and
    performance.
-   Add E2E coverage for critical flows.

**Acceptance:** quality gates pass and the experience feels coherent on
mobile.

------------------------------------------------------------------------

## 23. Claude Code Working Instructions

When working in this repository:

1.  Read this file before making architectural decisions.
2.  Inspect the existing codebase before creating or changing files.
3.  Do not overwrite working code without understanding its purpose.
4.  Work in small phases and explain the scope of each change.
5.  Prefer simple, maintainable solutions over premature abstraction.
6.  Keep strict TypeScript types; avoid `any`. If unavoidable, explain
    and isolate it.
7.  Keep the game engine pure and independent of UI/rendering.
8.  Keep all persistence behind repository/service modules.
9.  Validate imported and persisted data at runtime.
10. Write tests alongside engine, solver, generator, and import/export
    functionality.
11. Do not claim a level is solvable unless the solver verifies it.
12. Do not block the main UI thread with large generation or solver
    jobs.
13. Respect mobile-first, RTL, accessibility, and reduced-motion
    requirements.
14. Do not add a backend, database, authentication, or remote service
    beyond the optional Firebase cloud save (section 28), the friend-hint
    functions (section 7), the admin function, and the Play together server
    on Railway (section 30). Ask before adding anything else.
15. Do not add dependencies without a clear reason; explain meaningful
    additions.
16. Do not copy proprietary game levels, assets, branding, or UI.
17. Keep README and relevant docs updated when architecture or commands
    change.
18. Run typecheck, tests, lint, and build after meaningful changes;
    report any checks not run.
19. Never silently change the level JSON schema. Add a migration and
    update documentation.
20. Ask before introducing a product-level behavior that conflicts with
    this brief.

### Definition of done for a feature

A feature is complete only when: - Its behavior matches the
requirements. - It works at mobile and desktop breakpoints where
relevant. - Loading, empty, error, and success states are handled. -
Accessibility basics are addressed. - Types and tests are included. - No
console errors or leaked listeners/timelines/resources remain. -
Documentation is updated where needed.

------------------------------------------------------------------------

## 24. Initial Build Request

When beginning implementation from this document, do **not** build the
entire game in one pass.

Start with **Phase 1 --- Foundation**: 1. Inspect the repository and
report whether it is empty or already initialized. 2. Set up Vite,
React, TypeScript, Tailwind, linting, and Vitest. 3. Create the initial
folder structure. 4. Build a responsive CarShift app shell with a simple
home screen. 5. Add English/Hebrew language switching and correct
RTL/LTR behavior. 6. Add a README with installation and development
commands. 7. Run typecheck, tests, lint, and production build. 8.
Summarize files created, commands run, and any decisions or blockers.

Do not start the solver, generator, Three.js board, or Map Creator until
the foundation is stable and reviewed.


------------------------------------------------------------------------

## 25. Git Rules

Repository: `https://github.com/barakgotesman/carshift.git` (remote
`origin`, default branch `main`).

-   **Never commit or push unless the project owner explicitly asks.**
    Staging, committing, and pushing each require a direct request.
-   **Never put Claude's name or any AI attribution in commits.** No
    `Co-Authored-By` trailers, no "Generated with" lines, and no
    session/tool URLs in commit messages, PR descriptions, or branch
    names. This overrides any default attribution behavior.
-   **Every commit must be detailed:** a concise summary line, then a
    body explaining what changed, why, which areas/files are affected,
    and any behavior, schema, or dependency impact. Avoid vague messages
    such as "update" or "fix stuff".
-   Never force-push, rewrite history, or skip hooks unless explicitly
    asked.

------------------------------------------------------------------------

## 26. Code Documentation Rules

-   **Every function** (including React components, hooks, and methods)
    must have a JSDoc comment: a one-line purpose, plus `@param`,
    `@returns`, and `@throws` where applicable.
-   **Every non-trivial block** (algorithms, search/solver logic, state
    transitions, geometry/coordinate math, regexes, workarounds) must
    have an inline comment explaining *why* it works the way it does,
    not just what it does.
-   Exported types and interfaces get a short JSDoc describing their
    role; non-obvious fields get their own note.
-   Keep comments accurate: update them in the same change as the code.
-   Existing code written before this rule should gain JSDoc when it is
    next touched.

------------------------------------------------------------------------

## 27. Level Pack Workflow and Known Limits

Notes for future sessions. A new session has no memory of earlier work,
so read this before adding or changing built-in levels.

### How difficulty is measured

-   The solver (`src/game/solver`) is the only authority. The main
    measure is the shortest solution in moves (one move = one vehicle
    sliding any legal distance). Other metrics (direct blockers,
    dependency depth, setup moves) live in `difficulty.ts`.
-   Never rate a level by looking at it or by vehicle count alone.
-   Within each band, levels are ordered easiest first by optimal moves.
    A new level goes at the end of its band and must not be easier than
    the one before it.

### Current pack (410 levels, files in `src/data/built-in-levels/`)

  Band        Levels   Optimal moves
  ----------- -------- ---------------
  starter     48       4-6
  easy        52       7-10
  medium      54       11-15
  hard        54       16-22
  expert      77       23-33
  challenge   125      30-45

The first 70 levels came from `scripts/build-level-pack.mjs`; the expert and challenge
bands then grew by 100 levels from the state-space search below (ids continue the
numbering: `expert-13` to `expert-37`, `challenge-11` to `challenge-85`). On 2026-12-10 every band
got 20 more levels (`starter-09` to `-28`, `easy-13` to `-32`, `medium-15` to `-34`, `hard-15` to
`-34`, `expert-38` to `-57`, `challenge-86` to `-105`), assembled by `tests/levels/assemble.levels.ts`.
On 2026-12-17 every band got another 20 (`starter-29` to `-48`, `easy-33` to `-52`, `medium-35` to `-54`,
`hard-35` to `-54`, `expert-58` to `-77`, `challenge-106` to `-125`). **The 10th and 20th level of each of those new waves
have rocks and broken cars** (`obstacles`, see section 5 and `docs/decisions/0008-level-obstacles.md`): `starter-38`/`-48`,
`easy-42`/`-52`, `medium-44`/`-54`, `hard-44`/`-54`, `expert-67`/`-77`, `challenge-115`/`-125`. Nothing marks them in the
app; they are ordinary levels in the normal order. They come from `blk-*.json` candidates (run `build.levels.ts` with
`ROCKS_MIN/MAX` and `WRECKS_MIN/MAX`, `OUT=blk`), and `assemble.levels.ts` puts them in `SPECIAL_SLOTS`. Their move count must
sit inside the band's range, between their neighbours; the app's classifier may rate a special level one band away
(`SPECIAL_CLASSIFIER_TOLERANCE`), because blocks shrink the search space and the cut-offs were fitted to plain boards.
Each new wave is appended after the old levels and is itself ordered easiest first, so a band's
difficulty restarts at its low end where the new wave begins (a band cannot keep climbing: starter
tops out at 6 moves and the old challenge levels already reach 45). Existing ids never change,
because progress is saved by level id.

### Adding harder levels (state-space search, fast)

The old hill-climbing search plateaued at 34 moves. The current method maps EVERY reachable board
of a layout with the fast explorer (`exploreStateSpace`) and labels each with its exact distance
to a solved board, so the deepest boards of a layout are known hardest puzzles with an exact
minimum move count. A hill climb edits layouts to find components with deeper boards. In a
few minutes it reached 45 moves.

1.  Find the current ceiling: read the table above (or run `tests/levels/report.levels.ts`).
2.  For shallow bands (below about 31 moves) add `RANDOM=1 RECORD_MIN=4 RECORD_MAX=30 OUT=low` (and
    `VEH_MIN`/`VEH_MAX` for the vehicle count): random layouts find these quickly and the assembler
    reads both `new-*.json` and `low-*.json`. It also requires the in-app classifier to agree with the
    band. Search, several processes in parallel (each about 8 minutes is plenty):
    `SEED=1 SECONDS=480 npx vitest run -c vitest.levels.config.ts tests/levels/build.levels.ts`
    Results go to the git-ignored `tmp-levels/`. Do not run the full test suite at the same time.
3.  Assemble: edit the targets at the top of `tests/levels/assemble.levels.ts` (`EXPERT`,
    `CHALLENGE`: how many new levels and from which move counts), reset the band files
    (`git checkout src/data/built-in-levels/expert.ts src/data/built-in-levels/challenge.ts`) and run
    `npx vitest run -c vitest.levels.config.ts tests/levels/assemble.levels.ts`. It de-duplicates,
    re-verifies each level with the real solver after rotating it onto another exit side, keeps
    searches under 150k states (in-game hints use a 200k budget), draws round-robin across move
    counts and appends the new levels easiest first. New levels must not be easier than the band's
    last existing level.
4.  Check the result with `tests/levels/report.levels.ts` (writes `tmp-levels/report.txt`).
5.  Rebuild the goldens (`npm run test:goldens`, about 4 minutes) and run the full suite.

### Known limits

-   The old `scripts/search-levels.mjs` hill climb plateaued at 34 moves; use the state-space
    search above instead. The 6x6 board can hold harder puzzles than 45 moves (the known hardest
    needs 51), but the search has not found them yet: more seeds, longer runs and a cap above
    250k boards per layout are the next levers.
-   The search script has its own copy of the move rules. The test-suite
    is what proves a level works in the real engine.
-   The solver tests are slow (about 3 minutes for the full suite) and
    flake on timeouts if the CPU is busy. Do not run level searches while
    running the full test suite, and rerun a single failing test alone
    before assuming it is broken.

### Interaction rules learned the hard way

-   The engine, not the renderer, decides positions. Any animation that
    moves a vehicle (nudge, drag, hint) must start from and return to the
    engine cell (`rest` in `BoardRenderer`), never from a mid-slide value.
    Starting from the drawn position left cars stuck half a cell off the
    grid.
-   Blocked ends are a hard stop: no overshoot, so a vehicle never
    visually overlaps the one blocking it.
-   A drag that ends without a pointer-up (button released outside the
    window) must end the gesture. Never let a drag continue with no
    button pressed.
-   When a bug is reported from a screenshot, reproduce it in the running
    app (Claude in Chrome) before declaring it fixed, and ask for a hard
    refresh: a live dev tab can keep running old drag code.
-   Edit source files with the Edit tool or a script file. Inline
    multi-heredoc shell commands have hung the shell. In Python, open
    files with `encoding="utf-8"`: the Windows default corrupted a
    non-ASCII character and broke the build once.

### Solver references and goldens

-   The solver and the generator's state-space explorer are optimised (compact arrays, numeric keys).
    The original, simple versions are kept as references in `tests/solver/reference-solver.ts` and
    `tests/generator/reference-walk.ts`. Never delete them, and never change the solver's answers:
    same solution, same counters, same chosen boards for the same seed.
-   The references are slow, so their answers are recorded once in `tests/goldens/goldens.json`
    (every bundled level, a few cut-short searches, and several `pickStateByDistance` cases). The
    equivalence tests compare against that file; a small live check keeps the references exercised.
-   After changing a built-in level or a reference, rebuild with `npm run test:goldens` (about two
    minutes) and commit the new `goldens.json`. A stale golden fails with a message saying so.
-   To see where test time goes: `npx vitest run --reporter=json --outputFile=perf.json`, then
    `node scripts/test-timings.cjs perf.json`. See `docs/solver-and-test-speed-plan.md`.
-   `npm run test:fast` runs only the quick unit tests (a few seconds) for use while editing. The
    quality gates still require the full `npm run test` before committing.
-   Keep the suite fast: tests that render many level pictures stub `BoardThumb` (the real one is
    tested in `tests/level-select/board-thumb.test.tsx`), the gameplay page test stubs the 3D
    modules (jsdom has no WebGL), and pure-logic test files start with
    `// @vitest-environment node`. If a test file is slow, time it with
    `scripts/test-timings.cjs` before changing it.

### Difficulty classification and calibration

-   `DEFAULT_DIFFICULTY_CONFIG` (`src/game/solver/difficulty.ts`) holds the cut-off scores. They were
    fitted to the first 170 bundled levels: starter below 34, easy below 51, medium below 63, hard
    below 88, expert below 108, otherwise challenge. 85% of bundled levels land in exactly their
    authored band and all of them within one band (expert and challenge genuinely overlap at 30-33
    moves). The old thresholds were far off (nearly every level scored "expert").
-   After adding levels or changing the score weights, recalibrate:
    `npx vitest run -c vitest.levels.config.ts tests/levels/calibrate.levels.ts` writes
    `tmp-levels/calibrate.txt` (score per band plus one CSV row per level) so the cut-offs can be
    refitted. Do not hand-tune the numbers without that data.
-   The in-app generator presets (`src/game/generator/presets.ts`) follow the pack: starter 3-6
    moves, easy 7-10, medium 11-15, hard 16-22, expert 23-33. Random construction cannot reach
    challenge depth (7,478 attempts in two minutes found none), so the challenge preset also accepts
    expert results, labelled by what was measured. Real challenge levels come from the offline
    state-space search above. Measure generation speed with `tests/levels/generator-probe.levels.ts`.


------------------------------------------------------------------------

## 28. Optional Cloud Save (Google account)

Owner decision 2026-12-08. Design and reasoning: `docs/cloud-sync-plan.md`.
How it works and how to run it: `docs/cloud-sync.md`. Decision record:
`docs/decisions/0003-optional-cloud-save.md`. Read these before changing
anything under `src/services/cloud`.

### Rules

-   **Optional and local-first.** The game must work fully with no account,
    no network, and in a build without Firebase settings. localStorage and
    IndexedDB stay the source of truth; the cloud is a replica that is
    merged in. Game code never reads the cloud directly.
-   **Never lose data.** Merging keeps the better or newer value. When this
    device and the cloud hold different progress the player chooses (use
    cloud, combine, keep this device, cancel); never merge silently, and back
    up whatever is replaced first (7 days on the device, 30 days in the cloud).
-   **Firebase only behind the interfaces.** Only `firebase-backend.ts` and
    `firestore-store.ts` import Firebase, and they are loaded only through the
    dynamic `import()` in `load-backend.ts`. Everything else uses `CloudStore`
    and `CloudAuth`, so the engine is tested with `tests/helpers/fake-cloud.ts`.
-   **Merge rules are pure** (`merge.ts`) and symmetrical. Change them only
    with tests; a deliberately broken safety rule must make a test fail.
-   **Personal data.** Store and use only the Google account id. The Google
    name, photo and registration date may be shown to the signed-in player in
    Settings and the personal area (`#/me`) (owner
    decision 2026-12-08), read at runtime from the sign-in and held in memory
    only: never write them to localStorage, IndexedDB or Firestore. Never read
    or show the email. Sign-in is for ages 13 and over.
-   **Account id in the personal area.** `#/me` shows the player their own account id (muted, with a
    tooltip that it is for support). It comes from the sign-in at runtime and is not stored by the
    browser beyond the cloud save itself.
-   **Admin panel.** Reads players, plus one action (`set-hints`: writes only the `hints` field of
    an existing `sync/state`, count 0 to `MAX_HINTS`, never creates a document; ADR 0007). Gated on the server (`api/_lib/admin-core.ts`): a verified,
    non-revoked sign-in token whose uid is in `ADMIN_UIDS` (Vercel Production, comma separated,
    never a `VITE_` variable). Every refusal is the same 403 and the page then shows "not found".
    It never reads or returns emails. Firestore rules stay closed to clients; the function uses
    admin access. Tests: `tests/admin-core.test.ts`, `tests/admin-stats.test.ts`.
-   **Untrusted cloud data.** Validate everything read back with the Zod
    schemas in `snapshot.ts` and `validateLevel`. A damaged `sync/state`
    document is an error, never "empty".
-   **No schema changes without a migration.** Cloud save added no changes to
    the existing storage formats; its bookkeeping lives under
    `carshift.sync-meta` and `carshift.device-backup`.
-   **Security rules** (`firestore.rules`) let a player touch only
    `users/{their uid}/...`. Redeploy them with `firebase deploy --only
    firestore` after changing them.

### Where things are

-   `src/services/cloud`: merge, snapshot, save-summary, sync-engine,
    cloud-store (interfaces), local-save, firebase-backend, firestore-store,
    firebase-errors, map-plan, load-backend, cloud-config.
-   `src/storage`: change-events, sync-meta-repository,
    device-backup-repository (repositories announce their writes through
    change-events, which is how sync knows something changed).
-   `src/app/providers/CloudSyncProvider.tsx`, `src/hooks/useCloudSync.ts`.
-   UI: `src/features/settings/CloudSavePanel.tsx`, `src/features/cloud/*`,
    `src/features/privacy/PrivacyPage.tsx`, `src/components/common/ModalDialog.tsx`.
-   Tests: `tests/cloud`.

### Setup and operations

-   Firebase project `carshift-game`, Firestore in `europe-west1` (cannot be
    changed). Web settings go in `VITE_FIREBASE_*` (see `.env.example`): in
    `.env.local` (git-ignored) locally, and in the Vercel Production variables
    for the live site (redeploy after changing them). Vitest does not read
    `.env.local`, so tests always run with cloud save unavailable.
-   Manual console steps: enable the Google provider (done through
    `firebase deploy --only auth`), check Authorized domains (`localhost`,
    `carshift-roan.vercel.app`), and optionally set up App Check. Status of each
    is tracked at the top of `docs/cloud-sync-plan.md`.
-   Old safety copies (30 days) are deleted by the app, not by a Firestore TTL
    policy: TTL needs billing turned on for the project, which is an owner
    decision. `deleteExpiredBackups` runs once per session after the first
    successful sync. If billing is ever enabled, a TTL policy on
    `backups.expiresAt` would make it automatic for players who never sign in.
-   Local development and production currently share one Firebase project.

### Known limits

-   Two devices editing the same map between syncs keep only the newer edit;
    device clocks decide settings and hint conflicts.
-   The 30 day cloud safety copy has no in-app restore screen yet.
-   The Firestore store and the rules are not yet tested against a real or
    emulated database; the plan lists the two-browser test and emulator tests.

### Gotchas learned

-   Tailwind `max-*` variants (for example `max-sm:hidden`) are not generated
    in this project because the custom raw `tall` screen breaks them. Write
    styles mobile-first with `sm:` and `lg:` overrides instead.
-   `tsconfig` has `erasableSyntaxOnly`: no constructor parameter properties.
-   Vercel Production variables are "sensitive" (write-only) by default; the
    Firebase settings are public identifiers, so add them with
    `--no-sensitive` so they can be checked.
-   `firebase init` only writes `firebase.json`; Authentication and Firestore
    are applied by `firebase deploy` (the Firebase MCP tool `firebase_deploy`
    with `only: auth` or `firestore`).

------------------------------------------------------------------------

## 29. Achievements and Ordered Progression

Owner decisions 2026-12-10. Decision record: `docs/decisions/0005-achievements-and-ordered-progression.md`.

### Stars

-   A finished level is rated 1-3 stars from the player's best move count (`src/game/rating/stars.ts`):
    3 = the shortest solution, 2 = up to optimal + max(2, 30%), 1 = any clear. Stars are derived, never
    stored, so there is no progress or cloud schema change.
-   The level list cannot solve 290 levels, so every bundled level's shortest solution lives in the
    generated `src/data/level-optimals.ts` (`node scripts/generate-level-optimals.mjs`, read from
    `tests/goldens/goldens.json`). A test fails when it is stale. Rerun it after changing built-in levels.
-   The shortest solution is shown on the completion dialog next to the player's own moves (owner decision 2026-12-17, replacing the 2026-12-10 rule that hid it); stars still rate the run.

### Gold medal

-   Owner decision 2026-12-16. A bundled level earns gold when cleared with exactly the shortest solution and
    no hint, no undo and no restart since the level was opened (`isGoldRun` in `src/game/rating/gold.ts`). A play
    picked up from a saved session is never gold (what came before is unknown), and user-made maps never earn it.
-   Unlike stars it cannot be derived, so it is saved: an optional `gold: true` on each level in `carshift.progress`
    and in the cloud `progress` map. No version bump (an added optional field; older data reads as no medal). Once set
    it is never taken back, and the cloud merge keeps it from either side. No `firestore.rules` change is needed
    (the rules only check that `progress` is a map). Players who cleared levels earlier start without medals.
-   UI: glowing stars and a sun-coloured number on the level card, and a gold badge plus a note in the completion dialog.

### Achievements

-   About 67 achievements, defined as data in `src/game/achievements/catalog.ts` (pure, no React). Ids are
    saved, so never rename one. Adding one means a catalog entry plus `ach.<id>.name` and `ach.<id>.desc` in
    both locale files (a test checks both). Ladders (the same goal at rising levels) are listed in `LADDERS`
    and shown as one card with levels.
-   Most are derived from progress and star ratings, so players who already had progress earn them at once
    (one summary toast). Run-based ones come from the `run` event reported by the game screen
    (undos, hints, restarts, time of day); counters (`noHintRuns`, `noUndoRuns`, `friendHints`) only count
    first clears of bundled levels so replays cannot farm them.
-   Saved in `carshift.achievements` (`src/storage/achievement-repository.ts`): unlock times and counters only.
    An unlock is never taken back.
-   Cloud sync: an optional `achievements` field on `users/{uid}/sync/state`. Merge is the union of unlocks
    (earliest time wins) and the larger counter (`mergeAchievements`). **`firestore.rules` must allow the
    field before a build that writes it is live**: deploy the rules first (`firebase deploy --only firestore`).
-   UI: `#/achievements`, a toast on any screen, a list in the completion dialog, a link in the personal area.
    In Hebrew never force `dir="ltr"` around a translated "X מתוך Y" sentence; only bare numbers.

### Level access (ordered progression removed)

-   Owner decision 2026-12-19 reversed the 2026-12-10 ordered progression: every bundled level is open from the
    start and can be played in any order, because the new waves inside each band forced players back to Easy.
    `isLevelUnlocked` (`src/game/progression/unlock.ts`) now returns true for any known level; `frontierIndex`
    remains for the admin page and the level list's "up to" number. The locked-card and locked-notice UI is
    still in place but never shows.


------------------------------------------------------------------------

## 30. Play together (multiplayer)

Owner decision 2026-12-25. Decision record: `docs/decisions/0012-multiplayer.md`. How to run it:
`docs/multiplayer.md`.

### Rules

-   **Two modes.** Race (VS): same playlist, own boards, live race panel and feed. Together (co-op): one shared
    board; a held car is locked to its holder (ringed in their colour, live drag shown); undo/redo free; restart
    and hints by vote.
-   **No account.** Players type a nickname. Signed-in players get their Google first name filled in (owner
    decision 2026-12-25), editable; it reaches the room only when they join and is never stored in the browser. The server keeps nicknames, rooms and network addresses in memory
    only and logs nothing about players. Never add a database, analytics or player logging to it without asking.
-   **Never touches personal data.** Multiplayer must not change personal progress, stars, gold, achievements,
    the daily goal or personal hints. VS hints (0-7 per player) and co-op hints (0-7 shared by the team, both the host's choice; majority
    of connected players within 20 s, silence = no) are match-only.
-   **One set of rules.** The server imports the pure room rules (`src/game/multiplayer/room-core.ts`), the
    engine, `reduceSession` and the solver. Never give the server its own move logic. Room rules stay pure (clock
    and ids injected) and are changed only with tests (`tests/multiplayer`).
-   **Server is the source of truth.** The browser shows a move at once, then adopts the server's board once the
    server has answered that action (`seq`/`ackSeq`). Every message is validated with Zod on both sides.
-   **Limits:** at least 2 connected players to start, 8 players, 10-level playlists, 8 KB messages, rate limit per connection, 5 rooms and 24
    connections per address, 500 rooms, allowed origins only (`ALLOWED_ORIGINS`).
-   **Edge cases** (table in the ADR): host handover (15 s after a drop, at once on leaving), 60 s seat grace with a
    secret token in sessionStorage, idle locks released after 10 s, VS joins refused after the start, rooms lost
    on a server restart (players are told).

### Where things are

-   Shared: `src/game/multiplayer/{protocol,room-core,standings}.ts`.
-   Server: `server/{index,hub,limits}.ts`, built by `vite.server.config.ts` into `server-dist/` (git-ignored),
    typechecked by `tsconfig.server.json`, deployed with `railway.json`.
-   Browser: `src/services/multiplayer/room-client.ts`, `src/storage/multiplayer-seat-repository.ts`
    (`carshift.mp-seat`, `carshift.mp-name`), `src/features/multiplayer/*` (route `/together/:code?`).
-   Board: optional co-op props on `GameBoard` (`holds`, `onGrab`, `onDragMove`, `onRelease`,
    `showRemoteDrag`) and `BoardRenderer.setHolds`.

### Setup

-   Railway service from the GitHub repo (`railway.json`), variable `ALLOWED_ORIGINS`. Vercel Production variable
    `VITE_MULTIPLAYER_URL=wss://<railway domain>/ws` (public, add with `--no-sensitive`, then redeploy).
-   Local: `npm run dev:server` and `VITE_MULTIPLAYER_URL=ws://localhost:8787/ws npm run dev`.
