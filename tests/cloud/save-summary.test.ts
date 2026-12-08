// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { mergeSaves } from "../../src/services/cloud/merge";
import {
  applyChoice,
  decideSignInFlow,
  hasData,
  recommendChoice,
  summarizeSave,
} from "../../src/services/cloud/save-summary";
import { EMPTY_SAVE, type ProgressEntry, type SaveData } from "../../src/services/cloud/snapshot";
import { DEFAULT_SETTINGS } from "../../src/storage/settings-repository";

const done = (day: number): ProgressEntry => ({
  bestMoves: 5,
  completedAt: `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`,
  completions: 1,
});
/** A save with the first `n` pack levels completed. */
const solvedFirst = (n: number): SaveData => ({
  ...EMPTY_SAVE,
  progress: Object.fromEntries(BUILT_IN_LEVELS.slice(0, n).map((level, i) => [level.id, done(1 + (i % 7))])),
});
const numberOf = (id: string): number | undefined => {
  const index = BUILT_IN_LEVELS.findIndex((level) => level.id === id);
  return index < 0 ? undefined : index + 1;
};
const withMap = (save: SaveData, id: string): SaveData => ({
  ...save,
  maps: { ...save.maps, [id]: { source: "created", savedAt: "2026-12-01T10:00:00.000Z", level: { ...BUILT_IN_LEVELS[0]!, id } } },
});

describe("hasData", () => {
  it("is false for an empty save and for default settings that were never changed", () => {
    expect(hasData(EMPTY_SAVE)).toBe(false);
  });

  it("is true for a completed level, a saved map, or changed settings", () => {
    expect(hasData(solvedFirst(1))).toBe(true);
    expect(hasData(withMap(EMPTY_SAVE, "m"))).toBe(true);
    expect(hasData({ ...EMPTY_SAVE, settings: { value: DEFAULT_SETTINGS, updatedAt: "2026-12-01T10:00:00.000Z" } })).toBe(true);
  });
});

describe("summarizeSave", () => {
  it("counts solved levels, the highest level reached and the maps", () => {
    const summary = summarizeSave(withMap(solvedFirst(3), "m"), numberOf);
    expect(summary).toMatchObject({ solved: 3, highestLevel: 3, maps: 1, hasData: true });
  });

  it("prefers the last-played time and falls back to the newest completion", () => {
    const base = solvedFirst(2);
    expect(summarizeSave(base, numberOf).lastActivity).toBeDefined();
    const played = { ...base, lastPlayed: { levelId: "x", at: "2026-12-07T08:00:00.000Z" } };
    expect(summarizeSave(played, numberOf).lastActivity).toBe("2026-12-07T08:00:00.000Z");
  });

  it("ignores ids that are not in the pack when finding the highest level", () => {
    const save = { ...EMPTY_SAVE, progress: { "mystery-level": done(1) } };
    expect(summarizeSave(save, numberOf)).toMatchObject({ solved: 1, highestLevel: 0 });
  });

  it("describes an empty save", () => {
    expect(summarizeSave(EMPTY_SAVE, numberOf)).toEqual({ solved: 0, highestLevel: 0, maps: 0, hasData: false });
  });
});

describe("decideSignInFlow (when the dialog appears)", () => {
  const cloud400 = solvedFirst(100);
  const local2 = solvedFirst(2);

  it("loads the cloud copy on a fresh device without asking", () => {
    expect(decideSignInFlow({ local: EMPTY_SAVE, cloud: cloud400, uid: "me" })).toEqual({ kind: "load-cloud" });
  });

  it("does nothing special when both sides are empty", () => {
    expect(decideSignInFlow({ local: EMPTY_SAVE, cloud: EMPTY_SAVE, uid: "me" })).toEqual({ kind: "merge" });
  });

  it("uploads this device on the very first sign-in when the cloud is empty", () => {
    expect(decideSignInFlow({ local: local2, cloud: EMPTY_SAVE, uid: "me" })).toEqual({ kind: "upload-local" });
  });

  it("ASKS when a new device with a little progress meets a big cloud save", () => {
    expect(decideSignInFlow({ local: local2, cloud: cloud400, uid: "me" })).toEqual({ kind: "choose", reason: "first-sync" });
  });

  it("merges silently for the same account as last time", () => {
    expect(decideSignInFlow({ local: local2, cloud: cloud400, boundUid: "me", uid: "me" })).toEqual({ kind: "merge" });
  });

  it("ASKS when another account signs in on a device that holds someone else's progress", () => {
    expect(decideSignInFlow({ local: local2, cloud: cloud400, boundUid: "alex", uid: "me" })).toEqual({
      kind: "choose",
      reason: "other-account",
    });
  });

  it("asks about another account's progress even when this account's cloud save is empty", () => {
    expect(decideSignInFlow({ local: local2, cloud: EMPTY_SAVE, boundUid: "alex", uid: "me" })).toEqual({
      kind: "choose",
      reason: "other-account",
    });
  });
});

describe("recommendChoice", () => {
  it("recommends the cloud save when it has everything this device has (400 levels versus the same first 2)", () => {
    expect(recommendChoice(solvedFirst(2), solvedFirst(100))).toBe("use-cloud");
  });

  it("recommends keeping this device when the cloud has nothing it lacks", () => {
    expect(recommendChoice(solvedFirst(100), solvedFirst(2))).toBe("keep-device");
  });

  it("recommends combining when each side has progress the other lacks", () => {
    const local = { ...EMPTY_SAVE, progress: { [BUILT_IN_LEVELS[0]!.id]: done(1) } };
    const cloud = { ...EMPTY_SAVE, progress: { [BUILT_IN_LEVELS[1]!.id]: done(2) } };
    expect(recommendChoice(local, cloud)).toBe("combine");
  });

  it("counts maps as progress too", () => {
    expect(recommendChoice(withMap(EMPTY_SAVE, "mine"), solvedFirst(5))).toBe("combine");
  });
});

describe("applyChoice (what each choice writes)", () => {
  const local = withMap(solvedFirst(2), "local-map");
  const cloud = withMap(solvedFirst(100), "cloud-map");

  it("use-cloud: the device becomes the cloud copy and the device's data is backed up", () => {
    const result = applyChoice("use-cloud", local, cloud);
    expect(result.nextLocal).toEqual(cloud);
    expect(result.nextCloud).toEqual(cloud);
    expect(result.replaced).toEqual({ side: "device", save: local });
  });

  it("keep-device: the cloud becomes this device's data and the old cloud copy is backed up", () => {
    const result = applyChoice("keep-device", local, cloud);
    expect(result.nextCloud).toEqual(local);
    expect(result.nextLocal).toEqual(local);
    expect(result.replaced).toEqual({ side: "cloud", save: cloud });
  });

  it("combine: both sides get everything and nothing is replaced", () => {
    const result = applyChoice("combine", local, cloud);
    expect(result.replaced).toBeUndefined();
    expect(Object.keys(result.nextLocal.progress)).toHaveLength(100);
    expect(Object.keys(result.nextLocal.maps).sort()).toEqual(["cloud-map", "local-map"]);
    expect(result.nextCloud).toEqual(result.nextLocal);
    expect(result.nextLocal).toEqual(mergeSaves(local, cloud));
  });

  it("never changes its inputs", () => {
    const before = structuredClone([local, cloud]);
    for (const choice of ["use-cloud", "keep-device", "combine"] as const) applyChoice(choice, local, cloud);
    expect([local, cloud]).toEqual(before);
  });
});
