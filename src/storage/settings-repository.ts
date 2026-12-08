import { z } from "zod";
import { notifyLocalChange } from "./change-events";
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from "../i18n";
import { runMigrations } from "./migrations";

/**
 * User settings live in localStorage (small, synchronous, non-critical).
 * All access goes through this module; components never touch storage.
 * Persisted data is migrated and validated on read and falls back to defaults.
 *
 * Versions:
 * - 1: `{ language }`
 * - 2: adds sound, volume, reduced-motion mode and high contrast.
 * - 3: adds `showTimer` (the timer always runs; this only hides it).
 * - 4: adds `musicEnabled` and `musicVolume` for the background music loop.
 */
const STORAGE_KEY = "carshift.settings";
const CURRENT_VERSION = 4;

/** Whether animations follow the OS preference or are forced on/off in-app. */
export type MotionPreference = "system" | "reduced" | "full";

/** Every user-adjustable setting. */
export interface Settings {
  language: Language;
  soundEnabled: boolean;
  /** Master volume from 0 to 1. */
  volume: number;
  motion: MotionPreference;
  highContrast: boolean;
  /** Show the play timer on the game screen. Hiding it never affects records. */
  showTimer: boolean;
  /** Play the looping background music (the master sound switch still mutes it). */
  musicEnabled: boolean;
  /** Music volume from 0 to 1, on top of the master volume. */
  musicVolume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  language: DEFAULT_LANGUAGE,
  soundEnabled: true,
  volume: 0.5,
  motion: "system",
  highContrast: false,
  showTimer: true,
  musicEnabled: true,
  musicVolume: 0.5,
};

const settingsSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  language: z.enum(LANGUAGES),
  soundEnabled: z.boolean(),
  volume: z.number().min(0).max(1),
  motion: z.enum(["system", "reduced", "full"]),
  highContrast: z.boolean(),
  showTimer: z.boolean(),
  musicEnabled: z.boolean(),
  musicVolume: z.number().min(0).max(1),
});

/**
 * Checks an untrusted value (for example settings read back from the cloud) and returns
 * it as {@link Settings}. Extra fields such as `schemaVersion` are dropped.
 *
 * @param raw - Any value.
 * @returns Valid settings, or `undefined` when the value is malformed.
 */
export function validateSettings(raw: unknown): Settings | undefined {
  const parsed = settingsSchema.omit({ schemaVersion: true }).safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

export interface SettingsRepository {
  load(): Settings;
  save(settings: Settings): void;
}

export const settingsRepository: SettingsRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      const migrated = runMigrations(JSON.parse(raw), CURRENT_VERSION, {
        // v1 only stored the language: keep it and default everything else.
        1: (data) => ({ ...DEFAULT_SETTINGS, ...data }),
        // v2 had no timer setting: show it, as new players get.
        2: (data) => ({ ...data, showTimer: true }),
        // v3 had no music: players who upgrade get it on at the default volume.
        3: (data) => ({ ...data, musicEnabled: true, musicVolume: 0.5 }),
      });
      const parsed = settingsSchema.safeParse(migrated);
      if (!parsed.success) return DEFAULT_SETTINGS;
      const { schemaVersion: _version, ...settings } = parsed.data;
      void _version;
      return settings;
    } catch {
      // Storage blocked/unavailable or corrupt JSON: use defaults.
      return DEFAULT_SETTINGS;
    }
  },
  save(settings) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ schemaVersion: CURRENT_VERSION, ...settings }),
      );
      notifyLocalChange({ area: "settings" });
    } catch {
      // Quota/blocked storage must never break the app.
    }
  },
};
