import { withReviewed } from "@/content/seed/ui-reviewed";
import { UI_KEYS, UI_STRINGS } from "@/content/seed/ui-strings";
import { getUiTexts } from "@/lib/data";
import { type Dictionary, pickDictionary } from "./dictionary";
import { pick } from "./localized";

export type { Dictionary } from "./dictionary";

/**
 * Build the dictionary for a locale from the database strings, falling back
 * to the bundled text (with its reviewed translations) for anything missing. Server only.
 * With `prefixes`, only the strings under them: a page's slice (`pickDictionary`),
 * checked by tests/architecture/page-strings.test.ts.
 */
export async function getDictionary(locale: string, prefixes?: readonly string[]): Promise<Dictionary> {
  const texts = await getUiTexts(locale);
  const dictionary = {} as Dictionary;
  for (const key of UI_KEYS) {
    dictionary[key] = texts[key] || pick(withReviewed(key, UI_STRINGS[key]), locale);
  }
  return prefixes ? pickDictionary(dictionary, prefixes) : dictionary;
}
