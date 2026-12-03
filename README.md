# CarShift

*Think smart. Move smart.* — a mobile-first vehicle-sliding logic puzzle. Frontend-only: no backend, no database. See `CLAUDE.md` for the full product brief and phase plan.

**Status:** Phases 1-9 done — app shell with English/Hebrew RTL, the pure game engine (`src/game/engine`), the BFS solver (`src/game/solver`), and a first playable game: a top-down Three.js board (`src/game/rendering`), drag/tap/keyboard input, GSAP animation, undo/redo/restart/hint, and a 16-level verified pack (`src/data`). Phase 5 adds local persistence: progress and settings in localStorage (versioned, migrated, validated), user maps in IndexedDB behind repositories (`src/storage`), a Settings screen (language, sound preference, animations, high contrast), and backup/restore of saved maps. All data stays in this browser; clearing site data removes it. Phase 6 adds the Map Creator (`src/features/map-creator`, route `#/create`): drag/tap/keyboard editing of a 6x6 board, exit settings, live engine validation, undo/redo, a solver check with measured difficulty and a replayable solution, and local save; saved maps are listed in My Maps (`#/my-maps`) where they can be played, edited, duplicated and deleted. Only solver-verified maps can be saved. Phase 7 adds the seeded level generator (`src/game/generator`, screen `#/generate`, details in `docs/generator.md`): reverse-solving construction, solver-verified and de-duplicated output, batch runs in a Web Worker with progress and cancel, and saving results to My Maps. Phase 8 adds JSON sharing (`src/services/import-export`, `src/services/sharing`, `src/features/sharing`, format in `docs/level-format.md`): Share map (Web Share API with a download fallback) and Copy JSON for saved maps, and Import map in My Maps by file or pasted JSON, with size limit, schema validation, solver verification and a preview before anything is saved. Existing maps are never overwritten. Phase 9 adds sound and E2E tests: six original sound effects generated offline by `tools/audio/generate_sounds.py` (Python standard library only; see `tools/audio/README.md`) and played through `src/services/audio` (Web Audio, unlocked on the first tap or key press, throttled, silent if anything fails), controlled by the Settings sound toggle and volume; and Playwright specs in `tests/e2e` for play, undo/redo/hint, create-share-import, language/RTL, settings and responsive widths.

## Requirements

- Node.js 20+ and npm

## Commands

```bash
npm install        # install dependencies
npm run dev        # start the dev server
npm run typecheck  # strict TypeScript check
npm run lint       # ESLint
npm run test       # Vitest (single run); `npm run test:watch` for watch mode
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
npx playwright install chromium   # once, to download the test browser
npm run test:e2e    # Playwright browser tests (builds and serves the app itself)
python tools/audio/generate_sounds.py   # regenerate public/audio (developers only)
```

## Structure

See section 16 of `CLAUDE.md`. Currently implemented: `src/game/engine`, `src/game/solver`, `src/app` (providers, routes), `src/components`, `src/features/home`, `src/i18n` (typed dictionaries in `locales/`), `src/storage/settings-repository.ts`, `src/styles`.

## Languages and RTL

English (default) and Hebrew. The language is applied as `lang`/`dir` on `<html>`; layout uses logical properties (`text-start`, etc.). The puzzle grid will never be mirrored. Add strings to `src/i18n/locales/en.json` and `he.json` — a test enforces that both have the same keys.

## Local data

Only the chosen language is stored so far, in `localStorage` under `carshift.settings` (versioned, validated with Zod on read). Data is local to this browser; clearing browser data removes it.
