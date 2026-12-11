// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  achievementHolders,
  biggestWalls,
  formatDay,
  formatDayTime,
  levelStats,
  playerCounts,
  rowsToCsv,
  toPlayerRow,
} from "../src/features/admin/admin-stats";
import type { AdminPlayer } from "../src/services/cloud/admin-client";

const LEVELS = [{ id: "a" }, { id: "b" }, { id: "c" }];
const OPTIMALS = { a: 4, b: 5, c: 6 };
const NOW = Date.parse("2026-12-10T12:00:00.000Z");

/** Builds a player with sensible defaults. */
function player(over: Partial<AdminPlayer>): AdminPlayer {
  return { uid: "u", progress: {}, achievements: {}, counters: {}, ...over };
}

describe("formatDay and formatDayTime", () => {
  it("show a dash for a missing or unreadable date", () => {
    expect(formatDay(undefined)).toBe("-");
    expect(formatDay("")).toBe("-");
    expect(formatDayTime("not a date")).toBe("-");
  });

  it("show DD/MM/YY, and the 24-hour time with seconds only in formatDayTime", () => {
    // Noon UTC stays on 8 Dec in every time zone from UTC-11 to UTC+11, so the day is stable.
    const iso = "2026-12-08T12:00:00Z";
    expect(formatDay(iso)).toBe("08/12/26");
    expect(formatDayTime(iso)).toMatch(/^08\/12\/26 \d{2}:\d{2}:\d{2}$/);
  });

  it("writes local time with zero padding, midnight as 00 and not 24", () => {
    // A local-time date, so the expectation holds in any time zone the tests run in.
    expect(formatDayTime(new Date(2026, 0, 5, 0, 7, 9).toISOString())).toBe("05/01/26 00:07:09");
    expect(formatDayTime(new Date(2026, 11, 31, 23, 59, 59).toISOString())).toBe("31/12/26 23:59:59");
  });
});

describe("toPlayerRow", () => {
  it("counts cleared levels, finds the next one and sums stars", () => {
    const row = toPlayerRow(player({ progress: { a: [4, 1], b: [9, 2] } }), LEVELS, OPTIMALS);
    expect(row.cleared).toBe(2);
    expect(row.upTo).toBe("c");
    expect(row.stars).toBe(3 + 1);
  });

  it("reports no next level when everything is cleared and ignores custom ids", () => {
    const row = toPlayerRow(player({ progress: { a: [4, 1], b: [5, 1], c: [6, 1], custom: [3, 1] } }), LEVELS, OPTIMALS);
    expect(row.cleared).toBe(3);
    expect(row.upTo).toBeUndefined();
  });

  it("uses the later of the last level played and the last sign-in as last activity", () => {
    const active = (extra: Parameters<typeof player>[0]) => toPlayerRow(player(extra), LEVELS, OPTIMALS).lastActive;
    // A level opened after the last sign-in (a long session) wins...
    expect(active({ lastPlayed: { levelId: "a", at: "2026-12-01T00:00:00Z" }, lastSignInAt: "2026-11-01T00:00:00Z" })).toBe("2026-12-01T00:00:00Z");
    // ...but a newer sign-in beats an older level, so a returning player does not look idle.
    expect(active({ lastPlayed: { levelId: "a", at: "2026-12-11T07:48:10Z" }, lastSignInAt: "2026-12-11T08:56:50Z" })).toBe("2026-12-11T08:56:50Z");
    expect(active({ lastSignInAt: "2026-11-01T00:00:00Z" })).toBe("2026-11-01T00:00:00Z");
    expect(active({})).toBe("");
  });
});

describe("levelStats and biggestWalls", () => {
  const rows = [
    toPlayerRow(player({ uid: "1", progress: { a: [4, 1] } }), LEVELS, OPTIMALS),
    toPlayerRow(player({ uid: "2", progress: { a: [8, 1] } }), LEVELS, OPTIMALS),
    toPlayerRow(player({ uid: "3" }), LEVELS, OPTIMALS),
  ];
  const stats = levelStats(rows, LEVELS, OPTIMALS);

  it("counts clears, three-star clears and waiting players", () => {
    expect(stats[0]).toEqual({ levelId: "a", clears: 2, threeStars: 1, waiting: 1 });
    expect(stats[1]).toEqual({ levelId: "b", clears: 0, threeStars: 0, waiting: 2 });
  });

  it("ranks the levels with the most waiting players first", () => {
    expect(biggestWalls(stats, 5).map((s) => s.levelId)).toEqual(["b", "a"]);
    expect(biggestWalls(stats, 1)).toHaveLength(1);
  });
});

describe("achievementHolders and playerCounts", () => {
  it("counts holders per achievement", () => {
    const holders = achievementHolders([player({ achievements: { x: "t", y: "t" } }), player({ achievements: { x: "t" } })]);
    expect(holders).toEqual({ x: 2, y: 1 });
  });

  it("counts new and active players in the windows", () => {
    const counts = playerCounts(
      [
        player({ createdAt: "2026-12-09T00:00:00Z", lastSignInAt: "2026-12-09T00:00:00Z" }),
        player({ createdAt: "2026-11-20T00:00:00Z", lastPlayed: { levelId: "a", at: "2026-12-05T00:00:00Z" } }),
        player({ createdAt: "2026-01-01T00:00:00Z", lastSignInAt: "2026-02-01T00:00:00Z" }),
      ],
      NOW,
    );
    expect(counts).toEqual({ total: 3, newLast7: 1, newLast30: 2, activeLast7: 2, activeLast30: 2 });
  });
});

describe("rowsToCsv", () => {
  it("quotes commas and neutralises spreadsheet formulas", () => {
    const rows = [toPlayerRow(player({ uid: "=cmd|x" }), LEVELS, OPTIMALS), toPlayerRow(player({ uid: 'a,"b"' }), LEVELS, OPTIMALS)];
    const lines = rowsToCsv(rows).split("\n");
    expect(lines[0]).toContain("uid,levels_cleared");
    expect(lines[1]?.startsWith("'=cmd|x,")).toBe(true);
    expect(lines[2]?.startsWith('"a,""b""",')).toBe(true);
  });
});
