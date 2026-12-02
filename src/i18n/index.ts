import en from "./locales/en.json";
import he from "./locales/he.json";

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

export const LANGUAGES = ["en", "he"] as const;
export type Language = (typeof LANGUAGES)[number];
export type Direction = "ltr" | "rtl";

// `he` is checked against the English key set at compile time.
const dictionaries: Record<Language, Messages> = { en, he };

export const DEFAULT_LANGUAGE: Language = "en";

export function getDirection(language: Language): Direction {
  return language === "he" ? "rtl" : "ltr";
}

export function translate(language: Language, key: MessageKey): string {
  return dictionaries[language][key] ?? dictionaries[DEFAULT_LANGUAGE][key];
}
