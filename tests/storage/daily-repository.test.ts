import { beforeEach, describe, expect, it } from "vitest";
import { EMPTY_DAILY } from "../../src/game/daily/daily-streak";
import { dailyRepository } from "../../src/storage/daily-repository";

describe("dailyRepository", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts empty", () => {
    expect(dailyRepository.load()).toEqual(EMPTY_DAILY);
  });

  it("round-trips a state", () => {
    const state = {
      streak: 3,
      best: 5,
      freezes: 1 as const,
      lastDone: "2026-12-19",
      pick: { date: "2026-12-20", levelId: "easy-07", reason: "steady" as const },
    };
    dailyRepository.save(state);
    expect(dailyRepository.load()).toEqual(state);
  });

  it("falls back to empty on corrupt or invalid data instead of throwing", () => {
    window.localStorage.setItem("carshift.daily", "{not json");
    expect(dailyRepository.load()).toEqual(EMPTY_DAILY);
    window.localStorage.setItem(
      "carshift.daily",
      JSON.stringify({ schemaVersion: 1, streak: -4, best: 0, freezes: 0, lastDone: "yesterday", pick: null }),
    );
    expect(dailyRepository.load()).toEqual(EMPTY_DAILY);
  });
});
