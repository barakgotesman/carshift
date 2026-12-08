# Cloud save with a Google account: plan

Status: **in progress.** All open questions are answered.

- Phase 1 (offline foundation): done and committed.
- Phase 2 (sync routine and provider, against a fake store): done and committed.
- Phase 3 (Firebase wiring): done and committed. Firebase project `carshift-game` (europe-west1) exists with the web app, the deployed Firestore rules, and (since 2026-12-08, after the first sign-in attempt failed with `CONFIGURATION_NOT_FOUND`) Authentication with the Google provider, app name "CarShift" and support email barak.gotesman@gmail.com. The authorized domain `carshift-roan.vercel.app` was added by the project owner on 2026-12-08. The `backups.expiresAt` TTL policy was tried and refused by Firebase: TTL needs billing turned on for the project. Instead the app deletes safety copies older than 30 days (and the maps inside them) once per session after the first successful sync. Not done yet: App Check, the `/__/auth` rewrite (only for the redirect fallback), and testing the rules against the emulator.
- Phase 4 (UI): done and committed. The Cloud save panel in Settings, the "which save do you want?" dialog, the sign-out and delete-account dialogs, the home-screen cloud icon, the one-time sign-in prompt, the privacy page (with a footer link), and English and Hebrew text.
  - Decision (project owner, 2026-12-08): the old Settings "Your data" section (back up and restore maps as a file) was removed, because cloud save replaces it. The backup code (`services/import-export/backup.ts`) is still in the repo but nothing in the app calls it. A player who never signs in no longer has a bulk backup of their maps; per-map export in My Maps is unchanged.
  - Known gap: the safety copy of this device's progress can be restored from Settings for 7 days, but the 30 day safety copy of a replaced cloud save is written to Firestore without an in-app restore screen yet.
- Phase 5 (documentation): done, not yet committed. Decision record `docs/decisions/0003-optional-cloud-save.md`, the working guide `docs/cloud-sync.md`, README, and CLAUDE.md (the "no backend / no accounts" passages now carry the exception, the Settings backup line is gone, and a new section 28 records the rules, file map, setup and gotchas). Also added since the first sign-in attempt: a `not-configured` error that says plainly when the Firebase project is not ready, instead of "something went wrong".
- Phase 6 (real-world check): in progress.
  - Done (2026-12-08): the deployed Firestore rules are identical to `firestore.rules`; anonymous read, list and write (including to an arbitrary path) all return 403 on the live database; the project owner signed in with Google on localhost, the first sync completed ("Saved to the cloud") and a reload read the cloud save back and merged it through the deployed rules; the authorized domain `carshift-roan.vercel.app` is added; a production build keeps Firebase in its own lazy chunk (224 KB, 70 KB gzipped) and grew the main bundle by about 25 KB.
  - Still to do: the two-browser test (a second browser with its own storage signs in to the same account: it should load the cloud save without asking; a browser with a few levels played before signing in should show the "which save do you want?" dialog), the production deploy, a check on the live address, and App Check.

Refinement made while building phase 2: a device that holds another account's progress always asks before sending it to a new account, even when the new account's cloud save is empty (the table under "When the choice is shown" only lists the common cases).
Revision 2 (2026-12-08): reviewed and corrected. See "Changes from revision 1" at the end.

## Decisions already made (project owner)

- **Backend:** Firebase (Authentication with Google sign-in, plus Cloud Firestore).
- **What syncs:** level progress and best scores, hint stock, settings, and My Maps (created and imported).
- **Sign-in:** optional. The game stays fully playable offline with no account. Signing in only turns sync on.

## Out of scope

- The current game in progress (vehicle positions, undo history, timer). A level started on one device cannot be resumed on another.
- Live, real-time updates between two devices that are open at the same time (see "Sync flow": the other device catches up when it is next opened or focused).
- Leaderboards, sharing maps through the cloud, or any data visible to other players. Each player's data is private to them.
- Analytics of any kind.

## Conflict with the project brief

CLAUDE.md sections 2, 14 and 21 say the initial version has no backend, no accounts and no cloud database. This feature is a deliberate, owner-approved exception.

The same change must:

- Add a decision record in `docs/decisions/` stating that optional cloud sync is allowed, and why.
- Update the CLAUDE.md privacy and storage sections (local-first stays the default; a cloud copy exists only after sign-in).
- Update the README and any in-app wording that says "everything stays on this device".
- Add a **privacy policy page** (see question 2). Google sign-in needs one for a public app, and the brief's audience includes children.

## Principles

1. **Local-first.** localStorage and IndexedDB stay the source of truth for play. The cloud is a replica that is merged in, never read directly by game code.
2. **Never lose data.** Merging keeps the better or newer value. A sync never deletes local progress.
3. **Never mix two people's data silently.** Local data is tied to the account it was last synced with (see "Account binding").
4. **Optional and lazy.** The Firebase SDK loads with dynamic `import()` only when the player opens sign-in or is already signed in, so the main bundle does not grow.
5. **Works with no config.** With no Firebase env vars (local dev, forks, tests), the Cloud save panel says it is unavailable and the app behaves exactly as today.
6. **Pure logic is testable.** Merge rules and the sync routine have no Firebase imports and are unit tested with a fake cloud store.

## What the player sees

A **Cloud save** panel on the Settings screen (English and Hebrew):

| State | UI |
| --- | --- |
| Not configured | Short note that cloud save is not available in this build |
| Signed out | One line on what is saved, that it is optional and for players 13 and over, a **Sign in with Google** button, a link to the privacy policy |
| Signing in / syncing | Busy indicator; play is never blocked |
| Signed in | the player's own Google name and photo above "Signed in with Google" (added later, see question 2; never the email), "Last synced" time, **Sync now**, **Sign out**, **Delete my account** (question 4) |
| Offline | "Saved on this device. Will sync when you are back online." |
| Error | Plain message (popup blocked, permission denied, quota) with **Try again** |

**Sign out** and the first-sync choice are described in the next section.

**Delete my account** (question 4) asks for confirmation, needs a fresh Google sign-in (a Firebase security requirement for deleting a user), then deletes every document under the account and the Firebase user record. Data on the device is not touched; the player is simply signed out.

## When the device and the cloud disagree: the player chooses (new in revision 2)

Example (project owner, 2026-12-08): you solved 400 levels on an old computer, which synced to your Google account. On a new computer you solve 2 levels without signing in, then sign in. The app must not decide silently. It shows both sides and asks.

### When the choice is shown

| Situation | What happens |
| --- | --- |
| Device has no local data (fresh install) | No question. The cloud save is loaded. |
| Cloud has no data yet (first sign-in ever) | No question. The device's data is uploaded. |
| **Both have data, and this device has never synced with this account** | **The choice dialog below.** This is the 400-versus-2 case. |
| **A different account signs in** than the one this device last synced with | **The choice dialog below**, with a warning that the device holds another account's progress. |
| Same account as last time | No question. Normal background sync and merge. |

"Has data" means at least one completed level, one saved map, or changed settings. A device with only default settings counts as empty.

### The dialog

It compares the two saves side by side, so the player can see which one is "the real one":

```
            This computer          Your cloud save
Levels      2 solved               400 solved
            (up to level 2)        (up to level 400)
My Maps     0                      3
Last played today, 14:02           3 Dec 2026
```

Choices (no option is preselected; Escape or closing the dialog means Cancel):

1. **Use my cloud save.** This computer's progress is replaced by the cloud save. Recommended by the dialog when the cloud is clearly ahead, as in the example.
2. **Combine both.** Every solved level and best score from both sides is kept, and maps from both sides are kept. Nothing is lost. Recommended when both sides have progress the other lacks.
3. **Keep this computer's progress.** The cloud save is replaced by this computer's data. This is the only choice that can remove cloud data, so it needs a second confirmation that names what will be removed ("400 solved levels and 3 maps will be removed from your cloud save").
4. **Cancel.** The player is signed out again and nothing changes on either side.

Rules:

- The dialog recommends one choice from the numbers (cloud far ahead: choice 1; device far ahead: choice 3; both have unique progress: choice 2), but the player picks.
- **Undo safety net:** before choice 1 or 3 replaces anything, the replaced side is backed up. For choice 1, the device's data is kept as a backup file the player can download from the result message and from Settings for 7 days. For choice 3, the old cloud save is copied to `users/{uid}/backups/{time}` for 30 days and can be restored from Settings. No choice in this dialog destroys data without a way back.
- After the choice, the device remembers the account (`uid`) it belongs to, and later syncs are automatic merges with no dialog.

### Signing out

Sign out asks: "Keep progress on this computer" or "Remove it from this computer (your cloud save keeps it)" (question 1). Removing waits for any pending push to finish first, so nothing unsynced is lost.

## Data model in Firestore

```
users/{uid}                  (no fields; the parent of the documents below)

users/{uid}/sync/state       one small document
  schemaVersion:      1
  updatedAt:          server timestamp
  progress:           { [levelId]: { bestMoves, completedAt, completions, bestTimeMs? } }
  lastPlayed:         { levelId, at }           at = ISO-8601
  settings:           { ...Settings, updatedAt }
  hints:              { count, anchorMs, updatedAt }
  deletedMaps:        { [mapDocId]: deletedAt } tombstones, pruned after 180 days

users/{uid}/backups/{time}   safety-net copy made before "Keep this computer's progress" replaces the cloud save
  createdAt, expiresAt (30 days), state (a copy of the state document), maps (map documents as JSON text)
  Large libraries are split across several backup documents to stay under 1 MB each.

users/{uid}/maps/{mapDocId}  one document per map
  schemaVersion: 1
  source:        "created" | "imported"
  savedAt:       ISO-8601
  levelJson:     string (the level as JSON text, at most 64 KB, re-validated on read)
```

- **`mapDocId`** is the level id encoded with `encodeURIComponent`, because Firestore document ids cannot contain `/` and imported ids are untrusted.
- Maps are separate documents so a large library never hits the 1 MB document limit. The `state` document stays small: about 100 bytes per completed level, so even 5,000 completed levels is about 0.5 MB.
- Everything read back from the cloud is untrusted. It goes through Zod schemas and, for maps, the same `validateLevel` used by import. Invalid entries are skipped and reported, never applied.

## Merge rules (pure functions, `src/services/cloud/merge.ts`)

| Data | Rule | Why |
| --- | --- | --- |
| Progress, per level | Fewest `bestMoves`, fastest `bestTimeMs`, earliest `completedAt`, highest `completions` | A record set on either device is kept. `completions` can undercount when both devices played between syncs; it is not shown to players, so this is accepted. |
| Last played | Newest `at` wins | Simple and harmless if clocks disagree. |
| Settings | Newest `updatedAt` wins, as one unit | Settings belong together (for example sound on and its volume). A device that never changed its settings has no `updatedAt`, so the cloud copy wins on a new device. |
| Hints | Newest `updatedAt` wins | **Changed from revision 1** ("keep the larger count"), which refunded spent hints: spend a hint, the tab regains focus before the push, the cloud's older full count wins. A device that never touched hints has no `updatedAt`, so the cloud copy wins. |
| Maps | Union by id. Same id on both sides: newer `savedAt` wins | Editing the same map on two devices between syncs keeps only the newer edit (documented limit). |
| Map deletes | A tombstone beats any copy saved before `deletedAt` | **Changed from revision 1:** tombstones are synced in the `state` document, so a map deleted on one device no longer comes back from another. |

Timestamps come from device clocks. A device with a badly wrong clock can win a settings or hints conflict it should lose. This is accepted for low-stakes data and noted in the docs. Progress does not depend on clocks.

## Sync flow

1. **Writes are transactional (new in revision 2).** Every push runs in a Firestore transaction: read the cloud `state`, merge local into it, write the result. Two devices pushing at the same moment therefore cannot overwrite each other's progress. Revision 1 overwrote the whole document and could lose a level completed on the other device.
2. **On sign-in:** compare the device with the cloud. If the choice dialog applies, wait for the player's choice; otherwise pull, merge, write locally and push.
3. **After a local change** (level completed, setting changed, hint spent, map saved or deleted): debounced push, about 3 seconds.
4. **When the tab becomes visible again** or the browser comes back online: pull and merge, at most once a minute.
5. **Before the page is hidden** (`visibilitychange` to hidden): flush any pending debounced push, so closing the tab right after finishing a level still syncs it.
6. **After a merge changes local data,** providers re-read storage through a small change-event emitter, so the UI updates without a reload.
7. **Failures never block play.** Errors set the panel status; the next trigger retries with backoff.

## Sign-in details (new in revision 2)

- Use `signInWithPopup` first. Fall back to `signInWithRedirect` when the popup is blocked, and on iOS home-screen (standalone) mode, where popups do not work.
- Modern browsers partition third-party storage, which breaks Firebase's redirect sign-in when the app and `authDomain` are on different domains. To avoid this, the Vercel deployment rewrites `/__/auth/*` to the Firebase auth handler, and `authDomain` is set to the app's own domain. This needs a small `vercel.json` and one more authorized redirect URI in Google Cloud.
- Request only the default Google scopes (basic profile and email). No extra permissions.
- **Personal data (question 2):** CarShift never writes the player's name, email or photo to Firestore and never shows the email; the name and photo are shown only to the player themselves in Settings (added later, see question 2). Firebase Authentication itself keeps the Google account's email in its user record; that is unavoidable with Google sign-in and is stated in the privacy policy. Only the account id (`uid`) is used by the app.

## Architecture and files

New:

- `src/services/cloud/cloud-config.ts`: reads `VITE_FIREBASE_*` and exposes `isCloudConfigured`.
- `src/services/cloud/firebase-client.ts`: lazy SDK loading, Google sign-in, and the Firestore implementation of a `CloudStore` interface.
- `src/services/cloud/snapshot.ts`: Zod schemas and types for the Firestore documents.
- `src/services/cloud/merge.ts`: the merge rules.
- `src/services/cloud/sync.ts`: pull, merge and transactional push, written only against `CloudStore`.
- `src/storage/change-events.ts`: tiny emitter used by repositories and the sync provider.
- `src/storage/sync-meta-repository.ts`: the account binding (`uid`), last sync time, local tombstones, and the `updatedAt` stamps for settings and hints.
- `src/app/providers/CloudSyncProvider.tsx` and `src/hooks/useCloudSync.ts`: status, user, and the sign-in, sign-out, sync-now and delete actions.
- `src/services/cloud/save-summary.ts`: pure functions that summarise a save (levels solved, highest level, maps, last played) and pick the recommended choice.
- `src/features/settings/CloudSavePanel.tsx`, `src/features/cloud/SyncChoiceDialog.tsx` (shown wherever the player signs in, including the one-time prompt) and `src/features/cloud/SignOutDialog.tsx`.
- `src/features/home/CloudStatusIcon.tsx` (question 7).
- A privacy policy screen (route `/privacy`) with English and Hebrew text.
- `firestore.rules`, `firebase.json`, `.env.example`, `vercel.json` (auth rewrite).
- `docs/cloud-sync.md` (how it works, setup steps, known limits) and a decision record in `docs/decisions/`.

Changed (small, additive):

- The progress, settings, hint and level repositories gain export and replace helpers and emit change events after writes. Their existing localStorage and IndexedDB formats do not change, so **no level or storage schema migration is needed**. The new sync metadata lives under its own key.
- `ProgressProvider`, `SettingsProvider` and `useHints` re-read when a remote merge is applied.
- `SettingsPage.tsx` mounts the panel. `en.json` and `he.json` get the new strings.
- `App.tsx` adds the provider.

## Security

- **Firestore rules:** a signed-in user can read and write only `users/{their uid}/**`. Everything else is denied. Rules check `schemaVersion`, field types and sizes (for example `levelJson` at most 64 KB), and allow only the two known collections.
- **App Check** with reCAPTCHA Enterprise, from the first release (question 7), so only the real CarShift site can call the backend. Enforced on Firestore and Authentication after a short monitoring period. Local development uses an App Check debug token.
- The Firebase web config is not a secret; it only identifies the project. Access control comes from Auth plus the rules.
- Imported and synced text is rendered as text, as today. Nothing from the cloud is evaluated.

## Cost and limits

- The Firebase free (Spark) tier allows 50,000 reads and 20,000 writes per day. With debounced writes (about one per completed level, per settings change and per map save), this covers thousands of daily players.
- If the app outgrows the free tier, Firebase stops serving requests rather than billing, unless the project is moved to the paid plan. Sync then fails gracefully and play is unaffected.

## Dependency and bundle

- **`firebase`** (modular SDK), the only new dependency. It uses `firebase/auth` and **`firebase/firestore/lite`**, the smaller REST-based Firestore client. It supports transactions and has no offline cache, which this app does not need because local storage is already the offline copy.
- Loaded lazily, so players who never sign in download none of it. The first-load size of the main bundle should not change; this will be measured before and after.

## Setup steps outside the code

1. Create a Firebase project (question 3: who does this).
2. In Authentication, turn on the **Google** provider, and set the OAuth consent screen's app name, support email, home page and privacy policy link.
3. Create a Firestore database (region close to the players, for example `europe-west1`) and deploy `firestore.rules`.
4. Add authorized domains: `localhost`, `carshift-roan.vercel.app`, and any custom domain. Vercel preview URLs change on every deploy, so sign-in is not supported on previews unless a fixed preview domain is added.
5. Add the `VITE_FIREBASE_*` values to Vercel (Production) and to a local `.env.local`.

## Testing

- **Unit:**
  - Every merge rule, including missing `bestTimeMs`, equal values, a missing `updatedAt`, tombstones, and corrupt cloud data.
  - The sync routine against a fake `CloudStore`: first sign-in, repeat sync, two devices pushing concurrently, offline failure and retry, account switch, flush on hide.
  - The choice dialog's decision table: when it is shown and when it is skipped (empty device, empty cloud, same account, different account), what each of the four choices writes on each side, the backups made before a replace, and the recommendation it picks (for example, 400 cloud levels against 2 local levels recommends "Use my cloud save").
- **Component:** the Cloud save panel in every state, the choice dialog (including the second confirmation and Cancel), and the sign-out dialog, in English and Hebrew (RTL).
- **Emulator:** the Firestore rules tested against the Firebase emulator (only your own data can be read or written; oversized and malformed writes are rejected).
- **Manual, real Firebase:** two browsers on one account, progress and a map travel both ways; the 400-versus-2 case shows the choice dialog with the right numbers; a second Google account on the same browser shows the dialog with the other-account warning; an iPhone home-screen install can sign in.
- Quality gates as always: typecheck, lint, the full test suite and build, plus a bundle-size check.

## Phases

1. **Foundation:** change-event emitter, sync metadata, repository helpers, snapshot schemas and the pure merge logic with tests. No Firebase, so it is all verifiable offline.
2. **Sync routine:** `sync.ts`, the save summaries, the choice-dialog decision table and the provider against a fake store, with tests.
3. **Firebase wiring:** lazy client, Google sign-in (popup and redirect), the Firestore-lite store, rules with emulator tests, `vercel.json`, env config. Needs the Firebase project.
4. **UI:** the Cloud save panel, the choice and sign-out dialogs, the home-screen status icon, the one-time sign-in prompt, the privacy page and translations, with tests. App Check setup.
5. **Docs:** decision record, CLAUDE.md, README, `docs/cloud-sync.md`.
6. **Real-world check:** the manual tests above, then deploy with the Vercel env vars.

Each phase ends with passing quality gates and is committed separately (when you ask), so it can be reviewed on its own.

## Questions for you

All questions were answered on 2026-12-08.

### 1. Shared devices: what does Sign out do with the data on the device?

Today the plan keeps local progress after sign-out. On a family tablet that means the next person sees the previous player's progress (they are offered a choice when they sign in, see "Account binding", but they still see it before signing in).

- **A. Keep local data (recommended for personal phones).** Simple; matches "local-first".
- **B. Ask on sign-out:** "Keep progress on this device" or "Remove it from this device (it stays in your cloud save)".
- **My recommendation:** B. It costs one small dialog and handles shared devices properly.
- **Answer (2026-12-08):** B. Ask on sign-out.

### 2. Children and privacy: who is this sign-in for?

The brief says CarShift is for children too. Signing in with Google means storing a Google account id, name and email. That raises real obligations:

- A **privacy policy** page is needed in any case (Google's sign-in consent screen asks for it).
- Children under 13 (16 in some EU countries) have Google accounts only through Family Link, and laws such as COPPA and GDPR add parental-consent rules when a service knowingly collects their data.

Options:

- **A.** Sign-in is presented as optional, for players 13 and over (stated next to the button and in the privacy policy). Children keep playing without an account, which is already fully supported.
- **B.** Store less: keep only the account id, never the name or email (the panel shows "Signed in with Google" with no personal details).
- **C.** A and B together.
- **My recommendation:** C. It is the lowest-risk choice for a children-friendly game. This is not legal advice; if CarShift becomes commercial, have the privacy policy reviewed.
- **Answer (2026-12-08):** C. Labelled for players 13 and over, and only the account id is stored.
- **Changed later (2026-12-08, project owner):** the signed-in panel now shows the player's own Google name and photo. They are read at runtime, held in memory only, never stored or written to Firestore; the email is still never read. The sign-in label and the "account id only" storage rule stand.

### 3. Who creates the Firebase project?

- **A.** I create it through the connected Firebase tools. I will confirm the project id and region with you first, and you then turn on Google sign-in and fill in the consent screen (I cannot do those steps).
- **B.** You create it in the Firebase console and send me the web config values.
- **My recommendation:** A.
- **Proposed project id:** `carshift-game` (or tell me another).
- **Proposed Firestore region:** `europe-west1` (Belgium). The players are likely in Israel and Europe. **Note:** the region cannot be changed later.
- **Answer (2026-12-08):** A. I create it, project id `carshift-game`, region `europe-west1`. I will still confirm before running the create step.

### 4. Deleting data: how far should "Delete" go?

- **A. Delete cloud data:** erases the documents under the player's account, keeps the Google sign-in record in Firebase.
- **B. Delete my account:** erases the data and also the Firebase user record (requires a fresh sign-in just before, a Firebase security rule).
- **C. Neither** (players contact you instead).
- **My recommendation:** B, with a confirmation dialog. It is the complete answer to "remove everything about me" and is barely more work than A. Local data on the device is never touched by it.
- **Answer (2026-12-08):** B. Delete my account.

### 5. Settings across devices

Settings (language, sound, volume, motion, contrast, timer, music) sync as one unit and the newest copy wins. On a new phone, signing in applies the player's saved language and sound.

- **A.** Sync settings as planned.
- **B.** Sync only progress, hints and maps; settings stay per device. Useful if one device is a quiet work laptop and the other is a phone.
- **My recommendation:** A, but tell me if B matches how you play.
- **Answer (2026-12-08):** A. Settings sync.

### 6. Hints across devices

With hints synced, the allowance is shared by the account: 5 hints in total, not 5 per device. That makes the limit meaningful, but someone who cares can still sign out to get a local, unsynced allowance.

- **Is a shared, per-account allowance what you want?** (Recommended: yes.)
- **Answer (2026-12-08):** Yes, shared per account.

### 7. Small extras (mark any you want)

- [x] A small cloud status icon on the home screen, not only in Settings.
- [x] Ask to sign in once, after the player's first few completed levels ("Keep your progress safe?"). Never shown again after "No thanks". Not shown when cloud save is not configured.
- [x] App Check from day one, instead of after the first release.
- **Answer (2026-12-08):** all three.

## Changes from revision 1

- **Concurrent writes:** pushes are now Firestore transactions. Revision 1 overwrote the whole document and could lose a level completed on another device.
- **Hints:** newest-wins instead of larger-count-wins, which refunded spent hints after a focus-triggered pull.
- **Deleted maps:** tombstones are synced, so deletes no longer come back from another device.
- **Device and cloud disagree:** added the choice dialog (use cloud save, combine, keep this device, cancel) with side-by-side numbers, a recommendation, and a backup before any replace. It covers the "400 levels on the old computer, 2 on the new one" case and a second person signing in on a shared device. Revision 1 merged silently.
- **Sign-in on modern browsers:** added the `/__/auth` rewrite and redirect fallback (redirect sign-in breaks across domains under storage partitioning, and popups fail on iOS home-screen apps).
- **Bundle:** `firestore/lite` instead of full Firestore.
- **Flush on hide:** a level finished just before closing the tab is no longer lost from the cloud.
- **Privacy:** added the privacy policy page and the children question.
- **Firestore ids:** map ids are encoded, since untrusted imported ids could contain `/`.
- **Scope and cost:** added explicit out-of-scope items and free-tier limits.
