// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Localized } from "@/lib/i18n/localized";

/**
 * The council's note in the visitor's language (pure). The English Markdown is
 * the survey's setting (app_config); its translations live in the table
 * kvk_joiner_notices (migration 0033), written when the note is saved.
 */

/** The stored note of a plan: HTML and Markdown per language. */
export interface StoredNotice {
  id: string;
  intro: Localized;
  introSource: Localized;
}

const same = (a: string, b: string): boolean => a.replace(/\r\n?/g, "\n").trim() === b.replace(/\r\n?/g, "\n").trim();

/** True while the stored row belongs to the note as it stands: its English is that text. */
export function noticeInStep(stored: StoredNotice | null, markdown: string): stored is StoredNotice {
  return stored !== null && typeof stored.introSource.en === "string" && same(stored.introSource.en, markdown);
}

/**
 * The stored HTML to show for `locale`, or null when the note has to be
 * rendered from its Markdown: no row (before the migration, the memory store,
 * a failed write), a row of an older text, or English itself.
 */
export function translatedNotice(stored: StoredNotice | null, markdown: string, locale: string): string | null {
  if (locale === "en" || !noticeInStep(stored, markdown)) return null;
  const html = stored.intro[locale];
  return typeof html === "string" && html.trim() ? html : null;
}
