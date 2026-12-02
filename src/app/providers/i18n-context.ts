import { createContext } from "react";
import type { Direction, Language, MessageKey } from "../../i18n";

export interface I18nValue {
  language: Language;
  dir: Direction;
  setLanguage: (language: Language) => void;
  t: (key: MessageKey) => string;
}

export const I18nContext = createContext<I18nValue | null>(null);
