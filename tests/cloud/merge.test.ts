// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { mergeProgressEntry, mergeSaves, TOMBSTONE_TTL_MS } from "../../src/services/cloud/merge";
import { EMPTY_SAVE, type MapRecord, type SaveData } from "../../src/services/cloud/snapshot";
import { DEFAULT_SETTINGS } from "../../src/storage/settings-repository";

const NOW = Date.parse("2026-12-08T12:00:00.000Z");
const map = (id: string, savedAt: string): MapRecord => ({
  source: "created",
  savedAt,
  level: { ...BUILT_IN_LEVELS[0]!, id },
});
const save = (partial: Partial<SaveData>): SaveData => ({ ...EMPTY_SAVE, ...partial });

describe("mergeProgressEntry", () => {
  it("keeps the fewest moves, fastest time, earliest completion and most completions", () => {
    const merged = mergeProgressEntry(
      { bestMoves: 12, completedAt: "2026-12-02T10:00:00.000Z", completions: 2, bestTimeMs: 90_000 },
      { bestMoves: 9, completedAt: "2026-12-01T10:00:00.000Z", completions: 5, bestTimeMs: 120_000 },
    );
    expect(merged).toEqual({ bestMoves: 9, completedAt: "2026-12-01T10:00:00.000Z", completions: 5, bestTimeMs: 90_000 });
  });

  it("keeps a time that only one side has, and leaves it out when neither has one", () => {
    const base = { bestMoves: 5, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 };
    expect(mergeProgressEntry({ ...base, bestTimeMs: 7_000 }, base).bestTimeMs).toBe(7_000);
    expect("bestTimeMs" in mergeProgressEntry(base, base)).toBe(false);
  });

  it("does not change its inputs", () => {
    const a = { bestMoves: 5, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 };
    const b = { bestMoves: 3, completedAt: "2026-12-02T10:00:00.000Z", completions: 2 };
    const copy = structuredClone([a, b]);
    mergeProgressEntry(a, b);
    expect([a, b]).toEqual(copy);
  });
});

describe("mergeSaves: progress", () => {
  it("keeps a level completed on either side", () => {
    const entry = { bestMoves: 4, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 };
    const merged = mergeSaves(save({ progress: { a: entry } }), save({ progress: { b: entry } }), NOW);
    expect(Object.keys(merged.progress).sort()).toEqual(["a", "b"]);
  });

  it("is symmetrical", () => {
    const a = save({ progress: { x: { bestMoves: 6, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 } } });
    const b = save({ progress: { x: { bestMoves: 4, completedAt: "2026-12-03T10:00:00.000Z", completions: 3 } } });
    expect(mergeSaves(a, b, NOW)).toEqual(mergeSaves(b, a, NOW));
  });

  it("merging a save with itself changes nothing", () => {
    const a = save({
      progress: { x: { bestMoves: 6, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 } },
      maps: { m: map("m", "2026-12-01T10:00:00.000Z") },
    });
    expect(mergeSaves(a, a, NOW)).toEqual(a);
  });
});

describe("mergeSaves: last played, settings and hints (newest wins)", () => {
  it("takes the most recent last-played level", () => {
    const a = save({ lastPlayed: { levelId: "old", at: "2026-12-01T10:00:00.000Z" } });
    const b = save({ lastPlayed: { levelId: "new", at: "2026-12-02T10:00:00.000Z" } });
    expect(mergeSaves(a, b, NOW).lastPlayed?.levelId).toBe("new");
  });

  it("takes the settings that changed most recently, as one unit", () => {
    const quiet = { ...DEFAULT_SETTINGS, soundEnabled: false, language: "he" as const };
    const loud = { ...DEFAULT_SETTINGS, volume: 0.9 };
    const a = save({ settings: { value: quiet, updatedAt: "2026-12-01T10:00:00.000Z" } });
    const b = save({ settings: { value: loud, updatedAt: "2026-12-05T10:00:00.000Z" } });
    expect(mergeSaves(a, b, NOW).settings?.value).toEqual(loud);
    expect(mergeSaves(b, a, NOW).settings?.value).toEqual(loud);
  });

  it("lets settings that were never changed lose to ones that were", () => {
    const changed = save({ settings: { value: { ...DEFAULT_SETTINGS, language: "he" }, updatedAt: "2026-12-01T10:00:00.000Z" } });
    expect(mergeSaves(EMPTY_SAVE, changed, NOW).settings?.value.language).toBe("he");
    expect(mergeSaves(changed, EMPTY_SAVE, NOW).settings?.value.language).toBe("he");
    expect(mergeSaves(EMPTY_SAVE, EMPTY_SAVE, NOW).settings).toBeUndefined();
  });

  it("does not refund a spent hint: the newer count wins even when it is lower", () => {
    const spent = save({ hints: { stock: { count: 2, anchorMs: 5 }, updatedAt: "2026-12-08T11:59:00.000Z" } });
    const stale = save({ hints: { stock: { count: 5, anchorMs: 0 }, updatedAt: "2026-12-08T09:00:00.000Z" } });
    expect(mergeSaves(spent, stale, NOW).hints?.stock.count).toBe(2);
    expect(mergeSaves(stale, spent, NOW).hints?.stock.count).toBe(2);
  });

  it("compares times as dates, not as text, when offsets differ", () => {
    // 10:00 at +02:00 is 08:00 UTC, which is earlier than 09:00 UTC even though "10" > "09".
    const a = save({ lastPlayed: { levelId: "early", at: "2026-12-01T10:00:00.000+02:00" } });
    const b = save({ lastPlayed: { levelId: "late", at: "2026-12-01T09:00:00.000Z" } });
    expect(mergeSaves(a, b, NOW).lastPlayed?.levelId).toBe("late");
  });
});

describe("mergeSaves: maps and deletions", () => {
  it("keeps maps from both sides", () => {
    const merged = mergeSaves(
      save({ maps: { a: map("a", "2026-12-01T10:00:00.000Z") } }),
      save({ maps: { b: map("b", "2026-12-01T10:00:00.000Z") } }),
      NOW,
    );
    expect(Object.keys(merged.maps).sort()).toEqual(["a", "b"]);
  });

  it("keeps the newer copy when both sides have the same map", () => {
    const older = { ...map("a", "2026-12-01T10:00:00.000Z"), level: { ...BUILT_IN_LEVELS[0]!, id: "a", title: "old" } };
    const newer = { ...map("a", "2026-12-02T10:00:00.000Z"), level: { ...BUILT_IN_LEVELS[0]!, id: "a", title: "new" } };
    expect(mergeSaves(save({ maps: { a: older } }), save({ maps: { a: newer } }), NOW).maps.a?.level.title).toBe("new");
    expect(mergeSaves(save({ maps: { a: newer } }), save({ maps: { a: older } }), NOW).maps.a?.level.title).toBe("new");
  });

  it("drops a map that was deleted after its last save, and keeps the deletion record", () => {
    const merged = mergeSaves(
      save({ maps: { a: map("a", "2026-12-01T10:00:00.000Z") } }),
      save({ deletedMaps: { a: "2026-12-03T10:00:00.000Z" } }),
      NOW,
    );
    expect(merged.maps.a).toBeUndefined();
    expect(merged.deletedMaps.a).toBe("2026-12-03T10:00:00.000Z");
  });

  it("keeps a map that was saved again after it was deleted, and forgets the old record", () => {
    const merged = mergeSaves(
      save({ maps: { a: map("a", "2026-12-05T10:00:00.000Z") } }),
      save({ deletedMaps: { a: "2026-12-03T10:00:00.000Z" } }),
      NOW,
    );
    expect(merged.maps.a).toBeDefined();
    expect(merged.deletedMaps.a).toBeUndefined();
  });

  it("drops deletion records older than the time-to-live", () => {
    const old = new Date(NOW - TOMBSTONE_TTL_MS - 1000).toISOString();
    const recent = new Date(NOW - 1000).toISOString();
    const merged = mergeSaves(save({ deletedMaps: { old, recent } }), EMPTY_SAVE, NOW);
    expect(merged.deletedMaps).toEqual({ recent });
  });
});
