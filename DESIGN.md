---
name: CarShift
description: Think smart. Move smart. A sliding-vehicle puzzle built as enamel signage plates, seven-segment counters and push-keys.
colors:
  night: "#0c1124"
  night-2: "#161e3e"
  well-black: "#060916"
  steel: "#39446d"
  paper: "#f3f0e6"
  ink: "#0c1124"
  muted: "#a0aaca"
  signal-blue: "#2663eb"
  signal-orange: "#ff5a1f"
  sun: "#ffc72c"
  transit-green: "#12b886"
  board-paper: "#ece8da"
typography:
  display:
    fontFamily: "Archivo Variable, Heebo Variable, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 900
    lineHeight: 1.04
    letterSpacing: "0em"
    fontVariation: "wdth 122"
  headline:
    fontFamily: "Archivo Variable, Heebo Variable, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "0em"
    fontVariation: "wdth 125"
  title:
    fontFamily: "Archivo Variable, Heebo Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 900
    lineHeight: 1.25
    letterSpacing: "0.025em"
    fontVariation: "wdth 118"
  body:
    fontFamily: "Archivo Variable, Heebo Variable, system-ui, Segoe UI, Roboto, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo Variable, Heebo Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "0.05em"
rounded:
  plate: "17.6px"
  key: "16px"
  well: "12.8px"
  cap: "9.6px"
  lamp: "2px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
components:
  plate-night:
    backgroundColor: "#182042"
    textColor: "{colors.paper}"
    rounded: "{rounded.plate}"
    padding: "20px"
  key-primary:
    backgroundColor: "{colors.signal-orange}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.key}"
    height: "64px"
    padding: "0 28px"
  key-secondary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.key}"
    height: "56px"
    padding: "0 16px"
  key-tile:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.key}"
    height: "60px"
  key-icon:
    backgroundColor: "#182042"
    textColor: "{colors.paper}"
    rounded: "{rounded.key}"
    size: "48px"
  key-pressed:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
  well:
    backgroundColor: "{colors.well-black}"
    textColor: "{colors.sun}"
    rounded: "{rounded.well}"
    padding: "6px 10px"
---

# Design System: CarShift

## Overview

**Creative North Star: "The Enamel Sign Shop"**

CarShift is a game made of enamel signage plates. Every surface is a bolted sign or a part cut into one: plates carry gloss and thickness, counters are seven-segment cells, controls are push-keys that sink when pressed, and vehicles are flat top-down pictograms with window cutouts and a roof mark. The ground is night navy lit by one pool of blue light at the top, like a sign shop's work lamp. The board itself is a pale paper-white plate in a steel rim with corner bolts, so the puzzle is the brightest object on every screen.

Density is low and the touch scale is generous: one big action per screen, plates that group a message the way a sign does, and a bottom deck of keys inside thumb reach. Depth is physical (inset light, rim, soft drop shadow), never a hard offset. The system is dark-only by design; high contrast is the one alternate mode.

The build is code-led: no comp or raster mock exists. Everything below is read from the shipped CSS tokens, the Plate, PlateKey, SegmentDisplay, LedMeter, LeverSwitch and VehicleGlyph components, and the Three.js board art. It replaces the earlier toy-diorama world.

**Key Characteristics:**
- Six enamel tones, each with a fixed job. Orange is reserved for the escape vehicle and the single primary action.
- Numbers are seven-segment cells with visible unlit ghosts; progress is a row of square lamps.
- State is always doubled: a lamp square, a mark, a shape or a text label accompanies every colour change.
- One authored motion moment per screen, slow loops only on the title board, nothing flashes.
- RTL mirrors text and layout, never the board, the digits, the lamp meters or the volume bar.

## Colors

A night-navy ground with six saturated enamels. Colour is assigned by job, not by taste.

### Primary
- **Signal Orange** (#ff5a1f): the escape vehicle, and the one primary action on a screen (PLAY, CONTINUE, NEXT LEVEL). Ink text on it.

### Secondary
- **Signal Blue** (#2663eb): navigation and movement keys (Levels, direction keys, back), the lightest "go somewhere" tone. Paper text.
- **Sun Yellow** (#ffc72c): anything lit or chosen: segment digits for moves, pressed toggles, selection, hints, the focus ring, the warning notice plate. Ink text.
- **Transit Green** (#12b886): the exit gate, success and completion (CLEARED plate, solved-level numbers, optimal-move digits). Ink text.

### Neutral
- **Night** (#0c1124): the page ground and ink on light plates.
- **Night 2** (#161e3e): raised ground; the default night plate body is a vertical gradient from #242e58 through #182042 to #101630.
- **Well Black** (#060916): recessed wells cut into the ground (counters, tickers, meters, switch slots).
- **Steel** (#39446d): rims, bolts, hairlines, scrollbar.
- **Paper** (#f3f0e6): text on night, paper plates, pictogram whites.
- **Muted Lilac-Grey** (#a0aaca): secondary text on night only.
- **Board Paper** (#ece8da): the Three.js board field, a touch warmer than UI paper so the board reads as its own object.

### Named Rules
**The Orange Is Spoken For Rule.** Signal orange is the escape vehicle and the primary action. No ordinary vehicle, difficulty band marker or decorative plate may use it or sit close to it. (The Hard band plate uses orange today and is recorded as drift, not precedent.)

**The Job Per Tone Rule.** Choose a plate tone by what it does: night = container and neutral action, blue = go/move, orange = the one primary, sun = lit/selected/warning, green = success and exit, paper = secondary action on a dark deck. Never pick a tone for variety.

**The Lamp Is Sun Rule.** Anything that is "on" is sun yellow: lit segments, lit meter lamps, pressed keys, ON switch cap. Green lights only for success; orange segment tone exists but is unused.

## Typography

**Display Font:** Archivo Variable (width axis), fallback Heebo Variable, system-ui
**Body Font:** Archivo Variable, same stack with Segoe UI, Roboto, Arial
**Label/Mono Font:** none. Numbers outside the segment cells use Archivo with `tabular-nums`.

**Character:** Wide, heavy, uppercase grotesque caps for signage (font-stretch 112-125%), plain Archivo for reading text. Heebo carries Hebrew in the same register; Hebrew has no uppercase, so it relies on weight 900 and width fallbacks.

### Hierarchy
- **Display** (900, 1.9rem mobile / 3rem at sm, 1.04, wdth 122, uppercase): the home heading only.
- **Headline** (900, 2.25rem, 1, wdth 125, uppercase): screen titles (Levels, Settings), 404.
- **Title** (900, 1.25rem, uppercase, wdth 118): difficulty band plates; plate titles drop to 1.125rem with tracking-wide.
- **Body** (400-600, 1rem, 1.5): descriptions and rows; cap at max-w-prose.
- **Label** (700, 0.75rem, 0.05em tracking, uppercase, muted): names beside a segment display (LEVEL, MOVES, BEST) and the hatched-strip heading.
- **Key text** (900 uppercase wdth 112, tracking-wide; 1.5rem on lg keys, 1rem normal-case on md keys, 0.68rem on tile keys).

### Named Rules
**The Digits Are Cells Rule.** A number the player tracks (level, moves, best, optimal) is a SegmentDisplay, not text. Numbers inside prose, counts and percentages stay text with tabular-nums.

**The Label Beside Rule.** The small uppercase label names a segment display or a hatched group. It is a functional label, never a kicker above a heading.

## Layout

Mobile-first, portrait 390x844 is the primary frame; content is a single centred column (max-w-xl on gameplay, wider text columns on tablet and desktop). Vertical rhythm uses gap-4 (16px) between plates and gap-5 (20px) on the home stack; plates pad p-5 (title plates pt-6 to clear the bolts), compact HUD plates p-2.5 to p-3. Two-up grids use gap-4.

Gameplay is exactly one dynamic viewport tall (`100dvh` minus safe-area insets, min-height 34rem): slim HUD plate, board filling the middle, a control deck at the bottom. Phones in landscape (height 540px or less) switch to a two-column grid: board left, HUD and deck stacked right (16-21rem). Short portrait phones (height 640px or less) fold the direction keys into the action row (six icon keys) and visually hide key labels. Touch targets are 44px at minimum; keys are 48px and up.

## Elevation & Depth

Depth is physical, built from inset light on a gradient surface. There are no hard offset shadows anywhere.

### Shadow Vocabulary
- **Plate** (`inset 0 1px 0 rgb(255 255 255/.4), inset 0 0 0 1px rgb(0 0 0/.22), 0 16px 26px -16px rgb(0 0 0/.8), 0 2px 3px rgb(0 0 0/.35)`): every enamel plate, over a 3-stop vertical gradient (hi, base at 34%, lo).
- **Well** (`inset 0 3px 8px rgb(0 0 0/.75), inset 0 0 0 1px rgb(0 0 0/.6), 0 1px 0 rgb(255 255 255/.1)`): recessed panel on Well Black.
- **Key** (outer wall `0 12px 18px -10px rgb(0 0 0/.85)`; cap gets `inset 0 1.5px 0 rgb(255 255 255/.5), inset 0 -2px 0 rgb(0 0 0/.14), inset 0 0 0 1px rgb(0 0 0/.2)`): the cap rides 5px above its wall and sinks 4px on press.
- **Bolts**: four corner rivets painted with radial gradients (`.bolts`), on large container plates only.

### Named Rules
**The Plate Or Well Rule.** Content that belongs to the world sits on a raised plate; readouts the player watches (counters, tickers, meters, switch slots, tagline pills) sit in a recessed well. Never stack a plate on a plate of the same tone without a well or a gap between them.

**The No Hard Shadow Rule.** Shadows are soft and downward; no offset block shadows, no coloured glows.

## Shapes

Rounded but restrained, like die-cut metal. Plates 1.1rem (17.6px), keys 1rem, wells 0.8rem, small caps and the language switcher 0.6rem, lamps and pips 2px squares. Circles appear only on the medal (PERFECT strike). Square lamps, square bolts-in-slots and square pips are the recurring signature; never use round dots for state. Icons are authored on a 32-unit grid with 4-unit butt-capped, mitred strokes or solid blunt fills, matching the vehicles' cut-from-metal look.

## Components

### Plate
Container. Classes: `plate plate-<tone>`, add `bolts` for primary containers (home hero, titled sections, completion). Title strip is an h2 in Title type. Tones: night (default container), blue, orange, sun, green, paper. Ink colour flips automatically (light text on night and blue, ink on orange, sun, green, paper). Hatched variant (`hatched`) is for locked or not-yet-built features only.

### Push-key (PlateKey)
The button is a dark well and the face is the enamel cap. Sizes:
- **lg** (min-h 64px, 1.5rem caps, 28px icon): the one primary action per screen, full width.
- **md** (min-h 56px, normal case): ordinary actions and navigation, half-width pairs or stacked.
- **tile** (min-h 60px, icon over a 0.68rem caps label, flex-1): the control deck (undo, redo, restart, hint, direction keys).
- **icon** (48x48): single pictogram where a label is spare; requires an accessible `label`.
Pressed (toggle) state sinks the cap, turns it sun yellow and lights a 0.7rem ink square before the label. Disabled desaturates and dims the cap and removes the wall shadow. Focus is a 3px sun outline with 3px offset on everything.

### Segment display
Seven bars per cell, hexagonal mitred, 5-degree forward lean, unlit ghosts at paper 9%. Always inside a well, always `direction=ltr`, always decorative (`aria-hidden`) with real text provided as sr-only or aria-label by the parent. Digit counts: 2 for level numbers, 3 for moves/best/optimal. Heights: 22 (grid cards), 26 (HUD), 34 (completion).

### LED meter
Row of 20 square lamps in a well, filled left to right, `dir=ltr`, with a visible text label above it. Lit = sun, unlit = paper 10%.

### Lever switch
`role=switch` in a well: a square cap slides to the physical right for ON and carries "I" on sun yellow, "O" on a steel-grey cap for OFF. Position, letter and colour all change.

### Vehicle pictogram
Body in enamel colour, darker rim, white glass cutout, tail lights, wheel stubs. Cars are 2 cells, trucks 3 (ribbed cargo box and cab). Escape vehicle: signal orange with two paper stripes and a roof arrow. Ordinary vehicles take the palette (blue, green, yellow, violet, pink, teal, lime, deep navy) in list order and the roof mark cycle (none, bar, pair, diamond, ring), so neighbours differ by shape as well as colour. The same proportions are used by the Three.js board and the SVG glyph (thumbnails, title board).

### Board
Paper-white field plate, steel rim, corner bolts, escape lane tinted, transit-green exit gate with chevrons that step along it. Selected vehicle gets an outline ring and a slight scale-up; a hint shows a ghost at the destination plus a soft pulse.

### Level card and difficulty band
Each level is a night plate holding a live mini-board and a segment number (paper unsolved, green solved plus a check and best moves). Bands are full-width plates toned by difficulty with a row of rank pips (filled squares), so rank is shape, not only colour.

### Completion
A green CLEARED plate drops in with a small bounce, a sun medal is struck onto it (PERFECT), then a night plate with moves and optimal segment displays and the next-level key (orange, lg).

## Building new screens (Map Creator, My Maps, Sharing)

These are conventions derived from how existing screens are built. Follow them so new work is indistinguishable from shipped work.

**Plate tone by purpose.** Page sections and groups: night. Navigation to another area or a movement control: blue. The single primary action of a screen (Save, Share, Play this map): orange, one only, lg key. Selected tool, active vehicle, hints, warnings and storage notices: sun. Valid, solved, verified, exported: green. Secondary action on a dark deck, or a destructive-light action in a modal footer: paper. Never use green for navigation or orange for anything but the primary and the escape vehicle.

**Plate versus well.** A plate is something you read or press; a well is something you watch or set. Toolbox groups, map cards, settings sections and dialogs are plates. Counters, validation tickers, solver result readouts, vehicle-count meters, file-name displays and switch slots are wells. A control panel is a night plate containing keys; a status readout is a well inside it.

**Key size.** One lg key per screen, full width, for the primary action only. md keys for every other labelled action (Import, Export, Duplicate, Delete) in stacked or two-up rows; sentence-length labels stay normal case. tile keys for any persistent bottom deck (Map Creator toolbox: car, truck, rotate, delete, undo, redo); icon plus short caps label, flex-1, at most six per row, label visually hidden only under 640px height. icon keys only where a pictogram is unambiguous (back, close) and always with an accessible name. Toggles (Escape vehicle, Rotate mode, Show solution) use `pressed`; do not invent a separate checkbox.

**State without colour alone.** Pair every colour with one of: a lamp square (pressed keys), a letter or mark (I/O on switches, check on solved), a shape (rank pips, roof marks, hatching for locked), or a visible text label (LED meter, status line). Validation results: a well with a 0.5rem square lamp (sun for pending, green for valid, paper outline for invalid) plus the sentence ("Vehicle A overlaps vehicle B."), never a red tint alone. The system has no red surface: invalid placement is the ghost outline and message on the board, plus the paper-outlined lamp.

**Segment displays and lamp meters.** Segment cells for the few numbers a player counts: map number, vehicle count, minimum moves, solver visited states (capped by digits), moves in the editor. Choose digits to fit the max (2, 3, or 4 only if needed, never a long run). Tone: sun for live counts, green for verified or optimal, paper for static identifiers. Use LED meters for bounded progress and budgets (maps solved, solver search budget used), always with text beside them. Never animate digits; they swap.

**Vehicle pictograms and roof marks.** Reuse VehicleGlyph (SVG, cell units) for any map card, preview or toolbox icon, and the Three.js factory on the live board. Do not redraw vehicles. Escape vehicle is always orange with stripes and arrow. Toolbox swatches use the same palette order and roof-mark cycle as levels, so the creator's choices match play. Authored colours must stay inside the palette (the Zod rule already enforces hex; keep ordinary vehicles away from orange).

**RTL and number direction.** Use logical properties (`ms-`, `pe-`, `end-3`, `start`) everywhere. Mirror directional pictograms with `rtl:[&_svg]:-scale-x-100` (back, undo, redo). Never mirror: the board, vehicle facing, exit side, direction-key meaning (`dir=ltr` on the key row), segment digits (`direction=ltr`), LED meters and the volume bar (`dir=ltr`), the lever cap (ON at the physical right), the wordmark (`dir=ltr`). IDs, JSON filenames and keyboard shortcuts render in `dir=ltr` islands. Hebrew headings lose uppercase and width stretch, so do not rely on either for hierarchy; keep weight 900.

**Motion rules.** One authored moment per screen: the title board loop on Home, the plate drop plus medal strike on Completion, and for the creator a single "rise-in" when a panel first appears (420ms, 60-70ms stagger, once). Everything else is a 90-150ms state change (key sink 90ms, switch cap 150ms). Board motion belongs to GSAP only (slide 120-450ms power3.out, squash 70+160ms, hint pulse 550ms sine). No looping flashes: the only infinite loops are the title lane-slide and the 1.8s stepped exit chevrons, both slow and low-contrast. Reduced motion (the OS preference and the in-app `data-motion="reduced"`) collapses all CSS animation and transition to 0.01ms; new animation must be CSS classes under this rule or must read the in-app setting.

**High-contrast override.** `:root[data-contrast="high"]` swaps tokens to a pure black ground, white text and steel, and replaces every plate, key and well shadow with a 2px white outline; key caps get a 2px black inset; the work-lamp gradient and hatching are removed. New components must use the CSS variables (`--c-*`, `--p*`) and the shared `.plate`, `.key`, `.well` classes so this override reaches them. Do not hard-code colours, shadows or gradients on new surfaces.

## Do's and Don'ts

### Do:
- **Do** build every surface from `.plate`, `.well` and `.key`, with a `plate-<tone>` class for colour and variables.
- **Do** keep exactly one orange lg key per screen and make it the primary action.
- **Do** show every number the player tracks as a segment display with a text equivalent for screen readers.
- **Do** pair each colour state with a lamp, mark, shape or text label.
- **Do** keep keyboard focus as the 3px sun outline with 3px offset, on every surface.
- **Do** use tokens (`night`, `paper`, `sun`, `transit`, `signal`, `muted`, `steel`) from Tailwind, not raw hex, so high contrast works.
- **Do** keep touch targets at 44px or more (keys are 48px or more) and use `touch-action: manipulation` via `.key`.

### Don't:
- **Don't** use hard offset shadows, glassmorphism, rounded white cards or soft felt textures; the toy-diorama world is retired.
- **Don't** use orange for anything except the escape vehicle and the primary action.
- **Don't** use round dots for state; lamps, pips and bolts-in-slots are square.
- **Don't** mirror the board, digits, meters or exit direction in RTL.
- **Don't** convey validity, completion or selection by colour alone.
- **Don't** add kickers or eyebrow labels above headings, glyph icons from a font or system face, or a second primary action on a screen.
- **Don't** add a new motion that loops, flashes or ignores the reduced-motion setting.

## Recorded drift (not canonized)

The build carries these departures from the system. They are not precedent for new surfaces: the Hard difficulty band uses an orange plate despite The Orange Is Spoken For Rule; the Levels and Settings pages use LanguageSwitcher segments with a one-off 0.6rem radius; the StorageNotice inner button is a bare `bg-ink` rounded-lg button instead of a push-key; the lever switch OFF cap uses hard-coded steel-grey values outside the tokens; vehicle palette colours (violet, pink, teal, lime, deep navy) live only in board art and are not UI tokens; and the hatched Coming Soon strip should disappear as Map Creator, My Maps and Sharing ship.
