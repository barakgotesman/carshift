import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  getDirection,
  translate,
  type Language,
  type MessageKey,
  type MessageParams,
} from "../../i18n";
import { settingsRepository } from "../../storage/settings-repository";
import { I18nContext, type I18nValue } from "./i18n-context";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(
    () => settingsRepository.load().language,
  );
  const dir = getDirection(language);

  // dir/lang live on the root element; the puzzle grid itself is never mirrored.
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    settingsRepository.save({ language: next });
  }, []);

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
