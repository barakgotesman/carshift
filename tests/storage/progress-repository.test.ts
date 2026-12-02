import { beforeEach, describe, expect, it } from "vitest";
import { progressRepository, recordCompletion } from "../../src/storage/progress-repository";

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
