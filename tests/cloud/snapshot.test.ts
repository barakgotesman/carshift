// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import {
  EMPTY_SAVE,
  mapDocId,
  MAX_LEVEL_JSON_CHARS,
  parseCloudMap,
  parseCloudState,
  toCloudMap,
  toCloudState,
  type SaveData,
} from "../../src/services/cloud/snapshot";
import { DEFAULT_SETTINGS } from "../../src/storage/settings-repository";

const full: SaveData = {
  progress: { "starter-01": { bestMoves: 4, completedAt: "2026-12-01T10:00:00.000Z", completions: 2, bestTimeMs: 8_000 } },
  lastPlayed: { levelId: "starter-01", at: "2026-12-02T10:00:00.000Z" },
  settings: { value: DEFAULT_SETTINGS, updatedAt: "2026-12-03T10:00:00.000Z" },
  hints: { stock: { count: 3, anchorMs: 1_700_000_000_000 }, updatedAt: "2026-12-04T10:00:00.000Z" },
  maps: {},
  deletedMaps: { gone: "2026-12-05T10:00:00.000Z" },
};

describe("cloud state document", () => {
  it("round-trips through the stored form", () => {
    const { maps: _maps, ...withoutMaps } = full;
    void _maps;
    expect(parseCloudState(toCloudState(full))).toEqual(withoutMaps);
  });

  it("round-trips an empty save", () => {
    expect(parseCloudState(toCloudState(EMPTY_SAVE))).toEqual({ progress: {}, deletedMaps: {} });
  });

  it("rejects anything that is not a version-1 document", () => {
    for (const bad of [null, "text", 5, [], {}, { schemaVersion: 2, progress: {}, deletedMaps: {} }]) {
      expect(parseCloudState(bad)).toBeUndefined();
    }
  });

  it("rejects out-of-range or wrongly typed progress", () => {
    const doc = toCloudState(full);
    const badEntries = [
      { bestMoves: -1 },
      { bestMoves: 1.5 },
      { completions: 0 },
      { bestTimeMs: 90_000_000 },
      { completedAt: "not a date" },
    ];
    for (const patch of badEntries) {
      const entry = { ...full.progress["starter-01"]!, ...patch };
      expect(parseCloudState({ ...doc, progress: { x: entry } })).toBeUndefined();
    }
  });

  it("drops invalid settings but keeps the rest of the document", () => {
    const doc = { ...toCloudState(full), settings: { value: { language: "klingon" }, updatedAt: "2026-12-03T10:00:00.000Z" } };
    const parsed = parseCloudState(doc);
    expect(parsed).toBeDefined();
    expect(parsed?.settings).toBeUndefined();
    expect(Object.keys(parsed?.progress ?? {})).toEqual(["starter-01"]);
  });

  it("rejects a hint count above the maximum", () => {
    const doc = { ...toCloudState(full), hints: { count: 99, anchorMs: 0, updatedAt: "2026-12-04T10:00:00.000Z" } };
    expect(parseCloudState(doc)).toBeUndefined();
  });
});

describe("cloud map document", () => {
  const level = { ...BUILT_IN_LEVELS[0]!, id: "my-map" };
  const record = { source: "created" as const, savedAt: "2026-12-01T10:00:00.000Z", level };

  it("round-trips a valid map", () => {
    expect(parseCloudMap(toCloudMap(record))).toEqual(record);
  });

  it("stores the level as text", () => {
    expect(typeof toCloudMap(record).levelJson).toBe("string");
  });

  it("rejects invalid JSON, invalid levels and oversized text", () => {
    const doc = toCloudMap(record);
    expect(parseCloudMap({ ...doc, levelJson: "{not json" })).toBeUndefined();
    expect(parseCloudMap({ ...doc, levelJson: JSON.stringify({ schemaVersion: 1, id: "x" }) })).toBeUndefined();
    expect(parseCloudMap({ ...doc, levelJson: "x".repeat(MAX_LEVEL_JSON_CHARS + 1) })).toBeUndefined();
  });

  it("rejects an unknown source or schema version", () => {
    const doc = toCloudMap(record);
    expect(parseCloudMap({ ...doc, source: "hacked" })).toBeUndefined();
    expect(parseCloudMap({ ...doc, schemaVersion: 7 })).toBeUndefined();
  });

  it("never evaluates map text: a script in the title stays plain text", () => {
    const evil = { ...record, level: { ...level, title: "<img src=x onerror=alert(1)>" } };
    expect(parseCloudMap(toCloudMap(evil))?.level.title).toBe("<img src=x onerror=alert(1)>");
  });
});

describe("mapDocId", () => {
  it("makes ids safe for document names (no slash, no dot-only names)", () => {
    expect(mapDocId("a/b")).not.toContain("/");
    expect(mapDocId(".")).not.toBe(".");
    expect(mapDocId("..")).not.toBe("..");
    expect(mapDocId("my map")).toBe("my%20map");
  });

  it("keeps distinct ids distinct", () => {
    expect(mapDocId("a/b")).not.toBe(mapDocId("a%2Fb"));
  });
});
