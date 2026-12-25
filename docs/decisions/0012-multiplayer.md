# 0012: Play together (multiplayer)

Status: accepted (owner request, 2026-12-25).

## Decision

CarShift gets a **Play together** mode with two kinds of match, hosted on a small **Railway** server:

- **Race (VS).** Every player plays the same playlist on their own board. A live panel shows each player's
  progress bar and status ("Level 2 · 5 moves", "Finished · 1:23") and a feed ("Avi restarted level 3",
  "Dana cleared level 2 in 14 moves"). The first to finish wins; others rank by levels done, then fewer moves.
- **Together (co-op).** One shared board. Pressing a car locks it to that player: the others see it ringed in
  the holder's colour, cannot drag it, and see the drag live. Undo and redo are free for anyone; restarting a
  level goes to a vote.

Owner choices (2026-12-25):

- **Anyone can join with a typed nickname** (no account). The nickname lives only in the server's memory. A player
  signed in with Google gets their first name filled in (editable); it is read at runtime and never stored in the
  browser (CLAUDE.md section 28), and is sent only when they create or join a room.
- **Room settings by the host:** mode; hand-picked bundled levels or random ones (count, one or several
  difficulty bands, easiest first or mixed); VS hints per player 0-7 for the whole match; time limit none, 5, 10,
  15 or 20 minutes. At most **8 players** per room, playlists of up to 10 levels. A match needs at least
  **2 connected players** to start (the server refuses a solo start; the lobby says it is waiting).
- **Co-op hints:** the host sets the team's shared stock, **0-7** (changed from a fixed 7 the same day, owner
  request), using the same setting as VS hints. A request opens a vote ("Dana wants to use a team hint. Do you
  agree?") that passes with **more than half of the connected players within 20 seconds**; the asker counts as
  yes, silence as no. Restart uses the same vote.
- **Personal hints, progress, stars, gold, achievements and the daily goal are never touched by multiplayer.**

## How it works

- The server (`server/`) is plain Node with `ws`. It imports the shared pure modules: the room rules
  (`src/game/multiplayer/room-core.ts`), the gameplay engine and history reducer, the solver and the bundled
  levels, so a match can never follow different rules from the single-player game. Every move is checked on
  the server; hints are solved there with the same budget as single player.
- The browser shows a move at once and falls back to the server's board once the server has answered it
  (action numbers `seq`/`ackSeq`). The server is the source of truth.
- All messages are validated with Zod on both sides (`src/game/multiplayer/protocol.ts`).
- **Ping:** every 5 s each browser times a keep-alive round trip and reports it with the next one; the server
  shares it (rounded, only when it moves 15 ms or more) and the lobby shows it beside each name as signal bars
  plus the number in ms.
- Built with a Vite SSR build into `server-dist/index.js`; deployed by Railway from the GitHub repository
  (`railway.json`, health check `/health`). The site reads the server address from `VITE_MULTIPLAYER_URL`;
  without it the screen says multiplayer is not available.

## Edge cases

| Situation | Behaviour |
|---|---|
| Host leaves | The player seated longest who is still connected becomes host. |
| Host's connection drops | Kept as host for 15 s (a reload keeps the role), then handed over. |
| Any player drops | Seat kept 60 s; the tab takes it back with a secret token (sessionStorage). Co-op locks are released at once. |
| Player leaves for good | Removed in the lobby; kept as "left" in a match so the results still show them. |
| Vote while players drop | The majority is counted over the players still connected. |
| Join after the start | Co-op: allowed. VS: refused (only a dropped player can return). |
| Last racer still playing leaves | The race ends (everyone left has finished). |
| Everyone gone | The room is forgotten after the 60 s seats expire; an idle lobby closes after 30 min; no room lives over 3 h. |
| Server restart (deploy) | Rooms are lost; players are told the room closed. |
| A held car is never let go | The lock expires after 10 s without a drag. |

Abuse limits: 8 KB messages, a per-connection rate limit (burst 60, 40/s), 24 connections and 5 open rooms per
network address, 500 rooms in total, and only the game's own sites may connect (`ALLOWED_ORIGINS`).

## Consequences

- A third server-side piece besides the cloud save and the friend-hint functions. It keeps **no data on disk
  and logs nothing about players**; nicknames and network addresses exist only in memory while a room is open.
  The privacy page says so.
- Browser storage: `carshift.mp-seat` (sessionStorage: room code, player id, secret) and `carshift.mp-name`
  (localStorage: last nickname). Nothing is synced to the cloud. No existing storage format changed.
- The board gained optional co-op props (`holds`, `onGrab`, `onDragMove`, `onRelease`, `showRemoteDrag`) and the
  renderer a hold ring; single player is unchanged.
- Known limits: rooms do not survive a server restart; one server instance holds every room (no horizontal
  scaling); the server clock drives timers, and browsers correct for their own clock offset.
- Tests: `tests/multiplayer/room-core.test.ts`, `protocol.test.ts`, `hub.test.ts`.
