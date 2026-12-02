---
version: 1
slug: "src-app-app-tsx"
primary_target: "src/app/App.tsx"
related_targets: ["src/features","src/components","src/game/rendering","src/styles/index.css"]
---

# CarShift: whole app (Home, Levels, Gameplay, Completion, Settings)

Mode: Experience (the player is inside the game). Code-led build, no image generation available.
Audience/job: families, kids, puzzle fans on phones in portrait, evening, short sessions. Success: the mechanic is obvious on first touch and the player wants one more level.
Constraints: PRODUCT.md and CLAUDE.md. Top-down orthographic Three.js board, no mirrored grid in RTL, en/he, 44px targets, reduced motion, high contrast, no flashing, shape cues beyond colour.

## Direction contract

THESIS: CarShift is a game made of enamel signage plates. Vehicles are grid-built pictograms, numbers are seven-segment cells, and every control is a bolted plate or a recessed push-key. It refuses the rounded-card web page and the toy-felt diorama it replaces.

OWN-WORLD: Night-navy ground with a faint plate grid. Enamel plates in signal blue, signal orange (escape car and primary action), sun yellow (lit segments, hint, selection), transit green (exit, success) and paper white. The board is a pale paper-white plate in a steel rim with corner bolts. Vehicles are flat pictograms with white window cutouts, wheel stubs and a distinct roof mark per slot. Archivo at wide widths for display, Heebo for Hebrew. Plates have gloss and thickness from inset light and soft shadow, never hard offset shadows. Icons are authored butt-capped pictograms. Segment digits show unlit ghost cells.

STORY: Open the app and the title screen already shows the puzzle playing itself on a plate-board. One orange PLAY key starts it. In play, the board is the screen: the move counter is a segment display, controls are a bottom deck of keys, and clearing the exit drops a green CLEARED plate. Levels are shown as real mini-boards so the player picks a puzzle they can see.

FIRST VIEWPORT: Portrait 390x844. Home: wordmark plate top, a large live plate-board (about 60% of the width, animated), then a full-width orange PLAY key with a progress LED meter, then two half-width plates (Levels, Settings) with locked plates below. Gameplay: slim HUD plate (back key, level segment digits with difficulty pips, moves segment digits), board filling the middle, a control deck of undo, redo, restart, hint and two direction keys at the bottom within thumb reach.

FORM: Pictogram Plates, the assigned direction (position 7 of my grounded list), seed:164113b46763c92d. Raise from the seven-segment world: counters and level numbers are real segment cells with designed unlit ghosts that swap instantly.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
