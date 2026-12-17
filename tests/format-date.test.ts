// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatShortDate } from "../src/utils/format-date";

describe("formatShortDate", () => {
  it("writes day, month and two-digit year with leading zeros", () => {
    // Noon UTC stays on the same calendar day in every time zone the project is used in.
    expect(formatShortDate("2026-12-03T12:00:00.000Z")).toBe("03/12/26");
    expect(formatShortDate("2027-01-09T12:00:00.000Z")).toBe("09/01/27");
  });

  it("gives an empty string for a missing or broken date", () => {
    expect(formatShortDate(undefined)).toBe("");
    expect(formatShortDate("")).toBe("");
    expect(formatShortDate("not a date")).toBe("");
  });
});
