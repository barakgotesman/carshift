# 0004 - Ask a friend for a hint (private link and a small server)

## Status
Accepted (project owner, 2026-12-08). Adds one server component to the "no backend" rule in CLAUDE.md section 2, for this one feature only. Builds on 0003 (optional cloud save).

## Context
A player stuck on a level can spend a hint, but hints are limited. The owner wants a signed-in player to be able to ask a friend for one: the player shares a private link, and when a friend opens it and presses a button the player gets a hint. The friend needs no account.

This cannot be done from the browser alone. A friend has no account, and a player's own data can only be written by that player, so something trusted must record "a friend helped". It also cannot enforce limits per network address: Firestore rules cannot see IP addresses.

## Decision
- **Hint allowance** goes from 5 to **7** (`MAX_HINTS`). Recharge is unchanged: one hint per 2 hours. Saved data stays valid, so no migration is needed.
- **Friend hints:** at most **3 per player in any rolling 24 hours** (not a calendar day), and **one hint per friend visit**. The same friend (same network) can help the same player once per 24 hours.
- **Link:** `https://<site>/#/help/<token>`, a random 128-bit token. Only signed-in players can have one. One link per player; "New link" revokes the old one. The hash route means the token never reaches a web server log.
- **Two Vercel Functions** (the one new server component), in `api/`:
  - `POST /api/hint-link` (signed in): returns or rotates the player's token.
  - `POST /api/hint-gift` (anyone): a friend presses "Give a hint".
  They use `firebase-admin` to write Firestore. All rules are in `api/_lib/hint-gift-core.ts` and tested without Firebase.
- **Gift ledger:** the server writes `users/{uid}/hintGifts/{id}`. Clients cannot create gifts (rules). The signed-in player's device claims each gift once in a transaction during sync, adds it to the local allowance (capped at 7), and the hint then syncs like any other change. Local storage stays the source of truth.
- **Abuse protection, cheapest first:**
  1. Vercel Firewall rate-limit rule on `/api/hint-gift` (before the function runs).
  2. Body size, method and token shape are checked before any database call.
  3. A per-instance in-memory limit (30 per minute per address).
  4. A shared per-address limit in Firestore (10 per minute and 40 per hour), then the lookup and the transaction.
  Addresses are never stored: only an HMAC (keyed with a server secret). IPv6 addresses are grouped by /64. The address comes from Vercel's own `x-vercel-forwarded-for` header, which a client cannot set.
- **Press, not page load.** The friend page calls the server only when the button is pressed, so link previews and bots that fetch the address give nothing away.

## Consequences
- New dependency: `firebase-admin` (server only, never in the browser bundle).
- New secrets in the Vercel project (Production): `FIREBASE_SERVICE_ACCOUNT` (service-account JSON) and `HINT_IP_SECRET` (long random string). Neither is a `VITE_` variable, so neither can reach the browser.
- New Firestore collections: `hintLinks`, `hintLinkOwners`, `hintVisitors`, `hintRateLimits` (server only; no client can read or write them) and `users/{uid}/hintGifts` (the player reads and claims). `deleteAll` (account deletion) removes the player's gifts. The server-only documents are small and hashed; a Firestore TTL policy on them would tidy them automatically if billing is ever enabled.
- Privacy page gains a "Hints from friends" section (English and Hebrew).
- Honest limits: network-address limits slow floods and casual abuse but cannot stop someone with many addresses; people on one shared network (a school, a mobile carrier) share limits; hints are stored on the device, so this paces gifting and protects the database but is not anti-cheat. If the free Firestore quota is a concern, the firewall rule and the in-memory limit exist so a flood never reaches the database.
- Hints credited while the owner has a full allowance are clamped (lost). The server cannot see the local allowance.
- A gift is claimed before it is credited locally. If the app were killed in that instant the hint would be lost; the window is a few milliseconds and the loss is one hint.
