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
 * Plurals: when `params.n === 1` and a sibling `<key>.one` entry exists, that
 * singular form is used instead ("1 move" rather than "1 moves"). Every other
 * count uses the base key, which is correct for English and Hebrew alike.
 *
 * @param language - Language to use; falls back to English if a key is missing.
 * @param key - Message key.
 * @param params - Values for `{placeholder}` tokens (unknown tokens are left as-is).
 * @returns The translated, interpolated string.
 */
export function translate(language: Language, key: MessageKey, params?: MessageParams): string {
  // Only counts of exactly one switch form, so `n` doubles as the plural selector.
  const oneKey = `${key}.one` as MessageKey;
  const pickedKey = params?.n === 1 && oneKey in dictionaries[DEFAULT_LANGUAGE] ? oneKey : key;
  const template = dictionaries[language][pickedKey] ?? dictionaries[DEFAULT_LANGUAGE][pickedKey];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (token, name: string) =>
    name in params ? String(params[name]) : token,
  );
}
