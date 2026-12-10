// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Localized } from "@/lib/i18n/localized";

/**
 * The season recap of a KvK (pure, unit-tested; table `kvk_recaps`): a text
 * the council writes on the admin page, one per KvK of the kingdom, translated
 * by the pipeline like an announcement. The KvK status pages show it on a tab
 * of its own, one card per heading.
 */

export interface KvkRecap {
  /** The kingdom's KvK number, as the status page counts them. */
  number: number;
  title: Localized;
  /** Sanitised HTML per language. */
  body: Localized;
  /** Where the summary comes from, or null. */
  sourceUrl: string | null;
}

export const RECAP_SOURCE_MAX = 300;
export const KVK_NUMBER_MAX = 9999;

/** A KvK number as the form or the address gives it, or null. */
export function kvkNumber(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" && /^\d{1,4}$/u.test(value.trim()) ? Number(value.trim()) : NaN;
  return Number.isInteger(number) && number >= 1 && number <= KVK_NUMBER_MAX ? number : null;
}

/**
 * The source link as stored: null for none, undefined for something that
 * isn't a plain https address (no login part, within the length).
 */
export function recapSource(value: string): string | null | undefined {
  const text = value.trim();
  if (!text) return null;
  if (text.length > RECAP_SOURCE_MAX || /\s/u.test(text)) return undefined;
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !url.username && !url.password && url.hostname.includes(".") ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** The site a source link leads to, as shown ("mightpulse.com"); null for anything that isn't a link. */
export function sourceName(url: string | null): string | null {
  const checked = url ? recapSource(url) : null;
  return checked ? new URL(checked).hostname.replace(/^www\./u, "") : null;
}

/**
 * The recap's HTML cut into its cards: a new card begins at every heading
 * (the sanitiser turns a first-level heading into `<h2>`), and what stands
 * before the first heading is a card of its own. Each piece is whole HTML,
 * since a heading never sits inside another element in sanitised Markdown.
 */
export function recapCards(html: string): string[] {
  return html
    .split(/(?=<h2[\s>])/u)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Result cells as chips: a table cell that begins with ✅ or ❌ ("✅ Won",
 * "❌ Lost") becomes a green or red chip with the word alone. The marks are
 * what the writer types, since the word itself is translated and a class
 * would not pass the sanitiser; this runs on sanitised HTML, at render.
 */
export function recapChips(html: string): string {
  // One open run after the mark, trimmed in the callback: `\s*([^<]*?)\s*` took cubic time on a cell of spaces before a tag.
  return html.replace(/<td([^>]*)>\s*(✅|❌)([^<]*)<\/td>/gu, (_cell, attributes: string, mark: string, text: string) => {
    const word = text.trim();
    return word ? `<td${attributes}><span class="recap-chip ${mark === "✅" ? "recap-won" : "recap-lost"}">${word}</span></td>` : `<td${attributes}>${mark}</td>`;
  });
}

/** The recaps the picker offers: the newest few, as on the status page of other kingdoms' sites. Older ones stay stored and keep their KvK's page. */
export const RECAPS_SHOWN = 4;

const localized = (value: unknown): Localized =>
  value && typeof value === "object" && !Array.isArray(value) ? (Object.fromEntries(Object.entries(value).filter(([, text]) => typeof text === "string")) as Localized) : {};

/** A row of `kvk_recaps` as the pages use it; null for a row without a number or an English text. */
export function mapRecap(row: Record<string, unknown> | null | undefined): KvkRecap | null {
  const number = kvkNumber(row?.kvk_number);
  const body = localized(row?.body);
  if (!row || !number || !body.en?.trim()) return null;
  return { number, title: localized(row.title), body, sourceUrl: recapSource(typeof row.source_url === "string" ? row.source_url : "") ?? null };
}

/** A made-up recap for the browser suite and a local review (KVK_RECORD_STORE=memory): clearly not a real season. */
export function demoRecap(number: number): KvkRecap {
  return {
    number,
    title: { en: `Season recap (demo, KvK #${number})` },
    body: {
      en: [
        "<p>A made-up summary, shown only by the test server.</p>",
        "<h2>The season in numbers</h2><ul><li>1,204 kingdoms were paired.</li><li>58% of the attackers took the castle.</li></ul>",
        "<h2>Biggest upsets</h2><p>Three kingdoms won against an opponent with twice their power.</p>",
        "<h2>Closest wars</h2><table><thead><tr><th>Kingdom</th><th>Score</th><th>Opponent</th><th>Their score</th><th>Gap</th></tr></thead><tbody><tr><td>K9903</td><td>1.57B</td><td>K9904</td><td>1.57B</td><td>93K</td></tr></tbody></table>",
        "<h2>Top prep scores</h2><table><thead><tr><th>Kingdom</th><th>Score</th><th>Castle</th></tr></thead><tbody><tr><td>K9901</td><td>24.04B</td><td>✅ Won</td></tr><tr><td>K9902</td><td>20.43B</td><td>❌ Lost</td></tr></tbody></table>",
      ].join(""),
    },
    sourceUrl: "https://example.com/season-recap",
  };
}
