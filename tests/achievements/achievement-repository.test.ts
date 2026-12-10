import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { onLocalChange, withoutNotifications } from "../../src/storage/change-events";
import { achievementRepository } from "../../src/storage/achievement-repository";

const KEY = "carshift.achievements";
const SAMPLE = { unlocked: { "first-escape": "2026-12-01T10:00:00.000Z" }, counters: { noHintRuns: 3 } };

describe("achievement repository", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it("is empty when nothing is saved", () => {
    expect(achievementRepository.load()).toEqual({ unlocked: {}, counters: {} });
    expect(achievementRepository.isEmpty()).toBe(true);
  });

  it("round-trips what was saved, with a schema version", () => {
    achievementRepository.save(SAMPLE);
    expect(achievementRepository.load()).toEqual(SAMPLE);
    expect(achievementRepository.isEmpty()).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? "{}")).toMatchObject({ schemaVersion: 1 });
  });

  it("keeps ids it does not know, so a newer app's badges survive an older tab", () => {
    const future = { unlocked: { "from-the-future": "2026-12-01T10:00:00.000Z" }, counters: {} };
    achievementRepository.save(future);
    expect(achievementRepository.load()).toEqual(future);
  });

  it("falls back to empty for corrupt, out-of-range or unknown-version data", () => {
    const bad = [
      "{oops",
      JSON.stringify({ schemaVersion: 2, ...SAMPLE }),
      JSON.stringify({ schemaVersion: 1, unlocked: { a: "not a date" }, counters: {} }),
      JSON.stringify({ schemaVersion: 1, unlocked: {}, counters: { a: -1 } }),
      JSON.stringify({ schemaVersion: 1, unlocked: {}, counters: { a: 1.5 } }),
      JSON.stringify({ schemaVersion: 1, unlocked: [], counters: {} }),
    ];
    for (const raw of bad) {
      window.localStorage.setItem(KEY, raw);
      expect(achievementRepository.load()).toEqual({ unlocked: {}, counters: {} });
    }
  });

  it("announces a save as a local change, but not a replace (used when cloud data is applied)", async () => {
    const heard: string[] = [];
    const stop = onLocalChange((change) => heard.push(change.area));
    achievementRepository.save(SAMPLE);
    achievementRepository.replaceAll(SAMPLE);
    await withoutNotifications(() => achievementRepository.save(SAMPLE));
    stop();
    expect(heard).toEqual(["achievements"]);
  });
});
