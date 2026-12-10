// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  handleAdmin,
  isAdmin,
  parseAdminUids,
  toAdminPlayer,
  type AdminDb,
  type AdminEnv,
} from "../api/_lib/admin-core";
import { MemoryLimiter } from "../api/_lib/hint-gift-core";

const OWNER = "owner-uid";
const T0 = 1_800_000_000_000;

/** A fake database: tokens map to account ids, and `listCalls` proves refused requests never read players. */
function makeEnv(adminUids: string[] = [OWNER]) {
  const uids = new Map<string, string>([
    ["owner-token", OWNER],
    ["other-token", "someone-else"],
  ]);
  const state = { listCalls: 0 };
  const db: AdminDb = {
    async verifyIdToken(token) {
      return uids.get(token);
    },
    async listPlayers() {
      state.listCalls += 1;
      return { players: [toAdminPlayer({ uid: "u1" }, undefined)], truncated: false };
    },
  };
  const env: AdminEnv = { db, adminUids };
  return { env, state };
}

describe("parseAdminUids", () => {
  it("trims and drops empties, keeping case", () => {
    expect(parseAdminUids(" AbC, ,dEf ,")).toEqual(["AbC", "dEf"]);
  });
  it("gives an empty list when the setting is missing", () => {
    expect(parseAdminUids(undefined)).toEqual([]);
  });
});

describe("isAdmin", () => {
  it("accepts a listed id only, exactly", () => {
    expect(isAdmin("owner-uid", ["owner-uid"])).toBe(true);
    expect(isAdmin("Owner-uid", ["owner-uid"])).toBe(false);
    expect(isAdmin("x", [])).toBe(false);
  });
});

describe("handleAdmin", () => {
  /** Calls the handler with a fresh limiter. */
  const call = (env: AdminEnv, authorization: string | null, limiter = new MemoryLimiter()) =>
    handleAdmin(env, { authorization, nowMs: T0 }, limiter);

  it("returns the players to the owner", async () => {
    const { env, state } = makeEnv();
    const reply = await call(env, "Bearer owner-token");
    expect(reply.status).toBe(200);
    expect((reply.body as { players: unknown[] }).players).toHaveLength(1);
    expect(state.listCalls).toBe(1);
  });

  it("answers a check without reading any player", async () => {
    const { env, state } = makeEnv();
    const reply = await handleAdmin(env, { authorization: "Bearer owner-token", nowMs: T0, check: true }, new MemoryLimiter());
    expect(reply).toEqual({ status: 200, body: { admin: true } });
    expect(state.listCalls).toBe(0);
  });

  it("refuses a check from a non-admin like any other request", async () => {
    const { env } = makeEnv();
    const reply = await handleAdmin(env, { authorization: "Bearer other-token", nowMs: T0, check: true }, new MemoryLimiter());
    expect(reply.status).toBe(403);
  });

  it.each([
    ["no header", null],
    ["a malformed header", "owner-token"],
    ["an unknown token", "Bearer not-a-real-token"],
    ["another player", "Bearer other-token"],
  ])("refuses %s with the same 403 and reads no players", async (_name, header) => {
    const { env, state } = makeEnv();
    const reply = await call(env, header);
    expect(reply).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(state.listCalls).toBe(0);
  });

  it("fails closed when no admin is configured", async () => {
    const { env, state } = makeEnv([]);
    expect((await call(env, "Bearer owner-token")).status).toBe(403);
    expect(state.listCalls).toBe(0);
  });

  it("rate limits the admin, but never counts strangers", async () => {
    const { env } = makeEnv();
    const limiter = new MemoryLimiter();
    for (let i = 0; i < 100; i++) await call(env, "Bearer other-token", limiter);
    expect((await call(env, "Bearer owner-token", limiter)).status).toBe(200);
    let last = 200;
    for (let i = 0; i < 40; i++) last = (await call(env, "Bearer owner-token", limiter)).status;
    expect(last).toBe(429);
  });
});

describe("toAdminPlayer", () => {
  it("returns an empty record for a player with no save", () => {
    expect(toAdminPlayer({ uid: "u" }, undefined)).toEqual({ uid: "u", progress: {}, achievements: {}, counters: {} });
  });

  it("keeps good fields and drops malformed ones", () => {
    const player = toAdminPlayer(
      { uid: "u" },
      {
        progress: { "starter-01": { bestMoves: 4, completions: 2 }, bad: { bestMoves: "x" }, worse: 5 },
        lastPlayed: { levelId: "easy-03", at: "2026-12-01T10:00:00.000Z" },
        hints: { count: 3, updatedAt: "2026-12-02T10:00:00.000Z" },
        achievements: { unlocked: { first: "2026-12-01T10:00:00.000Z", broken: "nope" }, counters: { noHintRuns: 4, x: "y" } },
      },
    );
    expect(player.progress).toEqual({ "starter-01": [4, 2] });
    expect(player.lastPlayed).toEqual({ levelId: "easy-03", at: "2026-12-01T10:00:00.000Z" });
    expect(player.hints).toBe(3);
    expect(player.achievements).toEqual({ first: "2026-12-01T10:00:00.000Z" });
    expect(player.counters).toEqual({ noHintRuns: 4 });
  });

  it("survives a document that is not an object", () => {
    expect(toAdminPlayer({ uid: "u" }, "garbage").progress).toEqual({});
    expect(toAdminPlayer({ uid: "u" }, [1, 2]).progress).toEqual({});
  });
});
