import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { readLocalSave, writeLocalSave } from "../../src/services/cloud/local-save";
import { EMPTY_SAVE, type SaveData } from "../../src/services/cloud/snapshot";
import { notifyLocalChange, onLocalChange, onRemoteApplied, withoutNotifications } from "../../src/storage/change-events";
import { achievementRepository } from "../../src/storage/achievement-repository";
import { hintRepository } from "../../src/storage/hint-repository";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { levelRepository } from "../../src/storage/level-repository";
import { progressRepository } from "../../src/storage/progress-repository";
import { DEFAULT_SETTINGS, settingsRepository } from "../../src/storage/settings-repository";
import { recordLocalChange, startRecordingChanges, syncMetaRepository } from "../../src/storage/sync-meta-repository";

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

const mapLevel = { ...BUILT_IN_LEVELS[0]!, id: "my-map", title: "Mine" };
const at = (day: number) => `2026-12-0${day}T10:00:00.000Z`;

describe("change events", () => {
  it("delivers changes to listeners and stops after unsubscribing", () => {
    const heard: string[] = [];
    const stop = onLocalChange((change) => heard.push(change.area));
    notifyLocalChange({ area: "progress" });
    stop();
    notifyLocalChange({ area: "settings" });
    expect(heard).toEqual(["progress"]);
  });

  it("stays silent while muted, and works again afterwards (even if the work throws)", async () => {
    const heard: string[] = [];
    const stop = onLocalChange((change) => heard.push(change.area));
    await withoutNotifications(() => notifyLocalChange({ area: "progress" }));
    await expect(withoutNotifications(() => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    notifyLocalChange({ area: "hints" });
    stop();
    expect(heard).toEqual(["hints"]);
  });
});

describe("repositories announce their writes", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await wipe();
  });
  afterEach(wipe);

  it("announces progress, hints, settings and map saves and deletes", async () => {
    const heard: string[] = [];
    const stop = onLocalChange((change) => heard.push(change.mapDeleted ? `${change.area}:${change.mapDeleted}` : change.area));
    await progressRepository.saveProgress({ levelId: "a", bestMoves: 3, completedAt: at(1), completions: 1 });
    await progressRepository.setLastPlayed("a");
    hintRepository.save({ count: 4, anchorMs: 10 });
    settingsRepository.save({ ...DEFAULT_SETTINGS, volume: 0.1 });
    await levelRepository.save(mapLevel);
    await levelRepository.delete("my-map");
    stop();
    expect(heard).toEqual(["progress", "progress", "hints", "settings", "maps", "maps:my-map"]);
  });
});

describe("sync bookkeeping", () => {
  beforeEach(() => window.localStorage.clear());

  it("stamps the kind of data that changed", () => {
    const now = new Date(at(3));
    recordLocalChange({ area: "settings" }, now);
    recordLocalChange({ area: "hints" }, now);
    recordLocalChange({ area: "progress" }, now);
    expect(syncMetaRepository.load().stamps).toEqual({ settings: at(3), hints: at(3), lastPlayed: at(3) });
  });

  it("records a deleted map but not a saved one", () => {
    recordLocalChange({ area: "maps" }, new Date(at(3)));
    expect(syncMetaRepository.load().deletedMaps).toEqual({});
    recordLocalChange({ area: "maps", mapDeleted: "gone" }, new Date(at(3)));
    expect(syncMetaRepository.load().deletedMaps).toEqual({ gone: at(3) });
  });

  it("falls back to an empty record for corrupt data", () => {
    window.localStorage.setItem("carshift.sync-meta", "{oops");
    expect(syncMetaRepository.load()).toEqual({ stamps: {}, deletedMaps: {} });
    window.localStorage.setItem("carshift.sync-meta", JSON.stringify({ schemaVersion: 9 }));
    expect(syncMetaRepository.load()).toEqual({ stamps: {}, deletedMaps: {} });
  });

  it("keeps itself up to date from change events once started, and stops when asked", () => {
    const stop = startRecordingChanges();
    notifyLocalChange({ area: "settings" });
    expect(syncMetaRepository.load().stamps.settings).toBeDefined();
    stop();
    window.localStorage.clear();
    notifyLocalChange({ area: "hints" });
    expect(syncMetaRepository.load().stamps.hints).toBeUndefined();
  });
});

describe("reading and writing this device's save", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await wipe();
  });
  afterEach(wipe);

  it("reads an empty save from a fresh device", async () => {
    expect(await readLocalSave()).toEqual(EMPTY_SAVE);
  });

  it("reads progress, maps, settings and hints once they exist", async () => {
    const stop = startRecordingChanges();
    await progressRepository.saveProgress({ levelId: "a", bestMoves: 3, completedAt: at(1), completions: 1 });
    await progressRepository.setLastPlayed("a");
    hintRepository.save({ count: 4, anchorMs: 10 });
    settingsRepository.save({ ...DEFAULT_SETTINGS, volume: 0.1 });
    await levelRepository.save(mapLevel);
    stop();
    const save = await readLocalSave();
    expect(save.progress.a).toEqual({ bestMoves: 3, completedAt: at(1), completions: 1 });
    expect(save.lastPlayed?.levelId).toBe("a");
    expect(save.hints?.stock).toEqual({ count: 4, anchorMs: 10 });
    expect(save.settings?.value.volume).toBe(0.1);
    expect(save.maps["my-map"]?.level.title).toBe("Mine");
  });

  it("round-trips: what is written is what is read back, including map save times", async () => {
    const save: SaveData = {
      progress: { a: { bestMoves: 3, completedAt: at(1), completions: 2, bestTimeMs: 5_000 } },
      lastPlayed: { levelId: "a", at: at(2) },
      settings: { value: { ...DEFAULT_SETTINGS, language: "he" }, updatedAt: at(3) },
      hints: { stock: { count: 2, anchorMs: 99 }, updatedAt: at(4) },
      maps: { "my-map": { source: "imported", savedAt: at(5), level: mapLevel } },
      deletedMaps: { gone: at(6) },
    };
    await writeLocalSave(save, { uid: "me", at: at(7) });
    expect(await readLocalSave()).toEqual(save);
    expect(syncMetaRepository.load()).toMatchObject({ boundUid: "me", lastSyncAt: at(7) });
  });

  it("reads and writes achievements, and reports none while there are none", async () => {
    expect((await readLocalSave()).achievements).toBeUndefined();
    const achievements = { unlocked: { "first-escape": at(1) }, counters: { noHintRuns: 2 } };
    await writeLocalSave({ ...EMPTY_SAVE, achievements });
    expect(achievementRepository.load()).toEqual(achievements);
    expect((await readLocalSave()).achievements).toEqual(achievements);
    // A save without achievements leaves this device's own alone (like settings and hints).
    await writeLocalSave(EMPTY_SAVE);
    expect(achievementRepository.load()).toEqual(achievements);
  });

  it("removes maps the written save does not have", async () => {
    await levelRepository.save(mapLevel);
    await writeLocalSave(EMPTY_SAVE);
    expect((await readLocalSave()).maps).toEqual({});
  });

  it("replaces progress completely instead of mixing it with what was there", async () => {
    await progressRepository.saveProgress({ levelId: "old", bestMoves: 9, completedAt: at(1), completions: 1 });
    await writeLocalSave({ ...EMPTY_SAVE, progress: { fresh: { bestMoves: 2, completedAt: at(2), completions: 1 } } });
    expect(Object.keys((await readLocalSave()).progress)).toEqual(["fresh"]);
  });

  it("leaves this device's own settings alone when the save has none", async () => {
    settingsRepository.save({ ...DEFAULT_SETTINGS, volume: 0.2 });
    await writeLocalSave(EMPTY_SAVE);
    expect(settingsRepository.load().volume).toBe(0.2);
  });

  it("does not announce its own writes as local changes, but tells display code to re-read", async () => {
    const changes = vi.fn();
    const applied = vi.fn();
    const stopChanges = onLocalChange(changes);
    const stopApplied = onRemoteApplied(applied);
    await writeLocalSave({
      ...EMPTY_SAVE,
      progress: { a: { bestMoves: 1, completedAt: at(1), completions: 1 } },
      maps: { "my-map": { source: "created", savedAt: at(2), level: mapLevel } },
      settings: { value: DEFAULT_SETTINGS, updatedAt: at(3) },
      hints: { stock: { count: 1, anchorMs: 1 }, updatedAt: at(4) },
    });
    stopChanges();
    stopApplied();
    expect(changes).not.toHaveBeenCalled();
    expect(applied).toHaveBeenCalledTimes(1);
  });
});
