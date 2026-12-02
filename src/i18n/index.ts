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

/** Values substituted into `{name}` placeholders in a message. */
export type MessageParams = Record<string, string | number>;

/**
 * Looks up a message and fills its `{name}` placeholders.
 *
 * @param language - Language to use; falls back to English if a key is missing.
 * @param key - Message key.
 * @param params - Values for `{placeholder}` tokens (unknown tokens are left as-is).
 * @returns The translated, interpolated string.
 */
export function translate(language: Language, key: MessageKey, params?: MessageParams): string {
  const template = dictionaries[language][key] ?? dictionaries[DEFAULT_LANGUAGE][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (token, name: string) =>
    name in params ? String(params[name]) : token,
  );
}
