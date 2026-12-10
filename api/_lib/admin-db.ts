/**
 * The real {@link GiftDb}: Firestore through the Firebase Admin SDK. Admin access bypasses the
 * Firestore rules, which is why the rules can keep every client away from these collections.
 *
 * Collections (all top-level, none readable by any client):
 * - `hintLinks/{token}` -> `{ uid }`: whose link a token is.
 * - `hintLinkOwners/{uid}` -> `{ token }`: each player's one current link.
 * - `hintVisitors/{hash}` -> `{ at }`: when a visitor last helped an owner (hash only, never an IP).
 * - `hintRateLimits/{hash}` -> request counters for one IP (hash only).
 * and, written for the owner to claim: `users/{uid}/hintGifts/{id}`.
 */
import { createHmac, randomBytes } from "node:crypto";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { FRIEND_HINT_WINDOW_MS } from "../../src/game/hints/hint-stock.js";
import { decideGift, IP_LIMITS, type GiftDb, type GiftEnv } from "./hint-gift-core.js";

/**
 * Starts the admin app once per function instance, from the service-account JSON in
 * `FIREBASE_SERVICE_ACCOUNT` (a Vercel environment variable, never committed).
 *
 * @returns The admin app.
 * @throws Error when the setting is missing or is not valid JSON.
 */
export function adminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set.");
  // Accept plain JSON or base64 of it (the latter survives env-var quoting on some tools).
  const json = raw.trimStart().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  return initializeApp({ credential: cert(JSON.parse(json) as Record<string, string>) });
}

/**
 * Builds the Firestore-backed database for the rules in `hint-gift-core.ts`.
 *
 * @param db - The admin Firestore instance.
 * @returns The database.
 */
export function createAdminGiftDb(db: Firestore): GiftDb {
  return {
    async hitIpLimit(ipKey, nowMs) {
      const ref = db.collection("hintRateLimits").doc(ipKey);
      return db.runTransaction(async (transaction) => {
        const data = (await transaction.get(ref)).data() as
          | { minuteStart?: number; minuteCount?: number; hourStart?: number; hourCount?: number }
          | undefined;
        // Each counter restarts when its window has passed; both are stored together so one
        // transaction updates them.
        const minuteFresh = data?.minuteStart !== undefined && nowMs - data.minuteStart < 60_000;
        const hourFresh = data?.hourStart !== undefined && nowMs - data.hourStart < 3_600_000;
        const minuteStart = minuteFresh ? data.minuteStart! : nowMs;
        const hourStart = hourFresh ? data.hourStart! : nowMs;
        const minuteCount = (minuteFresh ? (data.minuteCount ?? 0) : 0) + 1;
        const hourCount = (hourFresh ? (data.hourCount ?? 0) : 0) + 1;
        const allowed = minuteCount <= IP_LIMITS.perMinute && hourCount <= IP_LIMITS.perHour;
        transaction.set(ref, { minuteStart, minuteCount, hourStart, hourCount });
        // Tell the caller when the window that was exceeded ends (the minute one if both are).
        const windowEnd = minuteCount > IP_LIMITS.perMinute ? minuteStart + 60_000 : hourStart + 3_600_000;
        const retryAfterSeconds = allowed ? 0 : Math.max(1, Math.ceil((windowEnd - nowMs) / 1000));
        return { allowed, retryAfterSeconds };
      });
    },

    async findOwner(token) {
      const snapshot = await db.collection("hintLinks").doc(token).get();
      const uid: unknown = snapshot.data()?.uid;
      return typeof uid === "string" ? uid : undefined;
    },

    async recordGift({ ownerUid, visitorKey, nowMs }) {
      const visitorRef = db.collection("hintVisitors").doc(visitorKey);
      const giftsRef = db.collection("users").doc(ownerUid).collection("hintGifts");
      const windowStartIso = new Date(nowMs - FRIEND_HINT_WINDOW_MS).toISOString();
      return db.runTransaction(async (transaction) => {
        const [visitor, recent] = await Promise.all([
          transaction.get(visitorRef),
          // Claimed gifts count too, so claiming one early does not free a slot.
          transaction.get(giftsRef.where("createdAt", ">=", windowStartIso)),
        ]);
        const at: unknown = visitor.data()?.at;
        const outcome = decideGift({
          visitorLastGiftMs: typeof at === "number" ? at : undefined,
          giftsInWindow: recent.size,
          nowMs,
        });
        if (outcome === "sent") {
          transaction.set(giftsRef.doc(), { createdAt: new Date(nowMs).toISOString(), claimedAt: null });
          transaction.set(visitorRef, { at: nowMs });
        }
        return outcome;
      });
    },

    async peekGift({ ownerUid, visitorKey, nowMs }) {
      const windowStartIso = new Date(nowMs - FRIEND_HINT_WINDOW_MS).toISOString();
      // Plain reads, no transaction: nothing is written, and the real press re-checks atomically.
      const [visitor, recent] = await Promise.all([
        db.collection("hintVisitors").doc(visitorKey).get(),
        db.collection("users").doc(ownerUid).collection("hintGifts").where("createdAt", ">=", windowStartIso).get(),
      ]);
      const at: unknown = visitor.data()?.at;
      return decideGift({ visitorLastGiftMs: typeof at === "number" ? at : undefined, giftsInWindow: recent.size, nowMs });
    },

    async verifyIdToken(idToken) {
      try {
        return (await getAuth(adminApp()).verifyIdToken(idToken)).uid;
      } catch {
        return undefined;
      }
    },

    async ensureLink(uid, rotate, newToken) {
      const ownerRef = db.collection("hintLinkOwners").doc(uid);
      return db.runTransaction(async (transaction) => {
        const current: unknown = (await transaction.get(ownerRef)).data()?.token;
        if (typeof current === "string" && !rotate) return current;
        // Revoke the old link before the new one exists, so only one link works at a time.
        if (typeof current === "string") transaction.delete(db.collection("hintLinks").doc(current));
        transaction.set(db.collection("hintLinks").doc(newToken), { uid });
        transaction.set(ownerRef, { token: newToken });
        return newToken;
      });
    },
  };
}

/**
 * Builds the production environment for the rules: admin Firestore, an HMAC keyed by
 * `HINT_IP_SECRET`, and random tokens.
 *
 * @returns The environment.
 * @throws Error when a required setting is missing.
 */
export function createProductionEnv(): GiftEnv {
  const secret = process.env.HINT_IP_SECRET;
  if (!secret || secret.length < 16) throw new Error("HINT_IP_SECRET is not set (use a long random string).");
  return {
    db: createAdminGiftDb(getFirestore(adminApp())),
    hash: (value) => createHmac("sha256", secret).update(value).digest("hex"),
    // 16 random bytes = 128 bits, written as 22 URL-safe characters.
    newToken: () => randomBytes(16).toString("base64url"),
    now: () => Date.now(),
  };
}
