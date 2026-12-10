# 0006 - Owner-only admin panel (read only, account ids)

## Status
Accepted (project owner, 2026-12-10). Adds one server function to the rule in CLAUDE.md section 2. Builds on 0003 (optional cloud save), 0004 (friend hints) and 0005 (achievements).

## Context
The owner wants to see how signed-in players are doing (how far they got, their achievements, where they get stuck) to understand and improve the game. The data is already in Firestore (`users/{uid}/sync/state`), but the security rules let a player read only their own documents, so the browser of the owner cannot read other players' saves.

## Decision
- **Read only.** The first version has no actions (no granting hints, no deleting data).
- **Account ids only.** Players are listed by account id (uid). The server never reads or returns emails, names or photos, so the "never read the email" rule (sections 21 and 28) stays true. Each player sees their own id in the personal area (`#/me`), muted, with a tooltip that it is for support, so a player can quote it when asking for help.
- **Only players with cloud save are visible.** No anonymous tracking or analytics is added. Players who never sign in are not counted, and the panel says so.
- **One Vercel Function, `api/admin.ts`.** It verifies the caller's Firebase ID token (including revocation), then allows only uids listed in the server setting `ADMIN_UIDS` (comma separated, Vercel Production, not a `VITE_` variable). Every refusal returns the same 403 so nothing reveals which check failed. Rules live in `api/_lib/admin-core.ts` and are tested without Firebase. It reads accounts with `listUsers` (sign-in dates) and each `sync/state` with one batched `getAll`, validating every field because the documents are written by players' devices. At most 2000 players are returned per call.
- **Client:** lazy route `#/admin` (English only). Anyone the server refuses, signed in or not, sees the ordinary "not found" page. Stats (cleared levels, the level a player is up to, stars, achievement holders, levels where players wait) are computed in the browser with the same pure game code players see (`unlock.ts`, `stars.ts`, `level-optimals.ts`). CSV export neutralises spreadsheet formulas.
- **Privacy text** (both languages) now says the owner can view signed-in players' progress, achievements and hints by account id.
- **No Firestore rule changes.** Admin access bypasses the rules, which stay closed to every client.

## Consequences
- New Vercel Production variable `ADMIN_UIDS` (set for the owner's account). Changing it needs a redeploy.
- The data is a snapshot of each player's current save, not an event log: no session length, retries per level or time of day.
- Beyond roughly 1000 players the single response and the client-side maths should move to server-side aggregation.
- Possible later: actions (grant hints, delete a player's cloud data), which need their own decision.
