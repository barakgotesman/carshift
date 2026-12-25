# Play together: how to run it

Product rules and reasons: `docs/decisions/0012-multiplayer.md`.

## Pieces

| Where | What |
|---|---|
| `src/game/multiplayer/protocol.ts` | Message schemas (Zod), limits, room snapshot types. Shared by browser and server. |
| `src/game/multiplayer/room-core.ts` | The rules of one room, pure (clock and ids injected). |
| `src/game/multiplayer/standings.ts` | VS ranking and progress. |
| `server/hub.ts` | Rooms, connections, broadcasting, hint jobs (no `ws` import, tested with fakes). |
| `server/limits.ts` | Rate limit and per-address counters. |
| `server/index.ts` | HTTP `/health`, WebSocket `/ws`, origin check, heartbeat, shutdown. |
| `src/services/multiplayer/room-client.ts` | Browser connection with reconnect. |
| `src/features/multiplayer/` | Entry, lobby, VS, co-op and results screens. |

## Local development

```sh
npm run dev:server                                         # builds and runs the server on :8787
VITE_MULTIPLAYER_URL=ws://localhost:8787/ws npm run dev    # the game, pointed at it
```

Or put `VITE_MULTIPLAYER_URL=ws://localhost:8787/ws` in `.env.local`. Open two tabs (each tab is its own player:
the seat is kept in sessionStorage). The server accepts `http://localhost:5173`, `:4173` and `:3000` by default.

## Railway

- Service built from this GitHub repository, root directory `/`. `railway.json` sets the build
  (`npm run build:server`), the start command (`npm run start:server`) and the `/health` check.
- Variables: `ALLOWED_ORIGINS` (comma separated, e.g. `https://carshift-roan.vercel.app`). `PORT` is set by
  Railway. No secrets are needed.
- A public domain on the service gives the address; the game connects to `wss://<domain>/ws`.

## Vercel

- Production variable `VITE_MULTIPLAYER_URL=wss://<railway domain>/ws` (not secret; add it with
  `--no-sensitive`), then redeploy the site so the build picks it up.

## Checks

- `npx vitest run tests/multiplayer` (rules, protocol, hub).
- `curl https://<railway domain>/health` answers `{"ok":true,"rooms":N}`.
