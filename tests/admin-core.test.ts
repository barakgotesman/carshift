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
import { MAX_HINTS } from "../src/game/hints/hint-stock";
import { parseCloudState } from "../src/services/cloud/snapshot";

const OWNER = "owner-uid";
const T0 = 1_800_000_000_000;

/** A fake database: tokens map to account ids, and `listCalls` proves refused requests never read players. */
function makeEnv(adminUids: string[] = [OWNER]) {
  const uids = new Map<string, string>([
    ["owner-token", OWNER],
    ["other-token", "someone-else"],
  ]);
  const state = { listCalls: 0, writes: [] as { uid: string; count: number; nowMs: number }[] };
  const db: AdminDb = {
    async verifyIdToken(token) {
      return uids.get(token);
    },
    async listPlayers() {
      state.listCalls += 1;
      return { players: [toAdminPlayer({ uid: "u1" }, undefined)], truncated: false };
    },
    async setHints(uid, count, nowMs) {
      if (uid === "ghost") return "no-player";
      if (uid === "empty") return "no-save";
      state.writes.push({ uid, count, nowMs });
      return "ok";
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

describe("handleAdmin set-hints action", () => {
  /** Runs the action with a fresh limiter. */
  const act = (env: AdminEnv, authorization: string | null, uid: unknown, count: unknown) =>
    handleAdmin(env, { authorization, nowMs: T0, action: { kind: "set-hints", uid, count } }, new MemoryLimiter());

  it("sets the stock for the admin and passes the time through", async () => {
    const { env, state } = makeEnv();
    const reply = await act(env, "Bearer owner-token", "u1", MAX_HINTS);
    expect(reply).toEqual({ status: 200, body: { ok: true, hints: MAX_HINTS } });
    expect(state.writes).toEqual([{ uid: "u1", count: MAX_HINTS, nowMs: T0 }]);
    expect(state.listCalls).toBe(0);
  });

  it("accepts 0 and every value up to the maximum", async () => {
    const { env, state } = makeEnv();
    for (const count of [0, 1, MAX_HINTS]) expect((await act(env, "Bearer owner-token", "u1", count)).status).toBe(200);
    expect(state.writes).toHaveLength(3);
  });

  it.each([
    ["no header", null],
    ["an unknown token", "Bearer nope"],
    ["another player", "Bearer other-token"],
  ])("refuses %s with the same 403 and writes nothing", async (_name, header) => {
    const { env, state } = makeEnv();
    expect(await act(env, header, "u1", MAX_HINTS)).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(state.writes).toEqual([]);
  });

  it.each([
    ["above the maximum", "u1", MAX_HINTS + 1],
    ["negative", "u1", -1],
    ["fractional", "u1", 2.5],
    ["a string", "u1", "7"],
    ["not a number", "u1", Number.NaN],
    ["a missing count", "u1", undefined],
    ["a missing uid", undefined, 3],
    ["an empty uid", "", 3],
    ["a uid with a slash", "a/b", 3],
    ["a uid that is too long", "x".repeat(129), 3],
  ])("rejects %s with 400 and writes nothing", async (_name, uid, count) => {
    const { env, state } = makeEnv();
    expect(await act(env, "Bearer owner-token", uid, count)).toEqual({ status: 400, body: { error: "bad-request" } });
    expect(state.writes).toEqual([]);
  });

  it("writes a hints field the app's own cloud schema accepts", async () => {
    const { env, state } = makeEnv();
    await act(env, "Bearer owner-token", "u1", 3);
    const { count, nowMs } = state.writes[0]!;
    // The exact shape `admin-panel-db.ts` stores next to a player's other fields.
    const doc = { schemaVersion: 1, progress: {}, deletedMaps: {}, hints: { count, anchorMs: nowMs, updatedAt: new Date(nowMs).toISOString() } };
    expect(parseCloudState(doc)?.hints?.stock).toEqual({ count: 3, anchorMs: T0 });
    // And the value that broke a real save (above the maximum) is still refused by that schema.
    expect(parseCloudState({ ...doc, hints: { ...doc.hints, count: 100 } })).toBeUndefined();
  });

  it("answers 404 for an unknown player or one without a cloud save", async () => {
    const { env } = makeEnv();
    expect(await act(env, "Bearer owner-token", "ghost", 3)).toEqual({ status: 404, body: { error: "no-player" } });
    expect(await act(env, "Bearer owner-token", "empty", 3)).toEqual({ status: 404, body: { error: "no-save" } });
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
