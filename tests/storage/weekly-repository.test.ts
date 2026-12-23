import { beforeEach, describe, expect, it } from "vitest";
import { EMPTY_WEEKLY } from "../../src/game/daily/weekly-challenge";
import { onLocalChange } from "../../src/storage/change-events";
import { weeklyRepository } from "../../src/storage/weekly-repository";

describe("weeklyRepository", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts empty", () => {
    expect(weeklyRepository.load()).toEqual(EMPTY_WEEKLY);
  });

  it("round-trips a state", () => {
    const state = { week: "2026-12-21", levelId: "challenge-90", moves: 41, perfect: false };
    weeklyRepository.save(state);
    expect(weeklyRepository.load()).toEqual(state);
  });

  it("falls back to empty on corrupt or invalid data instead of throwing", () => {
    window.localStorage.setItem("carshift.weekly", "{not json");
    expect(weeklyRepository.load()).toEqual(EMPTY_WEEKLY);
    window.localStorage.setItem(
      "carshift.weekly",
      JSON.stringify({ schemaVersion: 1, week: "monday", levelId: "x", moves: -3, perfect: false }),
    );
    expect(weeklyRepository.load()).toEqual(EMPTY_WEEKLY);
  });

  it("does not announce a change, so cloud sync never sees it", () => {
    const seen: string[] = [];
    const stop = onLocalChange((change) => seen.push(change.area));
    weeklyRepository.save({ week: "2026-12-21", levelId: "challenge-90", moves: null, perfect: false });
    stop();
    expect(seen).toEqual([]);
  });
});
