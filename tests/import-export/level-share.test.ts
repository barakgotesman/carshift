import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import type { LevelDefinition } from "../../src/game/engine";
import {
  LevelFileError,
  MAX_LEVEL_FILE_BYTES,
  commitImport,
  createLevelBlob,
  levelFileName,
  levelToJson,
  parseLevelText,
  prepareImport,
} from "../../src/services/import-export/level-share";
import { copyLevelJson, shareLevel } from "../../src/services/sharing/share-level";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { levelRepository } from "../../src/storage/level-repository";

const base = BUILT_IN_LEVELS[0]!;
const mine: LevelDefinition = { ...base, id: "custom-aaaa1111", title: "First Escape" };

/** A valid map nobody can solve: two vertical trucks fill column 4 and cannot move. */
const unsolvable: LevelDefinition = {
  schemaVersion: 1,
  id: "custom-stuck",
  title: "Stuck",
  board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
  escapeVehicleId: "escape",
  difficulty: "easy",
  vehicles: [
    { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
    { id: "t1", kind: "truck", row: 0, col: 4, length: 3, orientation: "vertical" },
    { id: "t2", kind: "truck", row: 3, col: 4, length: 3, orientation: "vertical" },
  ],
};

/** Closes the shared connection and deletes the database between tests. */
async function wipe(): Promise<void> {
  await closeDbForTests();
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

/**
 * Returns the thrown LevelFileError so its code and issues can be asserted.
 *
 * @param text - Map text to parse.
 */
function parseError(text: string): LevelFileError {
  try {
    parseLevelText(text);
  } catch (error) {
    if (error instanceof LevelFileError) return error;
    throw error;
  }
  throw new Error("expected parseLevelText to throw");
}

describe("map files", () => {
  it("round-trips a level through export and import text", () => {
    const text = levelToJson(mine);
    expect(text).toContain("\n"); // readable, formatted
    expect(parseLevelText(text)).toEqual(mine);
  });

  it("exports a blob containing only the level data", async () => {
    const blob = createLevelBlob(mine);
    expect(blob.type).toBe("application/json");
    expect(JSON.parse(await blob.text())).toEqual(mine);
  });

  it("derives a safe filename from the title and id", () => {
    expect(levelFileName(mine)).toBe("first-escape-custom-aaaa1111.json");
    const nasty = levelFileName({ ...mine, title: "../../Evil <script>\\x", id: "a/b" });
    expect(nasty).toMatch(/^[a-z0-9-]+\.json$/);
    // Titles with no Latin letters fall back to the id.
    expect(levelFileName({ ...mine, title: "מפה" })).toBe("custom-aaaa1111.json");
  });

  it("rejects oversized files, invalid JSON and wrong schema versions", () => {
    expect(parseError("x".repeat(MAX_LEVEL_FILE_BYTES + 1)).code).toBe("too-large");
    expect(parseError("{not json").code).toBe("not-json");
    const wrongVersion = parseError(JSON.stringify({ ...mine, schemaVersion: 2 }));
    expect(wrongVersion.code).toBe("invalid");
    expect(wrongVersion.issues.length).toBeGreaterThan(0);
  });

  it("explains invalid coordinates, overlaps and unknown fields", () => {
    const badCoord = parseError(
      JSON.stringify({ ...mine, vehicles: mine.vehicles.map((v, i) => (i === 0 ? { ...v, row: 1.5 } : v)) }),
    );
    expect(badCoord.issues[0]?.message).toContain("vehicles[0].row");

    const overlapping = parseError(
      JSON.stringify({ ...mine, vehicles: [...mine.vehicles, { ...mine.vehicles[0]!, id: "clone" }] }),
    );
    expect(overlapping.issues.some((i) => i.code === "overlap")).toBe(true);

    // Executable-looking extras are refused, not ignored.
    expect(parseError(JSON.stringify({ ...mine, onload: "alert(1)" })).code).toBe("invalid");
  });
});

describe("import flow", () => {
  beforeEach(wipe);
  afterEach(wipe);

  it("verifies a map with the solver and saves it as imported", async () => {
    const preview = await prepareImport(levelToJson(mine), new Set());
    expect(preview.verification.status).toBe("verified");
    expect(preview.idChanged).toBe(false);
    await commitImport(levelRepository, preview);
    expect(await levelRepository.getById(mine.id)).toEqual(mine);
  });

  it("gives a clashing id a new one and never overwrites the existing map", async () => {
    await levelRepository.save({ ...mine, title: "Original" });
    const preview = await prepareImport(levelToJson({ ...mine, title: "Incoming" }), new Set([mine.id]));
    expect(preview.idChanged).toBe(true);
    expect(preview.sourceId).toBe(mine.id);
    expect(preview.level.id).not.toBe(mine.id);
    await commitImport(levelRepository, preview);
    expect((await levelRepository.getById(mine.id))?.title).toBe("Original");
    expect((await levelRepository.getById(preview.level.id))?.title).toBe("Incoming");
  });

  it("refuses to save a map the solver could not verify", async () => {
    const preview = await prepareImport(levelToJson(unsolvable), new Set());
    expect(preview.verification.status).toBe("unsolvable");
    await expect(commitImport(levelRepository, preview)).rejects.toThrow();
    expect(await levelRepository.list()).toEqual([]);
  });

  it("refuses to save when the id was taken after the preview", async () => {
    const preview = await prepareImport(levelToJson(mine), new Set());
    await levelRepository.save({ ...mine, title: "Raced in" });
    await expect(commitImport(levelRepository, preview)).rejects.toThrow();
    expect((await levelRepository.getById(mine.id))?.title).toBe("Raced in");
  });

  it("keeps hostile text as plain data", async () => {
    const title = "<img src=x onerror=alert(1)>";
    const preview = await prepareImport(levelToJson({ ...mine, title }), new Set());
    expect(preview.level.title).toBe(title);
  });
});

describe("sharing", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the Web Share API when it can send files", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { canShare: () => true, share });
    expect(await shareLevel(mine)).toBe("shared");
    const data = share.mock.calls[0]![0] as ShareData;
    expect(data.files?.[0]?.name).toBe("first-escape-custom-aaaa1111.json");
  });

  it("treats closing the share sheet as a cancel, not a failure", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"));
    vi.stubGlobal("navigator", { canShare: () => true, share });
    expect(await shareLevel(mine)).toBe("cancelled");
  });

  it("falls back to a download when file sharing is unavailable", async () => {
    vi.stubGlobal("navigator", {});
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    expect(await shareLevel(mine)).toBe("downloaded");
    expect(click).toHaveBeenCalledOnce();
  });

  it("refuses to share an invalid map", async () => {
    expect(await shareLevel({ ...mine, vehicles: [] })).toBe("invalid");
  });

  it("copies JSON to the clipboard, and reports when it cannot", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyLevelJson(mine)).toBe(true);
    expect(writeText).toHaveBeenCalledWith(levelToJson(mine));
    vi.stubGlobal("navigator", {});
    expect(await copyLevelJson(mine)).toBe(false);
  });
});
