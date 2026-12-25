# CarShift

*Think smart. Move smart.* — a mobile-first vehicle-sliding logic puzzle. The game is frontend-only and works fully offline in the browser; the only server component is an optional Google cloud save (progress, settings and maps, see "Cloud save" below). See `CLAUDE.md` for the full product brief and phase plan.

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
npm run test:fast  # Quick unit tests only (a few seconds): use while editing; run `npm run test` before committing
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
npx playwright install chromium   # once, to download the test browser
npm run test:e2e    # Playwright browser tests (builds and serves the app itself)
python tools/audio/generate_sounds.py   # regenerate public/audio (developers only)
npm run assets      # re-render the PNG/ICO brand assets from the SVGs (needs Chrome)
npm run dev:server   # build and run the Play together server on :8787 (multiplayer)
npm run build:server # build the multiplayer server into server-dist/ (Railway runs this)
npm run start:server # run the built multiplayer server
```

## Structure

See section 16 of `CLAUDE.md`. Currently implemented: `src/game/engine`, `src/game/solver`, `src/app` (providers, routes), `src/components`, `src/features/home`, `src/i18n` (typed dictionaries in `locales/`), `src/storage` (repositories and sync bookkeeping), `src/services/cloud` (optional cloud save), `src/features/cloud` and `src/features/settings` (its screens), `src/styles`.

## Languages and RTL

English (default) and Hebrew. The language is applied as `lang`/`dir` on `<html>`; layout uses logical properties (`text-start`, etc.). The puzzle grid will never be mirrored. Add strings to `src/i18n/locales/en.json` and `he.json` — a test enforces that both have the same keys.

## Local data

By default everything stays in this browser, on this device: progress in `localStorage` (`carshift.progress`), the hint allowance (`carshift.hints`), settings (`carshift.settings`) and My Maps in IndexedDB. All of it is versioned and validated with Zod on read. Clearing browser data removes it unless the player has turned on cloud save. The old Settings "back up my maps" file was removed when cloud save was added; single maps can still be exported from My Maps.

## Cloud save (optional)

Players can sign in with Google to keep their progress, best scores, hints, settings and maps safe and continue on another device. It is optional, for ages 13 and over, and the game works the same without it. Local storage stays the source of truth; the cloud copy is merged in, and when a device and the cloud hold different progress the player chooses which to keep (nothing is replaced silently, and what is replaced is backed up first). The app stores only the Google account id.

It uses Firebase Authentication and Firestore (project `carshift-game`, region `europe-west1`), loaded lazily so players who never sign in download none of it. To enable it in a build, set the Firebase web settings (see `.env.example`):

```bash
cp .env.example .env.local   # then fill in the VITE_FIREBASE_* values; .env.local is git-ignored
firebase deploy --only firestore   # deploys firestore.rules (needs the Firebase CLI and project access)
```

Without those settings the Cloud save panel in Settings says it is unavailable and no Firebase code runs. For production, set the same variables in the Vercel project's Production environment and redeploy. The Google sign-in provider and the authorized domains are turned on in the Firebase console. Full guide, merge rules, limits and troubleshooting: `docs/cloud-sync.md`; decision record: `docs/decisions/0003-optional-cloud-save.md`.

## Play together (multiplayer)

Friends play in a room of up to 8 with a typed nickname (no account): a **race** through the same playlist on their own boards with a live progress panel, or **together** on one shared board where a held car is locked for the others and hints and restarts go to a vote. A small Node WebSocket server (`server/`, hosted on Railway) runs the rooms in memory only, using the same engine, solver and room rules (`src/game/multiplayer`) as the browser. Multiplayer never changes personal progress or hints.

```bash
npm run dev:server                                         # server on :8787
VITE_MULTIPLAYER_URL=ws://localhost:8787/ws npm run dev    # the game, pointed at it (two tabs = two players)
```

Production: set `VITE_MULTIPLAYER_URL=wss://<railway domain>/ws` in Vercel and `ALLOWED_ORIGINS` on Railway. Guide: `docs/multiplayer.md`; decision record: `docs/decisions/0012-multiplayer.md`.

## Install as an app (phones)

The landing page shows an "Install the app" button on phones only (an iPhone, or an Android phone; tablets and computers never see it). It is hidden once the game is installed or already running as an installed app. Where the browser offers it (Chrome on Android) the button opens the browser's own install dialog; everywhere else, including every iPhone (Safari has no install dialog a page can open), it opens a short dialog with the steps for that phone ("Share, Add to Home Screen" on iPhone; the browser menu on Android). The code is in `src/services/install` (it catches the browser's `beforeinstallprompt` event at start-up), `src/hooks/useInstallApp.ts`, `src/utils/platform.ts` and `src/features/home/InstallAppButton.tsx`. The app is installable through `public/site.webmanifest` (standalone, 192 and 512 icons). There is no service worker, so an installed copy still needs a network connection to open the first time after an update.

## SEO and brand assets

`index.html` carries the title, description, Open Graph and Twitter card tags, JSON-LD (`WebApplication`) and a `<noscript>` fallback. The art is SVG: `public/icons/favicon.svg` (browser tab), `public/icons/app-icon.svg` (full-bleed home-screen icon) and `public/og-image.svg` (1200x630 social card). Social sites and iOS do not accept SVG, so `npm run assets` (`scripts/render-icons.mjs`, uses your installed Chrome through Playwright) renders `og-image.png`, `apple-touch-icon.png`, `icons/icon-192.png`, `icons/icon-512.png` and `favicon.ico`. Re-run it after editing an SVG and commit the results. `public/site.webmanifest` and `public/robots.txt` complete the set.

Set `SITE_URL` when building for production, for example `SITE_URL=https://your-domain npm run build`. That makes the share-image URLs absolute (link previews need that) and adds the canonical link and `og:url`. Without it those two tags are left out. The app uses hash routes (`#/levels`), so search engines index the home page only; per-level pages would need real URLs.
