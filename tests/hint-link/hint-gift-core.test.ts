// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  bearerToken,
  clientIp,
  decideGift,
  handleGift,
  handleLink,
  IP_LIMITS,
  MAX_BODY_CHARS,
  MEMORY_LIMIT,
  MemoryLimiter,
  normalizeIp,
  parseBody,
  type GiftDb,
  type GiftEnv,
  type GiftOutcome,
} from "../../api/_lib/hint-gift-core";
import { FRIEND_HINT_WINDOW_MS, MAX_FRIEND_HINTS_PER_WINDOW } from "../../src/game/hints/hint-stock";

const T0 = 1_800_000_000_000;
const TOKEN = "abcdefghijklmnopqrstuv"; // 22 characters
const NEW_TOKEN = "NEWTOKENNEWTOKENNEWTOK";
const MINUTE = 60_000;

/** An in-memory database that follows the same contract as the Firestore one. */
class FakeGiftDb implements GiftDb {
  links = new Map<string, string>([[TOKEN, "owner"]]);
  owners = new Map<string, string>([["owner", TOKEN]]);
  gifts: { ownerUid: string; at: number }[] = [];
  visitors = new Map<string, number>();
  ipHits = new Map<string, number[]>();
  tokens = new Map<string, string>([
    ["owner-token", "owner"],
    ["other-token", "someone"],
  ]);
  /** Counts of expensive calls, to prove cheap rejections never reach the database. */
  calls = { ip: 0, find: 0, record: 0, peek: 0 };

  async hitIpLimit(ipKey: string, nowMs: number) {
    this.calls.ip += 1;
    const recent = (this.ipHits.get(ipKey) ?? []).filter((t) => nowMs - t < 3_600_000);
    recent.push(nowMs);
    this.ipHits.set(ipKey, recent);
    const inMinute = recent.filter((t) => nowMs - t < MINUTE).length;
    const allowed = inMinute <= IP_LIMITS.perMinute && recent.length <= IP_LIMITS.perHour;
    return { allowed, retryAfterSeconds: allowed ? 0 : 30 };
  }
  async findOwner(token: string) {
    this.calls.find += 1;
    return this.links.get(token);
  }
  async recordGift(input: { ownerUid: string; visitorKey: string; nowMs: number }): Promise<GiftOutcome> {
    this.calls.record += 1;
    const outcome = decideGift({
      visitorLastGiftMs: this.visitors.get(input.visitorKey),
      giftsInWindow: this.gifts.filter((g) => g.ownerUid === input.ownerUid && input.nowMs - g.at < FRIEND_HINT_WINDOW_MS).length,
      nowMs: input.nowMs,
    });
    if (outcome === "sent") {
      this.gifts.push({ ownerUid: input.ownerUid, at: input.nowMs });
      this.visitors.set(input.visitorKey, input.nowMs);
    }
    return outcome;
  }
  async peekGift(input: { ownerUid: string; visitorKey: string; nowMs: number }): Promise<GiftOutcome> {
    this.calls.peek += 1;
    return decideGift({
      visitorLastGiftMs: this.visitors.get(input.visitorKey),
      giftsInWindow: this.gifts.filter((g) => g.ownerUid === input.ownerUid && input.nowMs - g.at < FRIEND_HINT_WINDOW_MS).length,
      nowMs: input.nowMs,
    });
  }
  async verifyIdToken(idToken: string) {
    return this.tokens.get(idToken);
  }
  async ensureLink(uid: string, rotate: boolean, newToken: string) {
    const current = this.owners.get(uid);
    if (current && !rotate) return current;
    if (current) this.links.delete(current);
    this.links.set(newToken, uid);
    this.owners.set(uid, newToken);
    return newToken;
  }
}

/** Builds an environment whose clock the test moves. */
function setup() {
  const db = new FakeGiftDb();
  const clock = { now: T0 };
  const env: GiftEnv = { db, hash: (v) => `h(${v})`, newToken: () => NEW_TOKEN, now: () => clock.now };
  const limiter = new MemoryLimiter();
  const visit = (ip: string | undefined, token = TOKEN, authorization: string | null = null) =>
    handleGift(env, { bodyText: JSON.stringify({ token }), ip, authorization }, limiter);
  /** A visit with its own fresh per-instance limiter, so only the shared database limit is in play. */
  const visitFresh = (ip: string) =>
    handleGift(env, { bodyText: JSON.stringify({ token: TOKEN }), ip, authorization: null }, new MemoryLimiter());
  return { db, clock, env, limiter, visit, visitFresh };
}

describe("decideGift", () => {
  it("sends when the visitor is new and the owner has room", () => {
    expect(decideGift({ visitorLastGiftMs: undefined, giftsInWindow: 0, nowMs: T0 })).toBe("sent");
    expect(decideGift({ visitorLastGiftMs: undefined, giftsInWindow: MAX_FRIEND_HINTS_PER_WINDOW - 1, nowMs: T0 })).toBe("sent");
  });

  it("stops at the owner's limit of 3 in 24 hours", () => {
    expect(decideGift({ visitorLastGiftMs: undefined, giftsInWindow: MAX_FRIEND_HINTS_PER_WINDOW, nowMs: T0 })).toBe("limit-reached");
  });

  it("lets the same visitor help once per 24 hours, to the millisecond", () => {
    expect(decideGift({ visitorLastGiftMs: T0, giftsInWindow: 1, nowMs: T0 + FRIEND_HINT_WINDOW_MS - 1 })).toBe("already-helped");
    expect(decideGift({ visitorLastGiftMs: T0, giftsInWindow: 1, nowMs: T0 + FRIEND_HINT_WINDOW_MS })).toBe("sent");
  });

  it("tells a returning friend they already helped, even when the owner is also at the limit", () => {
    expect(decideGift({ visitorLastGiftMs: T0, giftsInWindow: 3, nowMs: T0 + 1000 })).toBe("already-helped");
  });
});

describe("giving a hint", () => {
  it("records one hint per visit from different friends, up to 3 in 24 hours", async () => {
    const t = setup();
    for (const ip of ["1.1.1.1", "2.2.2.2", "3.3.3.3"]) {
      expect((await t.visit(ip)).body).toEqual({ result: "sent" });
    }
    expect((await t.visit("4.4.4.4")).body).toEqual({ result: "limit-reached" });
    expect(t.db.gifts).toHaveLength(3);
  });

  it("frees a slot once the oldest gift is more than 24 hours old (rolling, not calendar)", async () => {
    const t = setup();
    await t.visit("1.1.1.1");
    t.clock.now += 12 * 60 * MINUTE;
    await t.visit("2.2.2.2");
    await t.visit("3.3.3.3");
    expect((await t.visit("4.4.4.4")).body).toEqual({ result: "limit-reached" });
    t.clock.now += 12 * 60 * MINUTE + 1; // the first gift is now just over 24 hours old
    expect((await t.visit("4.4.4.4")).body).toEqual({ result: "sent" });
  });

  it("lets one friend help only once per 24 hours", async () => {
    const t = setup();
    expect((await t.visit("1.1.1.1")).body).toEqual({ result: "sent" });
    t.clock.now += 20 * MINUTE; // past the per-minute IP window, inside 24 hours
    expect((await t.visit("1.1.1.1")).body).toEqual({ result: "already-helped" });
    expect(t.db.gifts).toHaveLength(1);
    t.clock.now += FRIEND_HINT_WINDOW_MS;
    expect((await t.visit("1.1.1.1")).body).toEqual({ result: "sent" });
  });

  it("treats two addresses in the same IPv6 /64 as one friend", async () => {
    const t = setup();
    await t.visit("2001:db8:1:2:aaaa::1");
    t.clock.now += 20 * MINUTE;
    expect((await t.visit("2001:db8:1:2:bbbb::9")).body).toEqual({ result: "already-helped" });
  });

  it("answers 404 for an unknown or revoked link", async () => {
    const t = setup();
    const reply = await t.visit("1.1.1.1", "zzzzzzzzzzzzzzzzzzzzzz");
    expect(reply.status).toBe(404);
    expect(t.db.gifts).toHaveLength(0);
  });

  it("tells a signed-in owner that this is their own link, without using a gift", async () => {
    const t = setup();
    const reply = await t.visit("1.1.1.1", TOKEN, "Bearer owner-token");
    expect(reply.body).toEqual({ result: "own-link" });
    expect(t.db.gifts).toHaveLength(0);
  });

  it("does not treat a different signed-in player as the owner", async () => {
    const t = setup();
    expect((await t.visit("1.1.1.1", TOKEN, "Bearer other-token")).body).toEqual({ result: "sent" });
  });
});

describe("checking before the press", () => {
  /** A read-only check from one address. */
  const check = (t: ReturnType<typeof setup>, ip: string, authorization: string | null = null) =>
    handleGift(t.env, { bodyText: JSON.stringify({ token: TOKEN, check: true }), ip, authorization }, new MemoryLimiter());

  it("says can-give for a new friend and writes nothing", async () => {
    const t = setup();
    expect((await check(t, "1.1.1.1")).body).toEqual({ result: "can-give" });
    expect(t.db.gifts).toHaveLength(0);
    expect(t.db.calls.record).toBe(0);
  });

  it("says already-helped to a friend who gave a hint, before they press again", async () => {
    const t = setup();
    await t.visit("1.1.1.1");
    expect((await check(t, "1.1.1.1")).body).toEqual({ result: "already-helped" });
    // A different friend is still welcome.
    expect((await check(t, "2.2.2.2")).body).toEqual({ result: "can-give" });
    // After 24 hours the same friend may help again.
    t.clock.now += FRIEND_HINT_WINDOW_MS;
    expect((await check(t, "1.1.1.1")).body).toEqual({ result: "can-give" });
  });

  it("says limit-reached when the owner already has 3, and invalid-link for a bad token", async () => {
    const t = setup();
    for (const ip of ["1.1.1.1", "2.2.2.2", "3.3.3.3"]) await t.visit(ip);
    expect((await check(t, "4.4.4.4")).body).toEqual({ result: "limit-reached" });
    const bad = await handleGift(t.env, { bodyText: JSON.stringify({ token: "z".repeat(22), check: true }), ip: "5.5.5.5", authorization: null }, new MemoryLimiter());
    expect(bad.status).toBe(404);
  });
});

describe("abuse protection", () => {
  it("rejects bad tokens, bad bodies and oversized bodies before touching the database", async () => {
    const t = setup();
    const bad = (bodyText: string) => handleGift(t.env, { bodyText, ip: "9.9.9.9", authorization: null }, t.limiter);
    expect((await bad("not json")).status).toBe(400);
    expect((await bad("[]")).status).toBe(400);
    expect((await bad(JSON.stringify({ token: "short" }))).status).toBe(400);
    expect((await bad(JSON.stringify({ token: "x".repeat(MAX_BODY_CHARS + 50) }))).status).toBe(400);
    expect((await bad(JSON.stringify({ token: "../../etc/passwd/aaaaaa" }))).status).toBe(400);
    expect(t.db.calls).toEqual({ ip: 0, find: 0, record: 0, peek: 0 });
  });

  it("limits one IP to 10 requests a minute in the database, with Retry-After", async () => {
    const t = setup();
    for (let i = 0; i < IP_LIMITS.perMinute; i++) expect((await t.visitFresh("7.7.7.7")).status).toBe(200);
    const blocked = await t.visitFresh("7.7.7.7");
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it("limits one IP to 40 requests an hour even when each minute stays under its cap", async () => {
    const t = setup();
    let ok = 0;
    for (let i = 0; i < 50; i++) {
      if ((await t.visitFresh("8.8.8.8")).status === 200) ok += 1;
      t.clock.now += MINUTE / 2; // slow enough to stay under the per-minute cap every time
    }
    expect(ok).toBe(IP_LIMITS.perHour);
  });

  it("does not let a blocked IP reach the lookup or the transaction", async () => {
    const t = setup();
    for (let i = 0; i < IP_LIMITS.perMinute + 5; i++) await t.visitFresh("5.5.5.5");
    expect(t.db.calls.find).toBe(IP_LIMITS.perMinute);
  });

  it("stops a flood in the per-instance limiter before the database sees it", async () => {
    const t = setup();
    let blocked = 0;
    for (let i = 0; i < MEMORY_LIMIT.perMinute + 20; i++) if ((await t.visit("6.6.6.6")).status === 429) blocked += 1;
    expect(blocked).toBeGreaterThanOrEqual(20);
    // The database only counted the requests the memory limiter let through.
    expect(t.db.calls.ip).toBe(MEMORY_LIMIT.perMinute);
  });

  it("gives other IPs their own allowance", async () => {
    const t = setup();
    for (let i = 0; i < IP_LIMITS.perMinute + 3; i++) await t.visitFresh("5.5.5.5");
    expect((await t.visitFresh("5.5.5.6")).status).toBe(200);
  });

  it("forgets stale entries so cycling addresses cannot grow memory without limit", () => {
    const limiter = new MemoryLimiter();
    for (let i = 0; i < 6000; i++) limiter.allow(`k${i}`, T0);
    // A minute later the old entries are swept; the next request still works.
    expect(limiter.allow("fresh", T0 + 2 * MINUTE)).toBe(true);
  });
});

describe("the owner's link", () => {
  const link = (env: GiftEnv, authorization: string | null, bodyText = "{}") => handleLink(env, { bodyText, authorization });

  it("needs a valid sign-in", async () => {
    const t = setup();
    expect((await link(t.env, null)).status).toBe(401);
    expect((await link(t.env, "Bearer not-a-real-token")).status).toBe(401);
  });

  it("returns the same link each time, and a new one (revoking the old) on rotate", async () => {
    const t = setup();
    expect((await link(t.env, "Bearer owner-token")).body).toEqual({ token: TOKEN });
    expect((await link(t.env, "Bearer owner-token")).body).toEqual({ token: TOKEN });
    expect((await link(t.env, "Bearer owner-token", '{"rotate":true}')).body).toEqual({ token: NEW_TOKEN });
    expect((await t.visit("1.1.1.1")).status).toBe(404); // the old link no longer works
    expect((await t.visit("1.1.1.2", NEW_TOKEN)).body).toEqual({ result: "sent" });
  });

  it("creates a link for a player who has none", async () => {
    const t = setup();
    expect((await link(t.env, "Bearer other-token")).body).toEqual({ token: NEW_TOKEN });
  });
});

describe("helpers", () => {
  it("normalises addresses", () => {
    expect(normalizeIp("203.0.113.9")).toBe("203.0.113.9");
    expect(normalizeIp("203.0.113.9, 10.0.0.1")).toBe("203.0.113.9");
    expect(normalizeIp("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(normalizeIp("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
    expect(normalizeIp("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(normalizeIp(undefined)).toBe("unknown");
    expect(normalizeIp("")).toBe("unknown");
  });

  it("prefers the platform's own address headers", () => {
    expect(clientIp(new Headers({ "x-vercel-forwarded-for": "1.2.3.4", "x-real-ip": "5.6.7.8" }))).toBe("1.2.3.4");
    expect(clientIp(new Headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers())).toBeUndefined();
  });

  it("parses only small JSON objects", () => {
    expect(parseBody('{"a":1}')).toEqual({ a: 1 });
    expect(parseBody("null")).toBeUndefined();
    expect(parseBody("x".repeat(MAX_BODY_CHARS + 1))).toBeUndefined();
  });

  it("reads bearer tokens strictly", () => {
    expect(bearerToken("Bearer abcdefghijkl")).toBe("abcdefghijkl");
    expect(bearerToken("Basic abcdefghijkl")).toBeUndefined();
    expect(bearerToken("Bearer short")).toBeUndefined();
    expect(bearerToken(null)).toBeUndefined();
  });
});
