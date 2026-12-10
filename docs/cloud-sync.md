# Cloud save: how it works and how to run it

Optional sync of a player's progress, settings, hints and maps through a Google account. The decision is in `docs/decisions/0003-optional-cloud-save.md`; the original design, with the reasoning behind each rule, is in `docs/cloud-sync-plan.md`. This page is the working guide.

## The idea in four lines

1. The game always runs from the data in the browser (localStorage and IndexedDB). That never changes.
2. Signing in adds a copy in the cloud. Changes are merged in both directions.
3. When this device and the cloud disagree, the player chooses. Nothing is replaced silently.
4. Without sign-in, or in a build without Firebase settings, the app behaves exactly as it did before cloud save existed.

## Where the code is

| Area | Files |
| --- | --- |
| Merge rules (pure) | `src/services/cloud/merge.ts` |
| Documents and validation | `src/services/cloud/snapshot.ts` |
| Summaries, the "ask or not" rule, the choices | `src/services/cloud/save-summary.ts` |
| Sync engine (no Firebase, no React) | `src/services/cloud/sync-engine.ts`, `cloud-store.ts` |
| This device's save | `src/services/cloud/local-save.ts` |
| Firebase backend | `firebase-backend.ts` (sign-in), `firestore-store.ts` (data), `firebase-errors.ts`, `map-plan.ts` |
| Loading and config | `load-backend.ts`, `cloud-config.ts`, `cloud-backend.ts` |
| Change events and bookkeeping | `src/storage/change-events.ts`, `sync-meta-repository.ts`, `device-backup-repository.ts` |
| React wiring | `src/app/providers/CloudSyncProvider.tsx`, `src/hooks/useCloudSync.ts` |
| Screens | `src/features/settings/CloudSavePanel.tsx`, `src/features/cloud/*`, `src/features/privacy/PrivacyPage.tsx` |
| Security rules | `firestore.rules` |

Only `firebase-backend.ts` and `firestore-store.ts` import Firebase. Everything else works against the `CloudStore` and `CloudAuth` interfaces, which is why the engine is tested with an in-memory fake (`tests/helpers/fake-cloud.ts`).

## What is stored

Local, as before: progress in `carshift.progress`, hints in `carshift.hints`, settings in `carshift.settings`, maps in IndexedDB. Cloud save adds two small localStorage keys:

- `carshift.sync-meta`: the account this device belongs to, when each kind of data last changed, deleted-map records, whether the player is signed in, and whether the sign-in invitation was dismissed.
- `carshift.device-backup`: the 7 day safety copy made before "use my cloud save" replaces this device's data.

In Firestore, all under `users/{uid}`:

- `sync/state`: progress, last played, settings, hints, deletion records (one small document).
- `maps/{id}`: one document per map; the level is stored as JSON text. The id is the level id encoded with `encodeURIComponent` (imported ids are untrusted and could contain `/`).
- `backups/{time}` and `backups/{time}/maps/{id}`: the safety copy made before "keep this device's progress" replaces the cloud save. It records an `expiresAt` 30 days ahead, and the app deletes it after that (see "Safety copies").

Everything read back from the cloud is untrusted: it goes through Zod schemas and, for maps, `validateLevel`. A damaged `sync/state` document is an error, never treated as empty.

## Safety copies

Before a choice replaces something, the replaced side is backed up: this device's data stays on the device for 7 days (`carshift.device-backup`), and the old cloud save goes to `users/{uid}/backups/{time}` for 30 days. Nothing deletes the cloud copy by itself on the server, because Firestore's TTL auto-delete needs billing turned on for the project (a decision for the project owner). Instead, once per session, after the first successful sync, the app calls `deleteExpiredBackups`: it lists the account's backups, and deletes those past their `expiresAt` together with the maps stored inside them (Firestore never deletes documents under a deleted document). This runs in the background and its failure is ignored. The rule for "expired" is `isBackupExpired` in `map-plan.ts`: the recorded expiry, or the creation time plus 30 days, and a copy that cannot be dated is kept.

The effect: an old backup is removed the next time that player signs in, not at the exact 30 day mark. Backups only exist when a player chose "keep this device's progress", and "Delete my account" removes them all.

## Merge rules

| Data | Rule |
| --- | --- |
| Progress, per level | fewest moves, fastest time, earliest first clear, most completions |
| Last played, settings, hints | newest change time wins (settings as one unit) |
| Maps | union by id; the newer save time wins when both sides have the map |
| Deleted maps | a deletion record beats any copy saved before it; records expire after 180 days |

Settings and hints use device clocks. A badly wrong clock can win a conflict it should lose. Progress does not depend on clocks.

## When the player is asked

On sign-in, the app compares this device with the cloud save:

| Situation | Result |
| --- | --- |
| This device has no data | cloud save is loaded, no question |
| Cloud is empty and this device has never synced | this device is uploaded |
| Same account as last time | quiet merge |
| Both have data and this device never synced | **dialog** |
| A different account signs in on a device that holds someone else's data | **dialog** (even if the new account's cloud is empty) |

The dialog shows both saves side by side and suggests one answer without preselecting it. The choices are use cloud save, combine both, keep this device (needs a second confirmation) and cancel. Before a replace, the replaced side is backed up; if the device backup cannot be made, nothing is replaced.

## When it syncs

- After sign-in (above).
- About 3 seconds after a local change (a finished level, a setting, a map saved or deleted). Bursts become one upload.
- When the page is hidden, a waiting change is uploaded immediately.
- When the tab becomes visible again or the network returns, other devices' changes are pulled (at most once a minute).
- Offline or unknown failures retry after 5 s, 15 s, 1 min and then every 5 min. Permission and quota errors are not retried.

Uploads run as one Firestore transaction on `sync/state`, so two devices uploading at the same moment cannot overwrite each other. Syncs never overlap.

## Setting up a Firebase project (once)

Done for production: project `carshift-game`, region `europe-west1`, a web app, the Firestore database and the deployed rules. To set up another project (for example a separate one for development):

1. Create the project and a **web app**; note the four web settings.
2. Create a Firestore database. Choose the region carefully: it cannot be changed later.
3. Deploy the rules: `firebase deploy --only firestore` (uses `firestore.rules`; the default project is in `.firebaserc`).
4. In Authentication, enable the **Google** provider and fill in the support email and app name.
5. In Authentication, Settings, **Authorized domains**, add `localhost` and the production domain (for example `carshift-roan.vercel.app`).
6. Old safety copies are removed by the app itself (see "Safety copies" below), so no console step is needed. Firestore's own TTL auto-delete would need billing turned on for the project; it is optional and not enabled.
7. Optional: set up **App Check** with reCAPTCHA Enterprise and put the site key in `VITE_FIREBASE_APPCHECK_SITE_KEY`; enforce it on Firestore and Authentication after a monitoring period. (Not done yet.)

## Running it

The four web settings are read at build time:

```
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_APPCHECK_SITE_KEY   (optional)
```

- **Local development:** copy `.env.example` to `.env.local` and fill it in. `.env.local` is git-ignored. The dev server restarts when it changes. Vitest does not read `.env.local`, so tests always run with cloud save unavailable.
- **Production (Vercel):** the same variables must exist in the project's Production environment, then redeploy (they are baked into the build). They are public identifiers, so they are stored as readable (non-sensitive) variables. `vercel env ls production` lists them.
- **Without the settings,** cloud save is simply unavailable: the Settings panel says so, and no Firebase code is ever downloaded.

Local development and production currently share one Firebase project, so test sign-ins sit next to real players' data. Create a second project and use its settings in `.env.local` if that matters.

## Privacy

The app stores only the Google account id. While the player is signed in, Settings shows their own Google name and photo so they can see which account is active; these come from the Google sign-in at runtime, are held in memory only, and are never stored by CarShift or written to the database. The app never reads the email. Firebase Authentication keeps the account's email to run the sign-in. Firestore rules allow a signed-in player to read and write only `users/{their uid}/...`, check field lists and sizes, and deny everything else. The privacy page (`#/privacy`) says this in plain words in English and Hebrew; it is linked from the Cloud save panel and the footer. "Delete my account" removes all cloud documents and the sign-in account; data on the device is not touched.

## Ask a friend for a hint

Decision and reasoning: `docs/decisions/0004-friend-hint-link.md`. A signed-in player shares a private link (`#/help/<token>`); a friend presses "Give a hint" and the player gets one hint (3 per rolling 24 hours, one per friend per 24 hours; the allowance holds up to 7).

| Area | Files |
| --- | --- |
| Rules, limits, request handling (no Firebase) | `api/_lib/hint-gift-core.ts` |
| Firestore (admin SDK) and secrets | `api/_lib/admin-db.ts` |
| Vercel Functions | `api/hint-gift.ts` (anyone), `api/hint-link.ts` (signed in) |
| Browser calls | `src/services/cloud/hint-link-client.ts` |
| Claiming gifts during sync | `claimGifts` in `cloud-store.ts` / `firestore-store.ts`, `collectGifts` in `sync-engine.ts` |
| Screens | `src/features/level-select/FriendHintCard.tsx`, `src/features/friend-hints/HelpFriendPage.tsx` |
| Tests | `tests/hint-link`, `tests/cloud/sync-engine.test.ts` ("hints given by friends") |

Server setup (once, in the Vercel project, Production):
1. `FIREBASE_SERVICE_ACCOUNT`: service-account JSON from the Firebase console (Project settings, Service accounts, Generate new private key). Add it with `vercel env add FIREBASE_SERVICE_ACCOUNT production --sensitive`. Never commit it.
2. `HINT_IP_SECRET`: a long random string, for example `openssl rand -hex 32`. Changing it resets everyone's per-address limits, which is harmless.
3. Deploy the rules: `firebase deploy --only firestore`.
4. Vercel Firewall rate-limit rule "Rate limit friend-hint API" (done 2026-12-08): paths starting `/api/hint-`, 20 requests per minute per IP, over that is denied (429). It stops a flood before the function runs. Shown in the Vercel dashboard under Firewall; it is deliberately above the app's own 10 per minute limit so it only catches floods. The Vercel MCP connection cannot edit the firewall (403); use the dashboard or `vercel api /v1/security/firewall/config --method PATCH` (run it from outside the repo root, because the repo has an `api` folder that the CLI warns about).
5. Redeploy.

`vercel dev` runs the functions locally; plain `npm run dev` serves only the browser app, so the friend button shows "Could not reach CarShift" there.

## Known limits

- Two devices that edit the same map between syncs keep only the newer edit.
- A map deleted on one device while another is offline can come back from the offline one if its deletion record is older than the other device's last save of that map.
- Device clocks decide settings and hint conflicts.
- The 30 day cloud safety copy is stored but has no in-app restore screen. The 7 day device copy can be restored from Settings.
- Libraries of more than about 400 maps are written in several steps (the first 400 map writes share the transaction, the rest follow in batches); a failure in between is repaired by the next sync.
- Sign-in uses a full-page redirect on iOS/iPadOS (Safari blocks the popup's result) and when popups are blocked. This only works reliably when `authDomain` is the app's own domain: `vercel.json` rewrites `/__/auth/*` to Firebase, so set `VITE_FIREBASE_AUTH_DOMAIN` to the app's domain in Vercel Production, redeploy, and add `https://<app domain>/__/auth/handler` as an authorized redirect URI of the Google OAuth client.
- Friend hints credited to a player whose allowance is already full are clamped (lost), because the server cannot see the local allowance. Network-address limits cannot stop someone with many addresses, and people on one shared network share limits.
- The Firestore code and the rules are not yet tested against a real or emulated database; the plan lists a two-browser manual test and emulator tests.

## Tests

`tests/cloud` covers the merge rules, document validation, the choice rules, the sync engine (including two devices writing at once, retries, sign-out and delete), the provider, the UI in English and Hebrew, and the Firebase helpers (error mapping, map write planning). Deliberately breaking a safety rule makes a test fail; keep it that way when changing the engine.

## Troubleshooting

- **The Cloud save panel says it is not available:** the `VITE_FIREBASE_*` settings were missing when the app was built. Check `.env.local` (local) or the Vercel Production variables and redeploy.
- **The Google button does nothing or shows an error:** the Google provider is not enabled, or the page's domain is not in Authorized domains.
- **"Cloud save refused the request":** the rules were not deployed, or the signed-in session expired. Sign out and in again.
- **Everything shows "offline":** the device has no network, or the Firestore database does not exist yet.
