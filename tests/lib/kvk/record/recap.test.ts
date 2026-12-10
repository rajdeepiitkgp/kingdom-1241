// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { parseRecapForm } from "@/lib/admin/recap-forms";
import { sanitizeRichText, markdownToHtml } from "@/lib/html";
import { demoRecap, kvkNumber, mapRecap, recapCards, recapChips, recapSource, sourceName } from "@/lib/kvk/record/recap";
import { readAfterBattle } from "@/lib/kvk/record/state";

describe("recapCards", () => {
  it("begins a card at every heading, and one for what stands before the first", () => {
    const html = sanitizeRichText(markdownToHtml("An opening line.\n\n## In numbers\n\n- 1,204 kingdoms\n- 58% captured\n\n# Upsets\n\nThree of them.\n\n### A detail\n\nStays in its card."));
    const cards = recapCards(html);
    expect(cards).toHaveLength(3);
    expect(cards[0]).toBe("<p>An opening line.</p>");
    expect(cards[1]).toMatch(/^<h2>In numbers<\/h2>\s*<ul>/u);
    // A first-level heading is a card too (the sanitiser makes it an h2); a smaller one stays inside.
    expect(cards[2]).toMatch(/^<h2>Upsets<\/h2>/u);
    expect(cards[2]).toContain("<h3>A detail</h3>");
    // Nothing of the text is lost in the cut.
    expect(cards.join("").replace(/\s+/gu, "")).toBe(html.replace(/\s+/gu, ""));
  });

  it("gives one card for a text without headings and none for an empty one", () => {
    expect(recapCards("<p>Short.</p>")).toEqual(["<p>Short.</p>"]);
    expect(recapCards("  ")).toEqual([]);
    expect(recapCards(demoRecap(8).body.en!)).toHaveLength(5);
  });
});

describe("recapChips", () => {
  it("draws a result cell that begins with a mark as a chip, and leaves every other cell alone", () => {
    const html = sanitizeRichText(markdownToHtml("| Kingdom | Prep | Castle |\n| --- | --- | --- |\n| K86 | ✅ Won | ❌ Verloren |\n| K1 | Won | ✅ |\n\nNot a cell: ✅ Won"));
    const drawn = recapChips(html);
    expect(drawn).toContain('<td><span class="recap-chip recap-won">Won</span></td>');
    expect(drawn).toContain('<td><span class="recap-chip recap-lost">Verloren</span></td>');
    expect(drawn).toContain("<td>Won</td>");
    expect(drawn).toContain("<td>✅</td>");
    expect(drawn).toContain("<p>Not a cell: ✅ Won</p>");
    expect(recapChips(demoRecap(8).body.en!)).toContain("recap-lost");
  });

  it("keeps the spaces around the word out of the chip", () => {
    expect(recapChips('<td class="x">  ✅   Won big  </td>')).toBe('<td class="x"><span class="recap-chip recap-won">Won big</span></td>');
    expect(recapChips("<td> ❌ \n </td>")).toBe("<td>❌</td>");
  });

  it("takes linear time on a cell a moderator filled with spaces before a tag", () => {
    // The old pattern took cubic time here: 2,000 spaces, three seconds; a recap's 20,000, about an hour per cell.
    const html = sanitizeRichText(markdownToHtml(`| a |\n|---|\n| ✅${" ".repeat(19_000)}**x** |`));
    const started = performance.now();
    recapChips(html.repeat(3));
    expect(performance.now() - started).toBeLessThan(200);
  });
});

describe("the source link", () => {
  it("takes a plain https address, and nothing else", () => {
    expect(recapSource(" https://mightpulse.com/blog/kvk-season-24 ")).toBe("https://mightpulse.com/blog/kvk-season-24");
    expect(recapSource("")).toBeNull();
    for (const bad of ["http://example.com", "javascript:alert(1)", "example.com", "https://user:pw@example.com", "https://localhost", "https://a.b/ c", `https://a.b/${"x".repeat(300)}`]) expect(recapSource(bad), bad).toBeUndefined();
  });

  it("names the site it leads to", () => {
    expect(sourceName("https://www.mightpulse.com/blog/x")).toBe("mightpulse.com");
    expect(sourceName(null)).toBeNull();
    expect(sourceName("nope")).toBeNull();
  });
});

describe("mapRecap", () => {
  const row = { kvk_number: 21, title: { en: "Season 24", de: "Saison 24", x: 5 }, body: { en: "<p>Text</p>" }, source_url: "https://example.com/a", published: true };

  it("reads a row, dropping what isn't text", () => {
    expect(mapRecap(row)).toEqual({ number: 21, title: { en: "Season 24", de: "Saison 24" }, body: { en: "<p>Text</p>" }, sourceUrl: "https://example.com/a" });
    expect(mapRecap({ ...row, source_url: "ftp://x" })?.sourceUrl).toBeNull();
  });

  it("answers null without a number or an English text", () => {
    for (const bad of [null, undefined, {}, { ...row, kvk_number: 0 }, { ...row, kvk_number: "x" }, { ...row, body: { de: "<p>Nur Deutsch</p>" } }, { ...row, body: null }]) expect(mapRecap(bad)).toBeNull();
    expect(kvkNumber("21")).toBe(21);
    for (const bad of ["0", "21.5", "-3", "12345", "", null]) expect(kvkNumber(bad)).toBeNull();
  });
});

describe("parseRecapForm", () => {
  const form = (over: Record<string, string> = {}) => {
    const fd = new FormData();
    for (const [name, value] of Object.entries({ number: "21", title: "KvK season 24", bodySource: "## Numbers\r\n\r\n- one", sourceUrl: "", published: "on", ...over })) fd.set(name, value);
    return fd;
  };

  it("reads a recap", () => {
    expect(parseRecapForm(form())).toEqual({ ok: true, value: { number: 21, title: "KvK season 24", bodySource: "## Numbers\n\n- one", sourceUrl: "", published: true } });
    expect(parseRecapForm(form({ sourceUrl: "https://mightpulse.com/blog/kvk-season-24", published: "" }))).toMatchObject({ value: { sourceUrl: "https://mightpulse.com/blog/kvk-season-24", published: false } });
  });

  it("names what is missing or wrong", () => {
    const result = parseRecapForm(form({ number: "x", title: "", bodySource: "", sourceUrl: "example.com" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["bodySource", "number", "sourceUrl", "title"]);
    const image = parseRecapForm(form({ bodySource: "![chart](https://example.com/a.png)" }));
    expect(image.ok === false && image.errors.bodySource).toMatch(/Images/u);
  });
});

describe("readAfterBattle", () => {
  it("is true for a snapshot read once the battle Saturday had begun", () => {
    const match = { date: "2026-12-05" };
    expect(readAfterBattle({ at: "2026-12-04T23:59:00.000Z" }, match)).toBe(false);
    expect(readAfterBattle({ at: "2026-12-05T00:00:00.000Z" }, match)).toBe(true);
    expect(readAfterBattle({ at: "2026-12-08T12:00:00.000Z" }, match)).toBe(true);
  });
});
