// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateLevel, type ValidationCode } from "../../src/game/engine";
import { makeLevel, simpleLevel, vehicle } from "./fixtures";

/**
 * Validates data and returns just the error codes (empty when valid).
 *
 * @param input - Level-like data.
 * @returns Codes of all reported problems.
 */
function codes(input: unknown): ValidationCode[] {
  const result = validateLevel(input);
  return result.valid ? [] : result.errors.map((e) => e.code);
}

describe("validateLevel", () => {
  it("accepts a well-formed level", () => {
    const result = validateLevel(simpleLevel);
    expect(result.valid).toBe(true);
  });

  it("accepts a JSON round trip", () => {
    expect(validateLevel(JSON.parse(JSON.stringify(simpleLevel))).valid).toBe(true);
  });

  it("rejects non-objects and malformed JSON shapes with readable messages", () => {
    for (const bad of [null, 42, "x", [], {}]) {
      const result = validateLevel(bad);
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.errors[0]?.message).toBeTruthy();
    }
  });

  it("rejects an unsupported schema version", () => {
    expect(codes({ ...simpleLevel, schemaVersion: 2 })).toEqual(["schema"]);
  });

  it("rejects unknown (possibly executable) fields", () => {
    expect(validateLevel({ ...simpleLevel, script: "alert(1)" }).valid).toBe(false);
  });

  it("rejects non-integer coordinates and invalid lengths", () => {
    const frac = makeLevel([vehicle("escape", "escape", 2.5, 0, "h")]);
    expect(codes(frac)).toContain("schema");
    const long = makeLevel([{ ...vehicle("escape", "escape", 2, 0, "h"), length: 4 as 2 }]);
    expect(codes(long)).toContain("schema");
  });

  it("rejects unsafe colours", () => {
    const bad = makeLevel([
      { ...vehicle("escape", "escape", 2, 0, "h"), color: "red; background:url(x)" },
    ]);
    expect(codes(bad)).toContain("schema");
  });

  it("rejects out-of-range board sizes", () => {
    expect(codes(makeLevel(simpleLevel.vehicles, { board: { rows: 1, cols: 6, exit: { side: "right", index: 0 } } }))).toContain("board-size");
    expect(codes(makeLevel(simpleLevel.vehicles, { board: { rows: 6, cols: 99, exit: { side: "right", index: 2 } } }))).toContain("board-size");
  });

  it("rejects an exit index outside the board", () => {
    const level = makeLevel(simpleLevel.vehicles, {
      board: { rows: 6, cols: 6, exit: { side: "right", index: 6 } },
    });
    expect(codes(level)).toContain("exit-out-of-range");
  });

  it("reports duplicate vehicle ids", () => {
    const level = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      vehicle("a", "car", 0, 0, "h"),
      vehicle("a", "car", 4, 0, "h"),
    ]);
    expect(codes(level)).toContain("duplicate-vehicle-id");
  });

  it("reports a vehicle extending beyond the board", () => {
    const level = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      vehicle("t", "truck", 0, 4, "h"),
    ]);
    const result = validateLevel(level);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.find((e) => e.code === "out-of-bounds")?.message).toBe(
        "Vehicle t extends beyond the board.",
      );
    }
  });

  it("reports each overlapping vehicle against the first vehicle on the cell", () => {
    const level = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      vehicle("a", "car", 1, 1, "v"),
      vehicle("b", "truck", 2, 1, "h"),
    ]);
    const result = validateLevel(level);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      const overlaps = result.errors.filter((e) => e.code === "overlap");
      // All three vehicles share cell (2,1). The first claimant (escape) is
      // reported against each later one: escape-a and escape-b.
      expect(overlaps.map((e) => e.message)).toEqual([
        "Vehicle escape overlaps vehicle a.",
        "Vehicle escape overlaps vehicle b.",
      ]);
    }
  });

  it("rejects a car/truck whose length does not match its kind", () => {
    const level = makeLevel([
      vehicle("escape", "escape", 2, 0, "h"),
      vehicle("c", "car", 0, 0, "h", 3),
    ]);
    expect(codes(level)).toContain("vehicle-length-mismatch");
  });

  it("requires exactly one escape vehicle matching escapeVehicleId", () => {
    expect(codes(makeLevel([vehicle("a", "car", 0, 0, "h")]))).toEqual(
      expect.arrayContaining(["escape-missing", "escape-mismatch"]),
    );
    expect(
      codes(
        makeLevel([
          vehicle("escape", "escape", 2, 0, "h"),
          vehicle("e2", "escape", 4, 0, "h"),
        ]),
      ),
    ).toContain("escape-multiple");
    expect(
      codes({ ...simpleLevel, escapeVehicleId: "b" }),
    ).toContain("escape-mismatch");
  });

  it("rejects an escape vehicle that does not line up with the exit", () => {
    const wrongRow = makeLevel([vehicle("escape", "escape", 3, 0, "h")]);
    const wrongAxis = makeLevel([vehicle("escape", "escape", 2, 0, "v")]);
    expect(codes(wrongRow)).toEqual(["escape-misaligned"]);
    expect(codes(wrongAxis)).toEqual(["escape-misaligned"]);
  });

  it("treats script-like strings as plain text", () => {
    const level = { ...simpleLevel, title: "<img src=x onerror=alert(1)>" };
    const result = validateLevel(level);
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.level.title).toBe("<img src=x onerror=alert(1)>");
  });

  it("does not mutate its input", () => {
    const input = structuredClone(simpleLevel);
    const snapshot = JSON.stringify(input);
    validateLevel(input);
    expect(JSON.stringify(input)).toBe(snapshot);
  });
});
