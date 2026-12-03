import { beforeEach, describe, expect, it } from "vitest";
import { compareRun, progressRepository, recordCompletion } from "../../src/storage/progress-repository";

describe("recordCompletion", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");

  it("creates the first record", () => {
    expect(recordCompletion(undefined, "a", 7, t0)).toEqual({
      levelId: "a",
      bestMoves: 7,
      completedAt: t0.toISOString(),
      completions: 1,
    });
  });

  it("keeps the best moves and the first completion time", () => {
    const first = recordCompletion(undefined, "a", 7, t0);
    const worse = recordCompletion(first, "a", 12, new Date("2027-01-01"));
    expect(worse.bestMoves).toBe(7);
    expect(worse.completedAt).toBe(t0.toISOString());
    expect(worse.completions).toBe(2);
    expect(recordCompletion(worse, "a", 5).bestMoves).toBe(5);
  });
});

describe("best time", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");

  it("stores the first time and keeps the fastest one", () => {
    const first = recordCompletion(undefined, "a", 7, t0, 41_234.6);
    expect(first.bestTimeMs).toBe(41_235);
    const slower = recordCompletion(first, "a", 9, t0, 60_000);
    expect(slower.bestTimeMs).toBe(41_235);
    expect(recordCompletion(slower, "a", 9, t0, 30_000).bestTimeMs).toBe(30_000);
  });

  it("keeps an earlier time when a later run is untimed, and adds a time to an untimed record", () => {
    const timed = recordCompletion(undefined, "a", 7, t0, 5_000);
    expect(recordCompletion(timed, "a", 7, t0).bestTimeMs).toBe(5_000);
    const untimed = recordCompletion(undefined, "b", 7, t0);
    expect(untimed).not.toHaveProperty("bestTimeMs");
    expect(recordCompletion(untimed, "b", 7, t0, 8_000).bestTimeMs).toBe(8_000);
  });

  it("compares a run with the saved record; ties are not records", () => {
    const saved = recordCompletion(undefined, "a", 7, t0, 20_000);
    expect(compareRun(undefined, 9, 50_000)).toEqual({ newMovesRecord: true, newTimeRecord: true });
    expect(compareRun(saved, 7, 20_000)).toEqual({ newMovesRecord: false, newTimeRecord: false });
    expect(compareRun(saved, 6, 25_000)).toEqual({ newMovesRecord: true, newTimeRecord: false });
    expect(compareRun(saved, 8, 19_999)).toEqual({ newMovesRecord: false, newTimeRecord: true });
    // A level finished before the timer existed: the first timed run counts as a time record.
    const untimed = recordCompletion(undefined, "b", 7, t0);
    expect(compareRun(untimed, 7, 90_000).newTimeRecord).toBe(true);
  });

  it("round-trips through storage and still reads progress saved without a time", async () => {
    window.localStorage.clear();
    await progressRepository.saveProgress(recordCompletion(undefined, "timed", 3, t0, 12_345));
    expect((await progressRepository.getProgress("timed"))?.bestTimeMs).toBe(12_345);
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({ schemaVersion: 1, levels: { old: { bestMoves: 5, completedAt: "2026-01-01T00:00:00Z", completions: 1 } } }),
    );
    expect((await progressRepository.getProgress("old"))?.bestMoves).toBe(5);
  });
});

describe("progressRepository", () => {
  beforeEach(() => window.localStorage.clear());

  it("saves, reads and lists progress and the last played level", async () => {
    expect(await progressRepository.getAllProgress()).toEqual([]);
    const entry = recordCompletion(undefined, "starter-01", 1);
    await progressRepository.saveProgress(entry);
    await progressRepository.setLastPlayed("starter-02");
    expect(await progressRepository.getProgress("starter-01")).toEqual(entry);
    expect(await progressRepository.getProgress("nope")).toBeUndefined();
    expect(await progressRepository.getAllProgress()).toEqual([entry]);
    expect(await progressRepository.getLastPlayed()).toBe("starter-02");
  });

  it("ignores corrupt stored data", async () => {
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({ schemaVersion: 1, levels: { a: { bestMoves: -3 } } }),
    );
    expect(await progressRepository.getAllProgress()).toEqual([]);
    window.localStorage.setItem("carshift.progress", "{broken");
    expect(await progressRepository.getAllProgress()).toEqual([]);
  });

  it("reports quota errors as StorageError", async () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    try {
      await expect(progressRepository.setLastPlayed("x")).rejects.toMatchObject({ kind: "quota" });
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});
