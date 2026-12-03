// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateLevel, type ValidationIssue } from "../../src/game/engine";
import { describeProblem } from "../../src/features/map-creator/problem-text";
import { translate, type Language } from "../../src/i18n";
import { makeLevel, vehicle } from "../engine/fixtures";

/** Builds the app's `t` for one language. */
const lookup = (language: Language) => (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
  translate(language, key, params);
const nameOf = (id: string) => id;

/** The problems the engine reports for a level, or an empty list when it is valid. */
function problemsOf(level: ReturnType<typeof makeLevel>): ValidationIssue[] {
  const result = validateLevel(level);
  return result.valid ? [] : result.errors;
}

describe("editor problem sentences", () => {
  const escape = vehicle("escape", "escape", 2, 0, "h");

  // One broken level per problem the editor can show.
  const cases: [string, ReturnType<typeof makeLevel>][] = [
    ["overlap", makeLevel([escape, vehicle("a", "car", 2, 1, "h")])],
    ["out-of-bounds", makeLevel([escape, vehicle("a", "car", 5, 3, "v")])],
    ["escape-misaligned (lane)", makeLevel([vehicle("escape", "escape", 3, 0, "h")])],
    ["escape-misaligned (orientation)", makeLevel([vehicle("escape", "escape", 0, 2, "v")])],
    ["exit-out-of-range", makeLevel([escape], { board: { rows: 6, cols: 6, exit: { side: "right", index: 9 } } })],
    ["board-size", makeLevel([escape], { board: { rows: 1, cols: 1, exit: { side: "right", index: 0 } } })],
  ];

  it.each(cases)("%s is explained in English and Hebrew without leftover placeholders", (_name, level) => {
    const problems = problemsOf(level);
    expect(problems.length).toBeGreaterThan(0);
    for (const language of ["en", "he"] as const) {
      for (const problem of problems) {
        const text = describeProblem(problem, lookup(language), nameOf);
        expect(text.length).toBeGreaterThan(0);
        // Every {placeholder} was filled.
        expect(text).not.toMatch(/\{\w+\}/);
        if (language === "he") {
          // The Hebrew sentence is written in Hebrew, not the engine's English message.
          expect(text).toMatch(/[֐-׿]/);
          expect(text).not.toBe(problem.message);
        }
      }
    }
  });

  it("names the vehicles in an overlap", () => {
    const [problem] = problemsOf(makeLevel([escape, vehicle("a", "car", 2, 1, "h")]));
    const names: Record<string, string> = { escape: "Escape car", a: "Car 1" };
    expect(describeProblem(problem!, lookup("en"), (id) => names[id] ?? id)).toBe("Escape car overlaps Car 1.");
  });

  it("falls back to the English message for a problem it has no sentence for", () => {
    const issue: ValidationIssue = { code: "schema", message: "title: Too small" };
    expect(describeProblem(issue, lookup("he"), nameOf)).toBe("title: Too small");
  });
});
