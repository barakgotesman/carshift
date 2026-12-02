import { createContext } from "react";
import type { Settings } from "../../storage/settings-repository";

/** Settings plus a partial updater that persists every change. */
export interface SettingsValue {
  settings: Settings;
  /** Merges changes into the settings and saves them. */
  update: (changes: Partial<Settings>) => void;
}

export const SettingsContext = createContext<SettingsValue | null>(null);
