// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { CloudError } from "../../src/services/cloud/cloud-store";
import { toCloudError } from "../../src/services/cloud/firebase-errors";
import { BACKUP_TTL_MS, chunk, isBackupExpired, planMapWrites } from "../../src/services/cloud/map-plan";
import type { MapRecord } from "../../src/services/cloud/snapshot";

const map = (id: string, savedAt: string, source: MapRecord["source"] = "created"): MapRecord => ({
  source,
  savedAt,
  level: { ...BUILT_IN_LEVELS[0]!, id },
});

describe("toCloudError", () => {
  const code = (value: string) => Object.assign(new Error(value), { code: value });

  it("treats a closed sign-in window as the player's own choice", () => {
    for (const value of ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"]) {
      expect(toCloudError(code(value)).code).toBe("sign-in-cancelled");
    }
  });

  it("maps network trouble to offline so it is retried", () => {
    for (const value of ["unavailable", "deadline-exceeded", "auth/network-request-failed"]) {
      expect(toCloudError(code(value)).code).toBe("offline");
    }
    expect(toCloudError(new TypeError("Failed to fetch")).code).toBe("offline");
  });

  it("maps refusals to permission", () => {
    for (const value of ["permission-denied", "unauthenticated", "auth/requires-recent-login", "auth/user-token-expired", "auth/user-disabled", "auth/popup-blocked"]) {
      expect(toCloudError(code(value)).code).toBe("permission");
    }
  });

  it("maps a project that is not set up to not-configured, which is never retried", () => {
    for (const value of ["auth/configuration-not-found", "auth/operation-not-allowed", "auth/unauthorized-domain", "auth/invalid-api-key"]) {
      expect(toCloudError(code(value)).code).toBe("not-configured");
    }
  });

  it("maps a used-up allowance to quota", () => {
    expect(toCloudError(code("resource-exhausted")).code).toBe("quota");
    expect(toCloudError(code("auth/quota-exceeded")).code).toBe("quota");
  });

  it("falls back to unknown for anything else, including non-errors", () => {
    expect(toCloudError(code("something-new")).code).toBe("unknown");
    expect(toCloudError("a string").code).toBe("unknown");
    expect(toCloudError(null).code).toBe("unknown");
    expect(toCloudError({ code: 42 }).code).toBe("unknown");
  });

  it("returns an existing CloudError unchanged and keeps the message", () => {
    const original = new CloudError("quota", "used up");
    expect(toCloudError(original)).toBe(original);
    expect(toCloudError(code("permission-denied")).message).toBe("permission-denied");
  });
});

describe("planMapWrites", () => {
  const t1 = "2026-12-01T10:00:00.000Z";
  const t2 = "2026-12-02T10:00:00.000Z";

  it("writes nothing when both sides match", () => {
    const maps = { a: map("a", t1), b: map("b", t1) };
    expect(planMapWrites(maps, maps)).toEqual([]);
  });

  it("writes new maps and maps with a different save time or source", () => {
    const before = { a: map("a", t1), b: map("b", t1) };
    const after = { a: map("a", t2), b: map("b", t1, "imported"), c: map("c", t1) };
    const ops = planMapWrites(before, after);
    expect(ops.map((op) => `${op.kind}:${op.kind === "set" ? op.map.level.id : op.id}`).sort()).toEqual(["set:a", "set:b", "set:c"]);
  });

  it("deletes maps the cloud has and the wanted set does not, after the writes", () => {
    const ops = planMapWrites({ gone: map("gone", t1), keep: map("keep", t1) }, { keep: map("keep", t1), fresh: map("fresh", t1) });
    expect(ops).toEqual([
      { kind: "set", id: "fresh", map: map("fresh", t1) },
      { kind: "delete", id: "gone" },
    ]);
  });

  it("deletes everything when the wanted set is empty", () => {
    expect(planMapWrites({ a: map("a", t1) }, {})).toEqual([{ kind: "delete", id: "a" }]);
  });
});

describe("chunk", () => {
  it("splits into chunks of at most the size, keeping order", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 3)).toEqual([]);
    expect(chunk([1, 2], 5)).toEqual([[1, 2]]);
  });
});

describe("isBackupExpired", () => {
  const NOW = Date.parse("2026-12-08T12:00:00.000Z");
  const DAY = 24 * 60 * 60 * 1000;

  it("uses the recorded expiry time", () => {
    expect(isBackupExpired({ expiresAtMs: NOW - 1 }, NOW)).toBe(true);
    expect(isBackupExpired({ expiresAtMs: NOW }, NOW)).toBe(true);
    expect(isBackupExpired({ expiresAtMs: NOW + 1 }, NOW)).toBe(false);
  });

  it("is 30 days", () => {
    expect(BACKUP_TTL_MS).toBe(30 * DAY);
  });

  it("falls back to the creation time plus 30 days when there is no usable expiry", () => {
    const created = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString();
    expect(isBackupExpired({ createdAt: created(31) }, NOW)).toBe(true);
    expect(isBackupExpired({ createdAt: created(29) }, NOW)).toBe(false);
    expect(isBackupExpired({ expiresAtMs: Number.NaN, createdAt: created(31) }, NOW)).toBe(true);
  });

  it("keeps a copy it cannot date, rather than deleting it", () => {
    expect(isBackupExpired({}, NOW)).toBe(false);
    expect(isBackupExpired({ createdAt: "not a date" }, NOW)).toBe(false);
    expect(isBackupExpired({ createdAt: 12345 }, NOW)).toBe(false);
  });

  it("trusts the recorded expiry over the creation time", () => {
    const longAgo = new Date(NOW - 90 * DAY).toISOString();
    expect(isBackupExpired({ expiresAtMs: NOW + DAY, createdAt: longAgo }, NOW)).toBe(false);
  });
});
