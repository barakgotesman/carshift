import { beforeEach, describe, expect, it } from "vitest";
import { FULL_HINT_STOCK, MAX_HINTS } from "../../src/game/hints/hint-stock";
import { hintRepository } from "../../src/storage/hint-repository";

const KEY = "carshift.hints";

describe("hint repository", () => {
  beforeEach(() => window.localStorage.clear());

  it("returns a full allowance when nothing is saved", () => {
    expect(hintRepository.load()).toEqual(FULL_HINT_STOCK);
  });

  it("round-trips a saved allowance", () => {
    hintRepository.save({ count: 2, anchorMs: 1_700_000_000_000 });
    expect(hintRepository.load()).toEqual({ count: 2, anchorMs: 1_700_000_000_000 });
  });

  it("stores a schema version with the data", () => {
    hintRepository.save({ count: 1, anchorMs: 5 });
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? "{}")).toMatchObject({ schemaVersion: 1, count: 1 });
  });

  it("falls back to a full allowance for corrupt, out-of-range or unknown-version data", () => {
    const bad = [
      "{oops",
      JSON.stringify({ schemaVersion: 1, count: MAX_HINTS + 1, anchorMs: 0 }),
      JSON.stringify({ schemaVersion: 1, count: -1, anchorMs: 0 }),
      JSON.stringify({ schemaVersion: 1, count: 1.5, anchorMs: 0 }),
      JSON.stringify({ schemaVersion: 1, count: 2, anchorMs: "soon" }),
      JSON.stringify({ schemaVersion: 99, count: 2, anchorMs: 0 }),
    ];
    for (const value of bad) {
      window.localStorage.setItem(KEY, value);
      expect(hintRepository.load()).toEqual(FULL_HINT_STOCK);
    }
  });

  it("does not throw when storage refuses writes", () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("quota", "QuotaExceededError");
    };
    try {
      expect(() => hintRepository.save({ count: 1, anchorMs: 1 })).not.toThrow();
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});
