import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  BackupError,
  createBackupBlob,
  parseBackup,
  restoreBackup,
} from "../../src/services/import-export/backup";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { closeDbForTests, DB_NAME, LEVELS_STORE, openDb } from "../../src/storage/indexed-db";
import { levelRepository } from "../../src/storage/level-repository";

const levelA = { ...BUILT_IN_LEVELS[0]!, id: "user-a", title: "A" };
const levelB = { ...BUILT_IN_LEVELS[1]!, id: "user-b", title: "B" };

/** Closes the shared connection and deletes the database between tests. */
async function wipe(): Promise<void> {
  await closeDbForTests();
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

describe("levelRepository (IndexedDB)", () => {
  beforeEach(wipe);
  afterEach(wipe);

  it("saves, lists, gets and deletes levels", async () => {
    expect(await levelRepository.list()).toEqual([]);
    await levelRepository.save(levelA);
    await levelRepository.save(levelB, "imported");
    expect((await levelRepository.list()).map((l) => l.id).sort()).toEqual(["user-a", "user-b"]);
    expect(await levelRepository.getById("user-a")).toEqual(levelA);
    expect(await levelRepository.getById("nope")).toBeUndefined();
    await levelRepository.delete("user-a");
    expect(await levelRepository.getById("user-a")).toBeUndefined();
    // Deleting a missing level is not an error.
    await levelRepository.delete("user-a");
  });

  it("skips corrupt records instead of failing the whole list", async () => {
    await levelRepository.save(levelA);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(LEVELS_STORE, "readwrite");
      const store = tx.objectStore(LEVELS_STORE);
      store.put({ id: "bad", schemaVersion: 1, source: "created", savedAt: "x", level: { nonsense: true } });
      store.put({ id: "worse", junk: 1 });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    expect((await levelRepository.list()).map((l) => l.id)).toEqual(["user-a"]);
    expect(await levelRepository.getById("bad")).toBeUndefined();
  });
});

describe("backup", () => {
  beforeEach(wipe);
  afterEach(wipe);

  it("round-trips levels through a backup file", async () => {
    const text = await createBackupBlob([levelA, levelB]).text();
    expect(parseBackup(text)).toEqual({ levels: [levelA, levelB], rejected: 0 });
    const summary = await restoreBackup(levelRepository, text);
    expect(summary).toEqual({ added: 2, skippedExisting: 0, rejected: 0 });
    expect(await levelRepository.list()).toHaveLength(2);
  });

  it("never overwrites existing levels and counts invalid entries", async () => {
    await levelRepository.save({ ...levelA, title: "Mine" });
    const text = JSON.stringify({
      schemaVersion: 1,
      kind: "carshift-backup",
      levels: [levelA, levelB, { bogus: true }],
    });
    const summary = await restoreBackup(levelRepository, text);
    expect(summary).toEqual({ added: 1, skippedExisting: 1, rejected: 1 });
    expect((await levelRepository.getById("user-a"))?.title).toBe("Mine");
  });

  it("rejects files that are not backups", () => {
    expect(() => parseBackup("not json")).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ kind: "other" }))).toThrow(BackupError);
    expect(() => parseBackup("x".repeat(5 * 1024 * 1024 + 1))).toThrow(BackupError);
  });
});
