import { z } from "zod";
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from "../i18n";

/**
 * User settings live in localStorage (small, synchronous, non-critical).
 * All access goes through this module; components never touch storage.
 * Persisted data is validated on read and falls back to defaults.
 */
const STORAGE_KEY = "carshift.settings";

const settingsSchema = z.object({
  schemaVersion: z.literal(1),
  language: z.enum(LANGUAGES),
});

export interface Settings {
  language: Language;
}

export const DEFAULT_SETTINGS: Settings = { language: DEFAULT_LANGUAGE };

export interface SettingsRepository {
  load(): Settings;
  save(settings: Settings): void;
}

export const settingsRepository: SettingsRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      const parsed = settingsSchema.safeParse(JSON.parse(raw));
      return parsed.success ? { language: parsed.data.language } : DEFAULT_SETTINGS;
    } catch {
      // Storage blocked/unavailable or corrupt JSON: use defaults.
      return DEFAULT_SETTINGS;
    }
  },
  save(settings) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ schemaVersion: 1, language: settings.language }),
      );
    } catch {
      // Quota/blocked storage must never break the app.
    }
  },
};
