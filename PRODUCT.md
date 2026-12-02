# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Children, families, casual players and experienced puzzle fans, mostly on phones in portrait, one-handed, in short sessions. Also on tablet and desktop. English and Hebrew (RTL) speakers. Difficulty is a preference, never an age gate.

## Product Purpose
CarShift is an original sliding-vehicle logic puzzle. The player slides cars and trucks along their axis on a 6x6 grid to clear a path for the escape vehicle. Every level is solver-verified. Players can also create, test, export and import their own maps. Success: the first interaction teaches the mechanic with no tutorial, and the player wants one more level.

## Positioning
A polished, original, offline-first browser puzzle with its own brand, level pipeline, solver, editor and file-based map sharing, and no backend, accounts or analytics.

## Operating Context
Runs entirely in the browser after load. Progress, settings and custom maps live in IndexedDB/localStorage. Rendering is Three.js from a strict top-down orthographic camera, animated with GSAP. Sounds are prebuilt assets. Maps are shared as JSON files.

## Capabilities and Constraints
- React, TypeScript, Vite, Tailwind, Three.js, GSAP, Zod. No backend.
- Board is viewed strictly from above, a polished 2D board-game look, with no perspective, tilt or orbit.
- Game coordinates and board orientation never mirror in RTL.
- Controls: undo, redo, restart, hint, level list, settings, sound and volume, optional move counter and timer (never required).
- Touch targets at least 44px. Board must fit the viewport without scrolling during play.
- Existing screens: Home, Level select, Gameplay, Completion, Settings. Map Creator and My Maps are planned.

## Brand Commitments
Name: CarShift. Tagline: "Think smart. Move smart." Must be original: no other game's brand, art, levels or distinctive UI. The escape vehicle must be visually prominent, and state is never conveyed by color alone.

## Evidence on Hand
Starter, easy, medium, hard and expert level packs in src/data/built-in-levels. Locale files in src/i18n/locales. No sound assets yet, no user testimonials, no store or usage data.

## Product Principles
1. Mobile first, one thumb.
2. The mechanic teaches itself.
3. Never punish experimentation: undo and restart are always within reach.
4. Fair, verified difficulty.
5. Original in every asset.

## Accessibility & Inclusion
Keyboard and touch support, visible focus, reduced-motion and high-contrast modes, no flashing, color is never the only signal, scalable text, no forced timer.
