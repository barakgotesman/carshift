// @vitest-environment node
import { describe, expect, it } from "vitest";
import he from "../src/i18n/locales/he.json";
import en from "../src/i18n/locales/en.json";
import { translate } from "../src/i18n";

describe("translate plurals", () => {
  it("uses the singular form only when n is exactly 1", () => {
    expect(translate("en", "complete.moves", { n: 1 })).toBe("You escaped in 1 move.");
    expect(translate("en", "complete.moves", { n: 0 })).toBe("You escaped in 0 moves.");
    expect(translate("en", "complete.moves", { n: 7 })).toBe("You escaped in 7 moves.");
  });

  it("ignores .one entries for keys that have none", () => {
    expect(translate("en", "game.moves", { n: 1 })).toBe("Moves: 1");
  });

  it("supports singular forms in Hebrew", () => {
    expect(translate("he", "complete.best", { n: 1 })).toBe("הפתרון הקצר ביותר הוא מהלך אחד.");
  });

  it("keeps the English and Hebrew key sets identical", () => {
    expect(Object.keys(he).sort()).toEqual(Object.keys(en).sort());
  });
});
