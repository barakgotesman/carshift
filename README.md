# CarShift

*Think smart. Move smart.* — a mobile-first vehicle-sliding logic puzzle. Frontend-only: no backend, no database. See `CLAUDE.md` for the full product brief and phase plan.

**Status:** Phases 1-3 done — app shell with English/Hebrew RTL, the pure game engine (`src/game/engine`), and the BFS solver with replay verification and difficulty metrics (`src/game/solver`). The board, creator and generator come in later phases.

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
```

## Structure

See section 16 of `CLAUDE.md`. Currently implemented: `src/game/engine`, `src/game/solver`, `src/app` (providers, routes), `src/components`, `src/features/home`, `src/i18n` (typed dictionaries in `locales/`), `src/storage/settings-repository.ts`, `src/styles`.

## Languages and RTL

English (default) and Hebrew. The language is applied as `lang`/`dir` on `<html>`; layout uses logical properties (`text-start`, etc.). The puzzle grid will never be mirrored. Add strings to `src/i18n/locales/en.json` and `he.json` — a test enforces that both have the same keys.

## Local data

Only the chosen language is stored so far, in `localStorage` under `carshift.settings` (versioned, validated with Zod on read). Data is local to this browser; clearing browser data removes it.
