import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { onRemoteApplied } from "../../storage/change-events";
import { settingsRepository, type Settings } from "../../storage/settings-repository";
import { SettingsContext, type SettingsValue } from "./settings-context";

/**
 * Owns user settings: loads them once, persists every change through the
 * repository, and mirrors display preferences onto the root element so CSS
 * (high contrast, forced reduced motion) can react to them.
 *
 * @param props - Children to render inside the provider.
 * @returns The provider element.
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => settingsRepository.load());

  // A cloud sync may replace the saved settings: read them again so the screen follows.
  useEffect(() => onRemoteApplied(() => setSettings(settingsRepository.load())), []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.contrast = settings.highContrast ? "high" : "normal";
    root.dataset.motion = settings.motion;
  }, [settings.highContrast, settings.motion]);

  const update = useCallback((changes: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...changes };
      settingsRepository.save(next);
      return next;
    });
  }, []);

  const value = useMemo<SettingsValue>(() => ({ settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
