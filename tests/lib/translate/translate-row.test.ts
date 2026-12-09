// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { columnHashes, encodeColumnHashes, sourceHash } from "@/lib/translate/hash";

// Mock Gemini: pretend-translate by prefixing the locale.
const fakeTranslate = async (fields: Record<string, string>, locale: string) =>
  Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, `[${locale}] ${v}`]));
const translateFields = vi.fn<(fields: Record<string, string>, locale: string, options?: { htmlFields?: string[]; usage?: unknown }) => Promise<Record<string, string>>>(fakeTranslate);
vi.mock("@/lib/translate/provider", () => ({
  translateFields: (fields: Record<string, string>, locale: string, options?: { htmlFields?: string[]; usage?: unknown }) => translateFields(fields, locale, options),
  withRetry: <T>(fn: () => Promise<T>) => fn(),
}));

import { translateRows } from "@/lib/translate/translate-row";

/** Minimal in-memory stand-in for the Supabase client used by translateRows. */
function fakeSupabase(rows: Record<string, Record<string, unknown>>, afterRead?: (id: string) => void) {
  const updates: Array<{ id: string; patch: Record<string, unknown> }> = [];
  const client = {
    from: () => ({
      // The write names the row and, when the row has one, the `updated_at` it was read with: another value matches nothing.
      update: (patch: Record<string, unknown>) => ({
        eq: (_key: string, id: string) => {
          let stamp: unknown;
          const write = {
            eq: (_column: string, value: unknown) => ((stamp = value), write),
            select: async () => {
              if (stamp !== undefined && rows[id].updated_at !== stamp) return { data: [], error: null };
              updates.push({ id, patch });
              Object.assign(rows[id], patch);
              return { data: [{ id }], error: null };
            },
          };
          return write;
        },
      }),
      select: () => ({
        eq: (_key: string, id: string) => ({
          maybeSingle: async () => {
            const data = rows[id] ? { ...rows[id] } : null;
            afterRead?.(id);
            return { data, error: null };
          },
        }),
      }),
    }),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { client: client as any, updates };
}

describe("translateRows", () => {
  beforeEach(() => {
    translateFields.mockReset();
    translateFields.mockImplementation(fakeTranslate);
  });

  it("keeps images out of the model's hands and puts them back in every language", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefghijklmnopqrst.supabase.co");
    const src = "https://abcdefghijklmnopqrst.supabase.co/storage/v1/object/public/images/content/0b0e7a52-5d0c-4c43-9f3e-2f6a1f4f6d11-800x600.webp";
    const rows = {
      a: { id: "a", title: { en: "Trap moved" }, body: { en: `<p>Here:</p><p><img src="${src}" alt="Trap"></p>` }, source_hash: null },
    };
    const { client } = fakeSupabase(rows);
    await translateRows(client, "announcements", [rows.a], ["de"]);
    const sent = JSON.stringify(translateFields.mock.calls[0][0]);
    expect(sent).not.toContain("supabase.co");
    expect(sent).toContain("{{img:0}}");
    expect((rows.a.body as Record<string, string>).de).toContain(`<img src="${src}" alt="Trap" width="800" height="600" loading="lazy" />`);
    vi.unstubAllEnvs();
  });

  it("asks again when the model moves an image, and keeps English when it does so twice", async () => {
    const rows = {
      a: { id: "a", title: { en: "Trap" }, body: { en: '<p>One</p><p><img src="/items/a.webp" alt="A"></p><p>Two</p>' }, source_hash: null },
      b: { id: "b", title: { en: "Hall" }, body: { en: '<p>Three</p><p><img src="/items/b.webp" alt="B"></p>' }, source_hash: null },
    };
    // The model moves every image into the paragraph before it, except on the second try for row a.
    let calls = 0;
    translateFields.mockImplementation(async (fields: Record<string, string>, locale: string) => {
      calls += 1;
      return Object.fromEntries(
        Object.entries(fields).map(([k, v]) => {
          const keep = calls > 1 && v.startsWith("<p>One");
          return [k, `[${locale}] ${keep ? v : v.replace(/<\/p><p>(\{\{img:\d+\}\})<\/p>/, " $1</p>")}`];
        }),
      );
    });
    const { client } = fakeSupabase(rows);
    const logs: string[] = [];
    await translateRows(client, "announcements", [rows.a, rows.b], ["de"], { log: (line) => logs.push(line) });
    expect(calls).toBe(2);
    expect(translateFields.mock.calls[1][0]).toEqual({ f1: '<p>One</p><p>{{img:0}}</p><p>Two</p>', f3: "<p>Three</p><p>{{img:0}}</p>" });
    expect((rows.a.body as Record<string, string>).de).toBe('[de] <p>One</p><p><img src="/items/a.webp" alt="A" loading="lazy" /></p><p>Two</p>');
    expect((rows.b.body as Record<string, string>).de).toBeUndefined(); // English is shown, no image out of place
    expect((rows.b.title as Record<string, string>).de).toBe("[de] Hall");
    expect(logs.filter((line) => line.includes("lost or moved an image"))).toEqual([
      "announcements: the de translation lost or moved an image (a.body, b.body); asking again",
      "announcements: the de translation lost or moved an image (b.body); English stays until the next run",
    ]);
  });

  it("translates missing languages, stores the hash, and is a no-op the second time", async () => {
    const rows = {
      a: { id: "a", name: { en: "Bear Hunt" }, summary: { en: "Rally the bear." }, source_hash: null },
    };
    const { client, updates } = fakeSupabase(rows);

    const METER = { requests: 0, inputTokens: 0, outputTokens: 0 };
    const first = await translateRows(client, "events", [rows.a], ["de", "pl"], { usage: METER });
    expect(first[0].skipped).toBe(false);
    expect(first[0].translated.sort()).toEqual(["de", "pl"]);
    expect(translateFields).toHaveBeenCalledTimes(2); // one request per language, both fields batched
    // The caller's meter travels with every request, so the provider can add its tokens to this run.
    for (const call of translateFields.mock.calls) expect(call[2]).toMatchObject({ usage: METER });
    expect(rows.a.name).toEqual({ en: "Bear Hunt", de: "[de] Bear Hunt", pl: "[pl] Bear Hunt" });
    expect(rows.a.source_hash).toBe(encodeColumnHashes(columnHashes({ name: "Bear Hunt", summary: "Rally the bear." })));

    // Simulates the webhook firing again because of our own UPDATE.
    const second = await translateRows(client, "events", [rows.a], ["de", "pl"]);
    expect(second[0].skipped).toBe(true);
    expect(second[0].reason).toBe("up to date");
    expect(updates).toHaveLength(1);
  });

  it("never writes back English that changed while it was translating", async () => {
    const rows = { a: { id: "a", name: { en: "Old" }, summary: { en: "" }, source_hash: null } };
    const { client, updates } = fakeSupabase(rows);
    // A concurrent edit lands while the model is working.
    translateFields.mockImplementation(async (fields, locale) => {
      rows.a.name = { en: "New" };
      return fakeTranslate(fields, locale);
    });

    const result = await translateRows(client, "events", [rows.a], ["de"]);
    expect(result[0].skipped).toBe(true);
    expect(result[0].reason).toMatch(/superseded/);
    expect(updates).toHaveLength(0);
    expect(rows.a.name).toEqual({ en: "New" });
  });

  it("writes nothing when the row changed between its last read and the write", async () => {
    const rows = { a: { id: "a", title: { en: "Hello" }, body: { en: "" }, source_hash: null, updated_at: "2026-12-01T10:00:00+00:00" } };
    // A moderator saves right after the pipeline's re-read: the row's stamp moves on.
    const { client, updates } = fakeSupabase(rows, (id) => {
      rows[id as "a"].updated_at = "2026-12-01T10:00:01+00:00";
    });
    const result = await translateRows(client, "announcements", [rows.a], ["de"]);
    expect(updates).toEqual([]);
    expect(result[0]).toMatchObject({ skipped: true, reason: "superseded by a newer edit" });
  });

  it("merges fresh translations into the current row instead of replacing it", async () => {
    const upToDate = encodeColumnHashes(columnHashes({ name: "Bear Hunt", summary: "" }));
    const rows = { a: { id: "a", name: { en: "Bear Hunt", ko: "hand-edited" }, summary: { en: "" }, source_hash: upToDate } };
    const { client } = fakeSupabase(rows);
    await translateRows(client, "events", [rows.a], ["de", "ko"]);
    expect(rows.a.name).toEqual({ en: "Bear Hunt", ko: "hand-edited", de: "[de] Bear Hunt" });
  });

  it("drops translations of an older English that the run could not redo", async () => {
    const old = encodeColumnHashes(columnHashes({ name: "Old name", summary: "" }));
    const rows = { a: { id: "a", name: { en: "Bear Hunt", de: "Alter Name", ko: "옛 이름" }, summary: { en: "" }, source_hash: old } };
    const { client } = fakeSupabase(rows);
    // Only German is asked for (`--locale de`): the Korean text belongs to the old English.
    await translateRows(client, "events", [rows.a], ["de", "ko"], { onlyLocales: ["de"] });
    expect(rows.a.name).toEqual({ en: "Bear Hunt", de: "[de] Bear Hunt" });
    expect(rows.a.source_hash).toBe(encodeColumnHashes(columnHashes({ name: "Bear Hunt", summary: "" })));
  });

  it("re-translates only the column whose English changed", async () => {
    const stored = encodeColumnHashes(columnHashes({ title: "Old title", intro: "<p>Intro</p>" }));
    const rows = {
      p: { id: "p", title: { en: "New title" }, intro: { en: "<p>Intro</p>", de: "<p>[de] Intro</p>" }, source_hash: stored },
    };
    const { client } = fakeSupabase(rows);

    const result = await translateRows(client, "kvk_plans", [rows.p], ["de"]);
    expect(result[0].translated).toEqual(["de"]);
    expect(translateFields).toHaveBeenCalledTimes(1);
    expect(Object.keys(translateFields.mock.calls[0][0])).toHaveLength(1); // the title only, not the intro
    expect(rows.p.title).toEqual({ en: "New title", de: "[de] New title" });
    expect(rows.p.intro).toEqual({ en: "<p>Intro</p>", de: "<p>[de] Intro</p>" });
    expect(rows.p.source_hash).toBe(encodeColumnHashes(columnHashes({ title: "New title", intro: "<p>Intro</p>" })));
  });

  it("keeps a row with a matching legacy whole-row hash untouched", async () => {
    const legacy = sourceHash({ title: "T", intro: "<p>I</p>" });
    const rows = { p: { id: "p", title: { en: "T", de: "T-de" }, intro: { en: "<p>I</p>", de: "<p>I-de</p>" }, source_hash: legacy } };
    const { client, updates } = fakeSupabase(rows);
    const result = await translateRows(client, "kvk_plans", [rows.p], ["de"]);
    expect(result[0].reason).toBe("up to date");
    expect(updates).toHaveLength(0);
  });

  it("re-translates everything when the English text changes", async () => {
    const hash = sourceHash({ name: "Old", summary: "" });
    const rows = { a: { id: "a", name: { en: "New", de: "[de] Old" }, summary: { en: "" }, source_hash: hash } };
    const { client } = fakeSupabase(rows);

    const result = await translateRows(client, "events", [rows.a], ["de"]);
    expect(result[0].translated).toEqual(["de"]);
    expect(rows.a.name).toEqual({ en: "New", de: "[de] New" });
  });

  it("only fills in a newly enabled language", async () => {
    const hash = sourceHash({ name: "Bear Hunt", summary: "" });
    const rows = { a: { id: "a", name: { en: "Bear Hunt", de: "Bärenjagd" }, summary: { en: "" }, source_hash: hash } };
    const { client } = fakeSupabase(rows);

    const result = await translateRows(client, "events", [rows.a], ["de", "ko"]);
    expect(result[0].translated).toEqual(["ko"]);
    expect(rows.a.name).toEqual({ en: "Bear Hunt", de: "Bärenjagd", ko: "[ko] Bear Hunt" });
    expect(translateFields).toHaveBeenCalledTimes(1);
  });

  it("batches many small rows into one request per language", async () => {
    const rows: Record<string, Record<string, unknown>> = {};
    for (let i = 0; i < 10; i++) rows[`k${i}`] = { key: `k${i}`, text: { en: `Label ${i}` }, source_hash: null };
    const { client } = fakeSupabase(rows);

    const results = await translateRows(client, "ui_strings", Object.values(rows), ["ar"]);
    expect(results.every((r) => !r.skipped)).toBe(true);
    expect(translateFields).toHaveBeenCalledTimes(1);
    expect(rows.k3.text).toEqual({ en: "Label 3", ar: "[ar] Label 3" });
  });

  it("sanitises translated HTML and skips rows without English text", async () => {
    translateFields.mockImplementationOnce(async (fields) =>
      Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, `${v}<script>alert(1)</script>`])),
    );
    const rows = {
      g: { id: "g", title: { en: "Guide" }, summary: { en: "" }, body: { en: "<p>Hi</p>" }, source_hash: null },
      empty: { id: "empty", title: {}, summary: {}, body: {}, source_hash: null },
    };
    const { client } = fakeSupabase(rows);

    const results = await translateRows(client, "guides", [rows.g, rows.empty], ["de"]);
    expect((rows.g.body as Record<string, string>).de).toBe("<p>Hi</p>");
    expect(results.find((r) => r.id === "empty")?.reason).toBe("no English source text");
  });

  it("retries only the language that failed, and stops writing while it keeps failing", async () => {
    translateFields.mockImplementation(async (fields, locale) => {
      if (locale === "de") throw new Error("the model refused");
      return fakeTranslate(fields, locale);
    });
    const rows = { a: { id: "a", name: { en: "Bear Hunt" }, summary: { en: "" }, source_hash: null } };
    const { client, updates } = fakeSupabase(rows);

    const first = await translateRows(client, "events", [rows.a], ["de", "pl"]);
    expect(first[0].translated).toEqual(["pl"]);
    expect(first[0].reason).toBe("partial");
    expect(rows.a.name).toEqual({ en: "Bear Hunt", pl: "[pl] Bear Hunt" });

    // The write fires the webhook again: only German is asked for, it fails, and nothing is written (no loop).
    translateFields.mockClear();
    const second = await translateRows(client, "events", [{ ...rows.a }], ["de", "pl"]);
    expect(translateFields).toHaveBeenCalledTimes(1);
    expect(translateFields.mock.calls[0][1]).toBe("de");
    expect(second[0].skipped).toBe(true);
    expect(updates).toHaveLength(1);
  });

  it("only translates the localized settings rows", async () => {
    const rows = {
      kingdom_name: { key: "kingdom_name", value: { en: "Kingdom 1241" }, source_hash: null },
      daily_reset_utc_hour: { key: "daily_reset_utc_hour", value: 0, source_hash: null },
    };
    const { client } = fakeSupabase(rows);
    const results = await translateRows(client, "site_settings", Object.values(rows), ["de"]);
    expect(results).toHaveLength(1);
    expect(rows.kingdom_name.value).toEqual({ en: "Kingdom 1241", de: "[de] Kingdom 1241" });
    expect(rows.daily_reset_utc_hour.value).toBe(0);
  });

  it("sends the rich-text settings as HTML and the plain ones as text", async () => {
    const rows = {
      transfer_info: { key: "transfer_info", value: { en: "<p><strong>20</strong> slots</p>" }, source_hash: null },
      tagline: { key: "tagline", value: { en: "Rules & tools." }, source_hash: null },
    };
    const { client } = fakeSupabase(rows);
    await translateRows(client, "site_settings", Object.values(rows), ["de"]);
    const [fields, , options] = translateFields.mock.calls[0];
    const htmlKeys = options?.htmlFields ?? [];
    expect(htmlKeys.map((key) => fields[key])).toEqual(["<p><strong>20</strong> slots</p>"]);
    // The answer goes through the sanitiser like every HTML field.
    expect(rows.transfer_info.value).toEqual({ en: "<p><strong>20</strong> slots</p>", de: "[de] <p><strong>20</strong> slots</p>" });
  });
});
