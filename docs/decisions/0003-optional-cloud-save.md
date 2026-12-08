# 0003 - Optional cloud save with a Google account

## Status
Accepted (project owner, 2026-12-08). Partly supersedes the "no backend, no accounts" rule in CLAUDE.md sections 2, 14 and 21, for this one feature only.

## Context
CarShift started as a frontend-only game: progress, settings and maps live in the browser, so they are lost when the player changes device or clears browser data. A player with hundreds of solved levels cannot move to a new phone or computer. The brief ruled out accounts and any backend for the first release.

## Decision
Add an **optional** cloud save with Google sign-in, using Firebase Authentication and Cloud Firestore.

- **Optional.** The game works fully without an account. Signing in only turns sync on. The sign-in is presented for players aged 13 and over.
- **Local-first.** localStorage and IndexedDB stay the source of truth for play. The cloud is a replica that is merged in; game code never reads it directly.
- **What is saved:** level progress and best scores, the hint allowance, settings, and My Maps (created and imported).
- **Never lose data.** Merging keeps the better or newer value and never deletes local progress. When this device and the cloud hold different progress (for example a new computer with 2 solved levels meets a cloud save with 400), the player chooses: use the cloud save, combine both, keep this device, or cancel. Anything that is replaced is backed up first (7 days on the device, 30 days in the cloud).
- **Privacy.** The app stores only the Google account id. While the player is signed in, Settings shows their own Google name and photo (added 2026-12-08 at the project owner's request, reversing the first design of "no personal details"); they are read from the sign-in at runtime, held in memory only, and never stored or written to the database. The app never reads the email. Firebase Authentication itself keeps the account's email to run the sign-in. A privacy page explains this in English and Hebrew. Players can delete their account and all cloud data from Settings.
- **Hosting.** Firebase project `carshift-game`, Firestore in `europe-west1`. Security rules allow a signed-in player to read and write only their own `users/{uid}/...` documents.
- **No other backend.** Anything beyond this (analytics, leaderboards, shared maps, an API) still needs a new decision.

## Consequences
- Firebase is a new dependency (`firebase`), loaded only through a dynamic `import()` so players who never sign in download none of it (about 70 KB gzipped in its own chunk).
- Storage formats are unchanged (no migration). Sync bookkeeping lives under its own localStorage key, `carshift.sync-meta`.
- The Settings "Your data" section (back up and restore maps as a file) was removed in the same change, because cloud save replaces it. Players who never sign in have no bulk map backup in Settings; per-map export in My Maps remains.
- The Firebase web settings are not secrets, but they must be provided at build time (`VITE_FIREBASE_*`), locally in `.env.local` (git-ignored) and in the Vercel project's Production variables.
- Sign-in, the Firestore rules and App Check need manual steps in the Firebase console (see `docs/cloud-sync.md`).
- Known limits: two devices that edit the same map between syncs keep only the newer edit; device clocks decide settings and hint conflicts; the 30 day cloud safety copy has no in-app restore screen yet.
- Full design, merge rules and test plan: `docs/cloud-sync-plan.md`. How it works and how to run it: `docs/cloud-sync.md`.
