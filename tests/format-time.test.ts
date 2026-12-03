// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatTime } from "../src/utils/format-time";

describe("formatTime", () => {
  it("formats minutes and padded seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(5_000)).toBe("0:05");
    expect(formatTime(65_900)).toBe("1:05");
    expect(formatTime(4_502_000)).toBe("75:02");
  });

  it("adds tenths when asked and clamps negatives", () => {
    expect(formatTime(65_340, true)).toBe("1:05.3");
    expect(formatTime(999, true)).toBe("0:00.9");
    expect(formatTime(-50)).toBe("0:00");
  });
});
