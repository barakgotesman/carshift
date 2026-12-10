/**
 * The rules of "ask a friend for a hint", with no Firebase and no HTTP in sight so every rule is
 * unit-tested against a fake database (`tests/hint-link`). The Vercel Functions in `api/` are
 * thin wrappers that read the request, call this, and write the response.
 *
 * Why a server at all: a friend who opens the link has no account, and a player's own data is
 * only writable by that player. The server is the one trusted place that can record "a friend
 * helped" and enforce limits that the browser could not (it cannot see IP addresses).
 */
import { FRIEND_HINT_WINDOW_MS, MAX_FRIEND_HINTS_PER_WINDOW } from "../../src/game/hints/hint-stock.js";

/** What the server tells the friend's browser. */
export type GiftOutcome =
  /** The hint was recorded for the owner. */
  | "sent"
  /** This visitor already gave this player a hint in the last 24 hours. */
  | "already-helped"
  /** The player has already received the most friend hints allowed in 24 hours. */
  | "limit-reached"
  /** The friend is the owner (signed in as them), who cannot help themselves. */
  | "own-link";

/** What a read-only check tells the friend's browser before it shows the "Give a hint" card. */
export type GiftCheck = Exclude<GiftOutcome, "sent"> | "can-give";

/** A finished request: an HTTP status and a JSON body. */
export interface ApiReply {
  status: number;
  body: Record<string, unknown>;
  /** Seconds to wait, sent as `Retry-After` for 429 replies. */
  retryAfter?: number;
}

/**
 * Everything the rules need from storage. The real implementation uses Firestore through the
 * admin SDK; tests use an in-memory fake. Each method that says "atomic" must not let two
 * concurrent callers both succeed past a limit.
 */
export interface GiftDb {
  /**
   * Counts one request against an IP's allowance (atomic) and says whether it may continue.
   *
   * @param ipKey - The keyed hash of the IP address (never the address itself).
   * @param nowMs - Current time.
   * @returns Whether this request is within the IP limits, and how long to wait if not.
   */
  hitIpLimit(ipKey: string, nowMs: number): Promise<{ allowed: boolean; retryAfterSeconds: number }>;
  /**
   * Finds whose link a token is.
   *
   * @param token - The token from the URL.
   * @returns The owner's account id, or `undefined` when the token is unknown or revoked.
   */
  findOwner(token: string): Promise<string | undefined>;
  /**
   * Records a gift if the rules allow it, in one transaction: it reads when this visitor last
   * helped and how many gifts the owner got in the window, asks {@link decideGift}, and only
   * then writes.
   *
   * @param input - Whose link, who is visiting (keyed hash), and the time.
   * @returns What happened.
   */
  recordGift(input: { ownerUid: string; visitorKey: string; nowMs: number }): Promise<GiftOutcome>;
  /**
   * Answers what {@link recordGift} would say, without writing anything. Used to tell a friend
   * "you already helped" before they press, so the card is never offered when it cannot work. The
   * answer is advisory: the press itself is still checked in a transaction.
   *
   * @param input - Whose link, who is visiting (keyed hash), and the time.
   * @returns `sent` when a press would succeed now, otherwise the reason it would not.
   */
  peekGift(input: { ownerUid: string; visitorKey: string; nowMs: number }): Promise<GiftOutcome>;
  /**
   * Checks a sign-in token.
   *
   * @param idToken - A Firebase ID token.
   * @returns The account id, or `undefined` when the token is not valid.
   */
  verifyIdToken(idToken: string): Promise<string | undefined>;
  /**
   * Returns the owner's current link token, creating one (or replacing it when `rotate` is set).
   *
   * @param uid - The owner.
   * @param rotate - True to revoke the old link and make a new one.
   * @param newToken - A fresh token to use when one has to be made.
   * @returns The token now in force.
   */
  ensureLink(uid: string, rotate: boolean, newToken: string): Promise<string>;
}

/** Server settings and helpers that tests replace. */
export interface GiftEnv {
  db: GiftDb;
  /** Keyed hash of a string with the server secret (HMAC), as hex. */
  hash(value: string): string;
  /** A new unguessable link token. */
  newToken(): string;
  now(): number;
}

/** Link tokens are 22 URL-safe characters (128 bits in base64url). Anything else is rejected before a database call. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** Largest request body accepted, in characters. The real bodies are under 60. */
export const MAX_BODY_CHARS = 200;

/**
 * Per-instance rate limit applied before any database call. It is cheap and stops a flood from
 * costing Firestore reads and writes; the shared per-IP limit in the database then holds across
 * instances. (The Vercel Firewall rule in front of the function is the first layer.)
 */
export const MEMORY_LIMIT = { perMinute: 30 } as const;

/** Per-IP limits stored in the database: requests per minute and per hour. */
export const IP_LIMITS = { perMinute: 10, perHour: 40 } as const;

/**
 * Decides whether a gift may be recorded. Pure, so the two player-facing rules are tested
 * directly: one gift per visitor per owner per 24 hours, and at most
 * {@link MAX_FRIEND_HINTS_PER_WINDOW} gifts per owner per rolling 24 hours.
 *
 * @param facts - When this visitor last helped this owner (if ever), how many gifts the owner
 *   received in the window, and the time.
 * @returns `sent` when a gift may be recorded, otherwise the reason it may not.
 */
export function decideGift(facts: {
  visitorLastGiftMs: number | undefined;
  giftsInWindow: number;
  nowMs: number;
}): Exclude<GiftOutcome, "own-link"> {
  const { visitorLastGiftMs, giftsInWindow, nowMs } = facts;
  // Checked first so a returning friend is told "you already helped", which is accurate even
  // when the owner is also at their limit.
  if (visitorLastGiftMs !== undefined && nowMs - visitorLastGiftMs < FRIEND_HINT_WINDOW_MS) return "already-helped";
  if (giftsInWindow >= MAX_FRIEND_HINTS_PER_WINDOW) return "limit-reached";
  return "sent";
}

/**
 * Turns an IP address into the part that identifies one household or device, so the limit cannot
 * be dodged by changing the last bits of an IPv6 address. IPv4 stays whole; an IPv4-mapped IPv6
 * address becomes plain IPv4; any other IPv6 address keeps its /64 prefix (a single home network
 * is normally given a whole /64).
 *
 * @param ip - The address as sent by the platform, or `undefined` when missing.
 * @returns A normalised address, or `"unknown"` when there is none (everyone without an address
 *   then shares one deliberately strict bucket).
 */
export function normalizeIp(ip: string | undefined): string {
  const raw = ip?.split(",")[0]?.trim().toLowerCase();
  if (!raw) return "unknown";
  if (!raw.includes(":")) return raw;
  const mapped = /^(?:::ffff:|0:0:0:0:0:ffff:)(\d+\.\d+\.\d+\.\d+)$/.exec(raw);
  if (mapped?.[1]) return mapped[1];
  // Expand "::" into the missing zero groups so the first four groups can be taken reliably.
  const [head = "", tail = ""] = raw.split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = tail ? tail.split(":") : [];
  const missing = raw.includes("::") ? Math.max(0, 8 - headGroups.length - tailGroups.length) : 0;
  const groups = [...headGroups, ...Array.from({ length: missing }, () => "0"), ...tailGroups];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

/**
 * Reads the caller's IP from the platform headers. Vercel sets these itself and overwrites any
 * value a client sends, so they can be trusted on Vercel; they must not be trusted elsewhere.
 *
 * @param headers - The request headers.
 * @returns The raw address, or `undefined`.
 */
export function clientIp(headers: Pick<Headers, "get">): string | undefined {
  return headers.get("x-vercel-forwarded-for") ?? headers.get("x-real-ip") ?? undefined;
}

/**
 * Reads a small JSON object body, refusing anything oversized or malformed before it costs
 * anything.
 *
 * @param text - The raw body.
 * @returns The parsed object, or `undefined` when it is too large, not JSON, or not an object.
 */
export function parseBody(text: string): Record<string, unknown> | undefined {
  if (text.length > MAX_BODY_CHARS) return undefined;
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Extracts the token of an `Authorization: Bearer ...` header.
 *
 * @param header - The header value.
 * @returns The token, or `undefined`.
 */
export function bearerToken(header: string | null): string | undefined {
  const match = /^Bearer (\S{10,4096})$/.exec(header ?? "");
  return match?.[1];
}

/**
 * Handles "a friend presses Give a hint", or (with `check: true` in the body) "is this friend allowed to?" without recording anything.
 *
 * Order matters: every check that costs nothing runs before any database call, so a flood is
 * turned away cheaply. The checks are body size and token shape, the per-instance limit, then
 * the shared per-IP limit, and only then the lookup and the transaction.
 *
 * @param env - Storage and helpers.
 * @param request - What the function read from the HTTP request.
 * @returns The reply to send.
 */
export async function handleGift(
  env: GiftEnv,
  request: { bodyText: string; ip: string | undefined; authorization: string | null },
  memoryLimiter: MemoryLimiter,
): Promise<ApiReply> {
  const body = parseBody(request.bodyText);
  const token = typeof body?.token === "string" ? body.token : "";
  if (!TOKEN_PATTERN.test(token)) return { status: 400, body: { error: "bad-request" } };

  const nowMs = env.now();
  const ipKey = env.hash(`ip|${normalizeIp(request.ip)}`);
  if (!memoryLimiter.allow(ipKey, nowMs)) return { status: 429, body: { error: "rate-limited" }, retryAfter: 60 };
  const ip = await env.db.hitIpLimit(ipKey, nowMs);
  if (!ip.allowed) return { status: 429, body: { error: "rate-limited" }, retryAfter: ip.retryAfterSeconds };

  const ownerUid = await env.db.findOwner(token);
  if (!ownerUid) return { status: 404, body: { error: "invalid-link" } };

  // A signed-in owner opening their own link is told so instead of using up a visit.
  const idToken = bearerToken(request.authorization);
  if (idToken && (await env.db.verifyIdToken(idToken)) === ownerUid) return { status: 200, body: { result: "own-link" } };

  const visit = { ownerUid, visitorKey: env.hash(`visitor|${ipKey}|${ownerUid}`), nowMs };
  // `check: true` only looks: the page asks on load so it can say "you already helped" before offering the card.
  if (body?.check === true) {
    const would = await env.db.peekGift(visit);
    return { status: 200, body: { result: would === "sent" ? "can-give" : would } };
  }
  const outcome = await env.db.recordGift(visit);
  return { status: 200, body: { result: outcome } };
}

/**
 * Handles "the owner asks for their link" (signed in only).
 *
 * @param env - Storage and helpers.
 * @param request - The body text and the `Authorization` header.
 * @returns The reply to send, with the token on success.
 */
export async function handleLink(
  env: GiftEnv,
  request: { bodyText: string; authorization: string | null },
): Promise<ApiReply> {
  const idToken = bearerToken(request.authorization);
  const uid = idToken ? await env.db.verifyIdToken(idToken) : undefined;
  if (!uid) return { status: 401, body: { error: "sign-in-required" } };
  const body = parseBody(request.bodyText || "{}");
  if (!body) return { status: 400, body: { error: "bad-request" } };
  const token = await env.db.ensureLink(uid, body.rotate === true, env.newToken());
  return { status: 200, body: { token } };
}

/** A tiny sliding-minute counter kept in the memory of one running function instance. */
export class MemoryLimiter {
  private readonly hits = new Map<string, { start: number; count: number }>();

  /**
   * Counts a request.
   *
   * @param key - Who is asking (already hashed).
   * @param nowMs - Current time.
   * @returns False once the key has used up {@link MEMORY_LIMIT} in the current minute.
   */
  allow(key: string, nowMs: number): boolean {
    // Forget stale keys so an attacker cycling addresses cannot grow memory without bound.
    if (this.hits.size > 5000) {
      for (const [k, v] of this.hits) if (nowMs - v.start >= 60_000) this.hits.delete(k);
      if (this.hits.size > 5000) this.hits.clear();
    }
    const entry = this.hits.get(key);
    if (!entry || nowMs - entry.start >= 60_000) {
      this.hits.set(key, { start: nowMs, count: 1 });
      return true;
    }
    entry.count += 1;
    return entry.count <= MEMORY_LIMIT.perMinute;
  }
}
