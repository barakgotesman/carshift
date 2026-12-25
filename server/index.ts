/**
 * CarShift "Play together" server (hosted on Railway).
 *
 * A plain Node HTTP server with one WebSocket endpoint (`/ws`) and a health check (`/health`).
 * All rules live in the shared pure modules (`src/game/multiplayer`, the gameplay engine and the
 * solver); this file only wires them to the network. Rooms exist in memory only: a restart (for
 * example a deploy) closes them, and players are told so.
 *
 * Settings (environment variables):
 * - `PORT`: set by Railway.
 * - `ALLOWED_ORIGINS`: comma-separated web origins that may connect (the game's sites).
 */
import { randomBytes, randomInt } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { BUILT_IN_LEVELS } from "../src/data/level-packs";
import { LEVEL_OPTIMALS } from "../src/data/level-optimals";
import { MAX_MESSAGE_BYTES } from "../src/game/multiplayer/protocol";
import { solveLevel } from "../src/game/solver";
import { Hub, type Peer } from "./hub";
import { AddressCounter } from "./limits";

/** Same budget as the single-player hint key, so a hint always arrives quickly. */
const HINT_BUDGET = { maxVisitedStates: 200_000, timeLimitMs: 3_000 } as const;
/** Sites allowed to connect when `ALLOWED_ORIGINS` is not set. */
const DEFAULT_ORIGINS = [
  "https://carshift-roan.vercel.app",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:3000",
];
/** Connections one network address may hold (8 phones behind one home router fit easily). */
const CONNECTIONS_PER_ADDRESS = 24;
/** A connection that answers no ping for this long is dropped. */
const HEARTBEAT_MS = 30_000;

const port = Number(process.env.PORT ?? 8787);
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS ?? DEFAULT_ORIGINS.join(","))
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

const hub = new Hub({
  now: () => Date.now(),
  random: () => randomInt(0, 1_000_000) / 1_000_000,
  roomDeps: () => ({
    newId: () => randomBytes(6).toString("base64url"),
    newToken: () => randomBytes(24).toString("base64url"),
    random: () => randomInt(0, 1_000_000) / 1_000_000,
    levels: BUILT_IN_LEVELS,
    optimals: LEVEL_OPTIMALS,
  }),
  // solveLevel yields between slices, so one long search never freezes the other rooms.
  solveHint: async (job) => (await solveLevel(job.level, HINT_BUDGET)).solution?.[0] ?? null,
  maxRooms: 500,
  maxRoomsPerAddress: 5,
});

const connections = new AddressCounter(CONNECTIONS_PER_ADDRESS);

/**
 * Reads the caller's address. Railway puts the real one first in `X-Forwarded-For`.
 * It is kept in memory only, for the limits, and never logged.
 *
 * @param request - The upgrade request.
 * @returns The address.
 */
function addressOf(request: IncomingMessage): string {
  const forwarded = request.headers["x-forwarded-for"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim();
  return first || request.socket.remoteAddress || "unknown";
}

const http = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify({ ok: true, rooms: hub.roomCount }));
    return;
  }
  response.writeHead(404, { "content-type": "text/plain" });
  response.end("Not found");
});

const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });

http.on("upgrade", (request, socket, head) => {
  // Only the game's own sites may open a room connection; anything else is turned away here.
  const origin = request.headers.origin ?? "";
  const path = (request.url ?? "").split("?")[0];
  if (path !== "/ws" || !allowedOrigins.has(origin)) {
    socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  const address = addressOf(request);
  if (!connections.acquire(address)) {
    socket.write("HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, (ws) => {
    attach(ws, address);
  });
});

/**
 * Connects one WebSocket to the hub.
 *
 * @param ws - The socket.
 * @param address - Its network address.
 */
function attach(ws: WebSocket, address: string): void {
  let alive = true;
  const peer: Peer = {
    address,
    send: (text) => {
      if (ws.readyState === ws.OPEN) ws.send(text);
    },
    close: () => ws.close(4000, "replaced"),
  };
  hub.open(peer);
  ws.on("pong", () => {
    alive = true;
  });
  // Protocol-level pings find phones that vanished without closing (lost signal, locked screen).
  const heartbeat = setInterval(() => {
    if (!alive) {
      ws.terminate();
      return;
    }
    alive = false;
    ws.ping();
  }, HEARTBEAT_MS);
  ws.on("message", (data, isBinary) => {
    if (isBinary) return;
    hub.message(peer, data.toString());
  });
  ws.on("close", () => {
    clearInterval(heartbeat);
    connections.release(address);
    hub.close(peer);
  });
  ws.on("error", () => ws.terminate());
}

const ticker = setInterval(() => hub.tick(), 500);

http.listen(port, () => {
  // Startup line only: no player data is ever logged.
  console.log(`CarShift multiplayer listening on ${port}`);
});

/** Tells everyone the server is going away, then exits (Railway sends SIGTERM on deploy). */
function stop(): void {
  clearInterval(ticker);
  hub.shutdown();
  wss.close();
  http.close(() => process.exit(0));
  // Do not hang a deploy on a socket that will not close.
  setTimeout(() => process.exit(0), 3_000).unref();
}

process.on("SIGTERM", stop);
process.on("SIGINT", stop);
