import { beforeEach, describe, expect, it } from "vitest";
import { runMigrations } from "../../src/storage/migrations";
import { DEFAULT_SETTINGS, settingsRepository } from "../../src/storage/settings-repository";

describe("runMigrations", () => {
  const steps = { 1: (d: Record<string, unknown>) => ({ ...d, added: true }) };

  it("runs missing steps in order and stamps the version", () => {
    expect(runMigrations({ schemaVersion: 1, a: 1 }, 2, steps)).toEqual({
      schemaVersion: 2,
      a: 1,
      added: true,
    });
  });

  it("leaves current, newer, unversioned and non-object data alone", () => {
    const current = { schemaVersion: 2 };
    expect(runMigrations(current, 2, steps)).toBe(current);
    const newer = { schemaVersion: 9 };
    expect(runMigrations(newer, 2, steps)).toBe(newer);
    expect(runMigrations({ a: 1 }, 2, steps)).toEqual({ a: 1 });
    expect(runMigrations("x", 2, steps)).toBe("x");
    expect(runMigrations(null, 2, steps)).toBeNull();
  });

  it("stops when a step is missing instead of guessing", () => {
    const old = { schemaVersion: 0 };
    expect(runMigrations(old, 2, steps)).toBe(old);
  });
});

describe("settingsRepository", () => {
  beforeEach(() => window.localStorage.clear());

  it("returns defaults when nothing is stored", () => {
    expect(settingsRepository.load()).toEqual(DEFAULT_SETTINGS);
  });

  it("round-trips every setting", () => {
    const next = {
      ...DEFAULT_SETTINGS,
      language: "he" as const,
      volume: 0.2,
      motion: "reduced" as const,
      highContrast: true,
      soundEnabled: false,
    };
    settingsRepository.save(next);
    expect(settingsRepository.load()).toEqual(next);
  });

  it("migrates version 1 data (language only) and keeps the language", () => {
    window.localStorage.setItem(
      "carshift.settings",
      JSON.stringify({ schemaVersion: 1, language: "he" }),
    );
    expect(settingsRepository.load()).toEqual({ ...DEFAULT_SETTINGS, language: "he" });
  });

  it("migrates version 2 data and turns the timer on", () => {
    window.localStorage.setItem(
      "carshift.settings",
      JSON.stringify({
        schemaVersion: 2,
        language: "he",
        soundEnabled: false,
        volume: 0.3,
        motion: "full",
        highContrast: true,
      }),
    );
    expect(settingsRepository.load()).toEqual({
      language: "he",
      soundEnabled: false,
      volume: 0.3,
      motion: "full",
      highContrast: true,
      showTimer: true,
      musicEnabled: true,
      musicVolume: 0.5,
    });
  });

  it("migrates version 3 data and turns the music on at the default volume", () => {
    window.localStorage.setItem(
      "carshift.settings",
      JSON.stringify({
        schemaVersion: 3,
        language: "en",
        soundEnabled: true,
        volume: 0.4,
        motion: "system",
        highContrast: false,
        showTimer: false,
      }),
    );
    expect(settingsRepository.load()).toEqual({
      language: "en",
      soundEnabled: true,
      volume: 0.4,
      motion: "system",
      highContrast: false,
      showTimer: false,
      musicEnabled: true,
      musicVolume: 0.5,
    });
  });

  it("falls back to defaults for corrupt, invalid or newer data", () => {
    const bad = ["{oops", JSON.stringify({ schemaVersion: 3, language: "fr" }), JSON.stringify({ schemaVersion: 99 })];
    for (const value of bad) {
      window.localStorage.setItem("carshift.settings", value);
      expect(settingsRepository.load()).toEqual(DEFAULT_SETTINGS);
    }
  });
});
