# 0001 - Toy diorama visual direction

## Status
Accepted.

## Context
The first UI was a generic template look (white cards, teal block, system fonts, slate board). The product needs its own identity that suits children, families and puzzle fans, and is not derived from any existing traffic-puzzle game.

## Decision
Commit to one concept: **toy diorama**. Chunky toy cars on a felt mat inside a wooden frame, on a warm cardboard "city mat" page, with tactile pressable controls.

- **Tokens** (`src/styles/index.css`, mapped in `tailwind.config.ts`): bg cream, surface, cardboard, ink, muted, line, edge, brand (felt green), brand-ink, escape (tomato). A high-contrast set replaces them via `data-contrast="high"`.
- **Type**: Baloo 2 (Latin display) and Rubik Variable (body and Hebrew), bundled with `@fontsource` so the app stays offline-friendly.
- **Shape language**: 2px ink outlines, 14-20px radii, a 4px bottom edge (`.toy-press`) that collapses on press, dashed "stitched" panel edges.
- **Components**: `ToyButton`, `ToySwitch`, `Panel`, `ProgressTrack`, `Wordmark` in `src/components/common`.
- **Board art** (flat Three.js geometry, top-down orthographic, unchanged architecture): wooden frame, felt checkered cells, cream stitching, asphalt exit road with chevrons. Vehicles have wheels, an ink outline, gloss, glass and a roof decal.
- **Colour-blind safety**: every ordinary palette slot also gets a roof decal (none, stripe, dots, cross, ring). The escape car is tomato with twin stripes and a star. Selection is a cream ring with an ink edge.
- **Motion**: `power3.out` slide plus a short landing squash (about 0.23s total); blocked nudge, hint pulse and the completion stamp/confetti are slow and never flash. Everything is skipped or instant under reduced motion.

## Consequences
- Rules, solver, storage and routing are untouched; only markup, tokens and rendering art changed.
- The spring ease originally planned (`back.out`) was not used for slides: overshoot could briefly overlap a neighbouring vehicle on long slides. The squash gives the toy feel instead.
- Map Creator and My Maps should be built from the same components and tokens.
- Gameplay height budget is `100dvh - 26rem` for the board; checked with no scrolling at 320, 360, 390 and 430 px wide in English and Hebrew.
