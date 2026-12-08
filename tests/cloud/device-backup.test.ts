import { beforeEach, describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { readCloudConfig } from "../../src/services/cloud/cloud-config";
import { EMPTY_SAVE, type SaveData } from "../../src/services/cloud/snapshot";
import { DEVICE_BACKUP_TTL_MS, deviceBackupRepository } from "../../src/storage/device-backup-repository";
import { DEFAULT_SETTINGS } from "../../src/storage/settings-repository";

const KEY = "carshift.device-backup";
const NOW = new Date("2026-12-08T12:00:00.000Z");

const save: SaveData = {
  progress: { "lvl-1": { bestMoves: 4, completedAt: "2026-12-01T10:00:00.000Z", completions: 2, bestTimeMs: 9_000 } },
  lastPlayed: { levelId: "lvl-1", at: "2026-12-02T10:00:00.000Z" },
  settings: { value: DEFAULT_SETTINGS, updatedAt: "2026-12-03T10:00:00.000Z" },
  hints: { stock: { count: 2, anchorMs: 77 }, updatedAt: "2026-12-04T10:00:00.000Z" },
  maps: { "my-map": { source: "created", savedAt: "2026-12-05T10:00:00.000Z", level: { ...BUILT_IN_LEVELS[0]!, id: "my-map" } } },
  deletedMaps: { gone: "2026-12-06T10:00:00.000Z" },
};

describe("device safety copy", () => {
  beforeEach(() => window.localStorage.clear());

  it("keeps a copy and gives the same data back", () => {
    expect(deviceBackupRepository.save(save, NOW)).toBe(true);
    expect(deviceBackupRepository.load(NOW)).toEqual({ createdAt: NOW.toISOString(), save });
  });

  it("returns nothing when there is no copy, and after it is cleared", () => {
    expect(deviceBackupRepository.load(NOW)).toBeUndefined();
    deviceBackupRepository.save(save, NOW);
    deviceBackupRepository.clear();
    expect(deviceBackupRepository.load(NOW)).toBeUndefined();
  });

  it("keeps only the latest copy", () => {
    deviceBackupRepository.save(save, NOW);
    deviceBackupRepository.save(EMPTY_SAVE, NOW);
    expect(deviceBackupRepository.load(NOW)?.save).toEqual(EMPTY_SAVE);
  });

  it("expires after seven days", () => {
    deviceBackupRepository.save(save, NOW);
    const justBefore = new Date(NOW.getTime() + DEVICE_BACKUP_TTL_MS - 1000);
    const justAfter = new Date(NOW.getTime() + DEVICE_BACKUP_TTL_MS + 1000);
    expect(deviceBackupRepository.load(justBefore)).toBeDefined();
    expect(deviceBackupRepository.load(justAfter)).toBeUndefined();
  });

  it("treats corrupt or foreign data as no copy", () => {
    for (const bad of ["{oops", JSON.stringify({ schemaVersion: 9 }), JSON.stringify({ schemaVersion: 1, createdAt: NOW.toISOString(), state: {}, maps: {} })]) {
      window.localStorage.setItem(KEY, bad);
      expect(deviceBackupRepository.load(NOW)).toBeUndefined();
    }
  });

  it("skips a damaged map but keeps the rest", () => {
    deviceBackupRepository.save(save, NOW);
    const stored = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    stored.maps["my-map"] = { schemaVersion: 1, source: "created", savedAt: NOW.toISOString(), levelJson: "{nope" };
    window.localStorage.setItem(KEY, JSON.stringify(stored));
    const loaded = deviceBackupRepository.load(NOW);
    expect(loaded?.save.maps).toEqual({});
    expect(Object.keys(loaded?.save.progress ?? {})).toEqual(["lvl-1"]);
  });

  it("reports failure instead of throwing when storage refuses the write", () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    try {
      expect(deviceBackupRepository.save(save, NOW)).toBe(false);
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});

describe("readCloudConfig", () => {
  const full = {
    VITE_FIREBASE_API_KEY: "key",
    VITE_FIREBASE_AUTH_DOMAIN: "x.example.com",
    VITE_FIREBASE_PROJECT_ID: "proj",
    VITE_FIREBASE_APP_ID: "1:2:web:3",
  };

  it("reads the four settings", () => {
    expect(readCloudConfig(full)).toEqual({ apiKey: "key", authDomain: "x.example.com", projectId: "proj", appId: "1:2:web:3" });
  });

  it("is unavailable when any setting is missing, empty or not text", () => {
    for (const key of Object.keys(full)) {
      expect(readCloudConfig({ ...full, [key]: undefined })).toBeUndefined();
      expect(readCloudConfig({ ...full, [key]: "  " })).toBeUndefined();
      expect(readCloudConfig({ ...full, [key]: 5 })).toBeUndefined();
    }
    expect(readCloudConfig({})).toBeUndefined();
  });
});
