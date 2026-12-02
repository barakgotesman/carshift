# 0002 - Pictogram Plates visual direction

## Status
Accepted. Supersedes 0001 (toy diorama).

## Context
CarShift should feel like a game, not a website. The toy-diorama look was friendly but read as a styled web page (cream cards, cardboard tiles). A redesign was run through the Impeccable direction process; the roll assigned "Pictogram Plates" and it was chosen on the decision page.

## Decision
The whole app is made of enamel signage plates.

- **Ground**: night navy with one soft pool of light. Plates (`.plate`, `.plate-*`) are bolted enamel with gloss, a hairline rim and a soft shadow. Recessed `.well` panels hold counters and tickers.
- **Colour roles**: signal blue (UI), signal orange (escape vehicle and the primary action), sun yellow (lit segments, selection, hints), transit green (exit and success), paper white (board field). High contrast swaps to pure black and white.
- **Type**: Archivo Variable (weight and width axes; wide heavy caps for display) for Latin, Heebo Variable for Hebrew. Both bundled via `@fontsource-variable`; Baloo 2 and Rubik were removed.
- **Components**: `PlateKey` (push-key: cap sinks into a well), `Plate`, `LeverSwitch`, `LedMeter`, `VolumeMeter` (real range input laid over lamps), `SegmentDisplay` (seven-segment digits with unlit ghosts), `Icon` (authored butt-capped pictograms), `VehicleGlyph` and `BoardThumb` (SVG mirrors of the Three.js board, used on the title screen and as level thumbnails).
- **Board art** (Three.js, still top-down orthographic): steel rim with corner bolts, paper field with the escape lane tinted, green exit gate with chevrons. Vehicles are flat pictograms with glass cutouts, wheel stubs and a roof mark per palette slot (bar, pair, diamond, ring); the escape vehicle is orange with a roof arrow and stripes. Selection is a navy and sun-yellow ring. Palette lives in `src/game/rendering/palette.ts` (no three.js import) so UI screens can share it without loading the renderer.
- **Layout**: gameplay is one viewport tall (`.game-screen`); the board is the largest square that fits (container query units); landscape phones put the board left and HUD and controls right.

## Consequences
- Engine, solver, storage, routing and i18n behaviour are unchanged; three keys were added (`hud.level`, `hud.moves`, `hud.best`).
- Tailwind config changes need a dev-server restart.
- The old `ToyButton`, `ToySwitch`, `Panel`, `ProgressTrack` and `HeroDiorama` components are no longer used and can be deleted.
- Sound is still Phase 9; the plates' press weight is visual only for now.
