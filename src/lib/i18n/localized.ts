import { DEFAULT_LOCALE, isKnownLanguage } from "./languages";

/**
 * Every translatable field is stored as a map of language code → text.
 * English (`en`) is the source language and is always present.
 */
export type Localized = Record<string, string>;

/**
 * Pick the text for a locale, falling back to English, then to any value.
 * Returns an empty string when the field is empty or missing.
 */
export function pick(value: Localized | null | undefined, locale: string): string {
  if (!value) return "";
  const direct = value[locale];
  if (typeof direct === "string" && direct.trim() !== "") return direct;
  const fallback = value[DEFAULT_LOCALE];
  if (typeof fallback === "string" && fallback.trim() !== "") return fallback;
  for (const text of Object.values(value)) {
    if (typeof text === "string" && text.trim() !== "") return text;
  }
  return "";
}

/** Build a Localized value from an English string. */
export function en(text: string): Localized {
  return { [DEFAULT_LOCALE]: text };
}

/**
 * A `Localized` value: a plain object with an English text whose keys are all
 * language codes and whose values are all texts. English is asked for so a
 * small record that merely has a language-like key (`{ id: "…" }`) is never
 * taken for one; a value without English is left whole, which is always safe.
 */
function looksLocalized(value: object): value is Localized {
  if (!Object.hasOwn(value, DEFAULT_LOCALE)) return false;
  return Object.entries(value).every(([key, text]) => isKnownLanguage(key) && typeof text === "string");
}

/** The parts of a `Localized` value that `pick(value, locale)` can ever return: the language, English, else the first text. */
function narrow(value: Localized, locale: string): Localized {
  const kept: Localized = {};
  if (Object.hasOwn(value, locale)) kept[locale] = value[locale];
  if (Object.hasOwn(value, DEFAULT_LOCALE)) kept[DEFAULT_LOCALE] = value[DEFAULT_LOCALE];
  if (pick(kept, locale) === "") {
    const other = Object.entries(value).find(([, text]) => text.trim() !== "");
    if (other) kept[other[0]] = other[1];
  }
  return kept;
}

/**
 * The same data with every `Localized` value inside it cut down to one language
 * and English, so `pick(…, locale)` answers exactly what it did on the whole
 * value. Arrays and plain objects are walked; everything else is kept as it is.
 * Without a language the data is returned untouched.
 *
 * For the cached loaders: what they return is stored again with every partially
 * prerendered page, and a battle plan in ten languages is ten times the text.
 */
export function forLocale<T>(data: T, locale: string | undefined): T {
  if (!locale) return data;
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk);
    if (value === null || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) return value;
    if (looksLocalized(value)) return narrow(value, locale);
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, walk(inner)]));
  };
  return walk(data) as T;
}
