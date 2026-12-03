import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { useSettings } from "../../hooks/useSettings";
import {
  getDirection,
  translate,
  type Language,
  type MessageKey,
  type MessageParams,
} from "../../i18n";
import { I18nContext, type I18nValue } from "./i18n-context";

/**
 * Provides translations and text direction. The chosen language is part of
 * the persisted settings, so it must be rendered inside the settings provider.
 *
 * @param props - Children to render inside the provider.
 * @returns The provider element.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const { settings, update } = useSettings();
  const { language } = settings;
  const dir = getDirection(language);

  // dir/lang live on the root element; the puzzle grid itself is never mirrored.
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    document.title = translate(language, "app.name");
  }, [language, dir]);

  const setLanguage = useCallback((next: Language) => update({ language: next }), [update]);

  const t = useCallback(
    (key: MessageKey, params?: MessageParams) => translate(language, key, params),
    [language],
  );

  const value = useMemo<I18nValue>(
    () => ({ language, dir, setLanguage, t }),
    [language, dir, setLanguage, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
