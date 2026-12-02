import { useContext } from "react";
import { SettingsContext, type SettingsValue } from "../app/providers/settings-context";

/**
 * Reads and updates user settings.
 *
 * @returns Current settings and an updater.
 * @throws Error when used outside the settings provider.
 */
export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
