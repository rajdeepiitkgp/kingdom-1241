import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The code guide's translations (guide/src/content/docs/<language>/, the same
 * folders and file names as the English chapters in docs/en/; every language
 * has its own folder and address, /en/ and /tr/). A translated chapter says
 * which English text it was made from: a line `{/* en: <stamp> *\/}` holding
 * the first twelve characters of the English file's sha256. Changing an
 * English chapter that has a translation fails here until the translation is
 * brought in line and its stamp renewed, so a translation never falls behind
 * unnoticed (guide/README.md § Languages). A chapter without a translation
 * needs nothing: it is shown in English.
 */

const DOCS = resolve(__dirname, "../../guide/src/content/docs");
const ENGLISH = join(DOCS, "en");
/** The guide's languages besides English (astro.config.mjs `locales`). */
const LANGUAGES = ["tr"];
const STAMP = /\{\/\* en: ([0-9a-f]{12}) \*\/\}/;

function chapters(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return chapters(path);
    return /\.mdx?$/.test(entry.name) ? [path] : [];
  });
}

function stampOf(english: string): string {
  return createHash("sha256").update(english).digest("hex").slice(0, 12);
}

const count = (text: string, pattern: RegExp): number => [...text.matchAll(pattern)].length;
const codeLinks = (text: string): string[] => [...text.matchAll(/<CodeLink\s+path="([^"]+)"/g)].map((match) => match[1]);
/** Links into the guide that leave the given language's folder (`/kingdom-1241/start-here/…` from before the move, or another language). */
const foreignLinks = (text: string, language: string): string[] =>
  [...text.matchAll(new RegExp(`/kingdom-1241/(?!${language}/)[a-z-]+/[a-z0-9-]*/?`, "g"))].map((match) => match[0]);

describe("the code guide's folders", () => {
  it("holds one folder per language and nothing beside them", () => {
    expect(readdirSync(DOCS).sort()).toEqual(["en", ...LANGUAGES].sort());
  });

  it("links from English chapters to English chapters", () => {
    const wrong = chapters(ENGLISH).flatMap((path) => foreignLinks(readFileSync(path, "utf8"), "en").map((link) => `${relative(ENGLISH, path)}: ${link}`));
    expect(wrong).toEqual([]);
  });
});

describe.each(LANGUAGES)("the code guide in %s", (language) => {
  const files = chapters(join(DOCS, language)).map((path) => ({ path, name: relative(join(DOCS, language), path) }));

  it("has at least the home page", () => {
    expect(files.map((file) => file.name)).toContain("index.mdx");
  });

  it("translates only chapters that exist in English, under the same folder and file name", () => {
    expect(files.filter((file) => !existsSync(join(ENGLISH, file.name))).map((file) => file.name)).toEqual([]);
  });

  it("is made from the English chapter as it is now (renew the stamp after bringing the translation in line)", () => {
    const stale = files.flatMap((file) => {
      const expected = stampOf(readFileSync(join(ENGLISH, file.name), "utf8"));
      const found = STAMP.exec(readFileSync(file.path, "utf8"))?.[1];
      return found === expected ? [] : [`${language}/${file.name}: stamp ${found ?? "missing"}, the English chapter is now {/* en: ${expected} */}`];
    });
    expect(stale).toEqual([]);
  });

  it("keeps every chapter's shape: the same links into the code, diagrams, questions and sections", () => {
    for (const file of files) {
      const english = readFileSync(join(ENGLISH, file.name), "utf8");
      const translated = readFileSync(file.path, "utf8");
      expect(codeLinks(translated), `${file.name}: CodeLink paths`).toEqual(codeLinks(english));
      expect(count(translated, /^```mermaid/gm), `${file.name}: diagrams`).toBe(count(english, /^```mermaid/gm));
      expect(count(translated, /<QA\s/g), `${file.name}: interview questions`).toBe(count(english, /<QA\s/g));
      expect(count(translated, /^#{2,3} /gm), `${file.name}: headings`).toBe(count(english, /^#{2,3} /gm));
      expect(count(translated, /^\|/gm), `${file.name}: table rows`).toBe(count(english, /^\|/gm));
    }
  });

  it("links to the chapters in its own language", () => {
    const wrong = files.flatMap((file) =>
      foreignLinks(readFileSync(file.path, "utf8"), language).map((link) => `${file.name}: ${link}`),
    );
    expect(wrong).toEqual([]);
  });
});
