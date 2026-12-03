import type { Localized } from "@/lib/i18n/localized";
import { staleColumns } from "@/lib/translate/hash";
import { getTranslatableTable } from "@/lib/translate/tables";
import { htmlToEditableText } from "./forms";

/**
 * Per-language editing of translated text (server only: uses the pipeline's hash).
 *
 * English is the source: a change to it re-translates every language. Any other
 * language is corrected by hand for that language only, and the row's
 * `source_hash` is left alone, so the pipeline (which only acts when the hash of
 * the English text differs from the stored one) never re-translates a manual
 * correction, and no change can bounce between languages.
 */

/** Localized text columns the admin area edits per language (a subset of the pipeline's tables). */
const EDITABLE_TEXT_COLUMNS: Record<string, readonly string[]> = {
  kvk_plans: ["title", "intro"],
  kvk_rules: ["text"],
  kvk_coordinators: ["note"],
  kvk_formations: ["note"],
  kvk_retrospectives: ["title", "intro"],
  kvk_leader_briefs: ["intro"],
  kvk_leader_rules: ["text"],
  kvk_rally_leaders: ["target", "position", "note"],
  kvk_checklist_briefs: ["intro"],
  kvk_checklist_items: ["text", "note"],
  kvk_checklist_rules: ["text"],
  kvk_joiner_notices: ["intro"],
};

export const TEXT_LIMITS: Record<string, number> = { title: 120, intro: 20000, text: 400, note: 200, target: 120, position: 120 };

export function isEditableTextColumn(table: string, column: string): boolean {
  return Object.hasOwn(EDITABLE_TEXT_COLUMNS, table) && EDITABLE_TEXT_COLUMNS[table].includes(column);
}

/**
 * Columns of this row the pipeline still has to translate: their stored hash
 * differs from the hash of the current English text (the pipeline keeps one
 * hash per column, so a title edit leaves the intro alone).
 */
export function pendingColumns(table: string, row: Record<string, unknown>): string[] {
  const config = getTranslatableTable(table);
  if (!config) return [];
  const source: Record<string, string> = {};
  for (const column of config.columns) {
    const value = row[column.name];
    const en = value && typeof value === "object" ? (value as Localized).en : undefined;
    source[column.name] = typeof en === "string" ? en : "";
  }
  return staleColumns(source, row.source_hash);
}

/** The editor's note on texts still waiting for the machine (a different one while the owner has paused it). */
export function pendingNote(paused: boolean): string {
  return paused
    ? " Machine translation is paused (Settings): edited texts show in English in the other languages and unlock once it runs again."
    : " Some texts are still being machine-translated; they unlock automatically.";
}

/** True while any column of the row is still being translated. */
export function translationPending(table: string, row: Record<string, unknown>): boolean {
  return pendingColumns(table, row).length > 0;
}

/** The language being edited: a known enabled code, else English. */
export function parseEditLang(value: unknown, enabled: readonly string[]): string {
  return typeof value === "string" && enabled.includes(value) ? value : "en";
}

/** New value of a Localized column after a manual edit of one language (empty text removes that language → English fallback). */
export function withLanguage(current: Localized | null | undefined, lang: string, text: string): Localized {
  const next: Localized = { ...(current ?? {}) };
  if (text) next[lang] = text;
  else delete next[lang];
  return next;
}

/** Editable Markdown of a plan's intro in `lang`: the stored source, else the stored HTML flattened to text. */
export function introSourceFor(plan: { intro: Localized; introSources: Localized }, lang: string): string {
  const stored = plan.introSources[lang];
  if (typeof stored === "string" && stored.trim()) return stored;
  const html = plan.intro[lang];
  return typeof html === "string" ? htmlToEditableText(html) : "";
}
