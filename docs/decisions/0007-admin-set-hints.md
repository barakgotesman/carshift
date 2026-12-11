# 0007 - Admin action: set a player's hints

## Status
Accepted (project owner, 2026-12-11). Extends 0006 (admin panel), which was read only and listed "grant hints" as a later option needing its own decision.

## Context
The owner wants to refill a player's hints from the admin panel (for support, and to test the hint flow). Editing `users/{uid}/sync/state` by hand in the Firebase console is error prone: a count above the maximum (7) made the whole save unreadable, so that player's cloud sync failed with "Something went wrong with cloud save".

## Decision
- **One action: `set-hints`.** `POST /api/admin` with `{ "action": "set-hints", "uid": "...", "count": 0..7 }`. The panel shows a "Set hints" box (default 7, so one press fills the stock) in each player's details.
- **Same gate as the list.** Verified, non-revoked sign-in token, uid in `ADMIN_UIDS`, same 403 for every refusal, same per-admin rate limit. Validation (id shape, whole number 0 to `MAX_HINTS`) runs only after the admin check, so a stranger learns nothing from a 400.
- **Writes only `hints`.** `{ count, anchorMs: now, updatedAt: now }` through a transaction `update` on `sync/state`, so progress and achievements written by the player's device are never overwritten. If the account or the state document does not exist the server answers 404 and writes nothing: a state document holding only `hints` would fail the app's schema and read as damaged.
- **How it reaches the device.** The existing merge keeps the newest `hints.updatedAt`, so the device takes the new stock at its next sync; a hint the player spends afterwards has a newer stamp and wins. Nothing changes in the cloud schema, the merge or `firestore.rules`.
- **Record.** One server log line (`admin set-hints by <admin uid> for <player uid>: <count>`), visible in the Vercel runtime logs only. Account ids and the number, never names or emails. No in-app audit trail; add one only if it is needed.

## Consequences
- The admin panel is no longer purely read only; CLAUDE.md sections 2, 21 and 28 say so.
- Any further admin action (deleting a player's cloud data, etc.) still needs its own decision.
- Runtime logs expire, so the log line is a debugging aid, not an audit record.
