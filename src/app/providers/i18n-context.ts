import { createContext } from "react";
import type { Direction, Language, MessageKey, MessageParams } from "../../i18n";

export interface I18nValue {
  language: Language;
  dir: Direction;
  setLanguage: (language: Language) => void;
  t: (key: MessageKey, params?: MessageParams) => string;
}

export const I18nContext = createContext<I18nValue | null>(null);
