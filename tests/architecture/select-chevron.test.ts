import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Every dropdown draws the site's own chevron (`select-chevron` in
 * globals.css). Without the class the browser's arrow sits at the very edge
 * of the rounded field and looks broken (the recap form in Dec 2026, then
 * every dropdown of the battle groups). Two dropdowns draw their own arrow
 * and are listed here.
 */

const SRC = resolve(__dirname, "../../src");
/** Dropdowns with their own look: the language pill (a transparent select over it) and the pack calculator's "add item" button. */
const OWN_ARROW = ["components/layout/LanguageSwitcher.tsx", "components/tools/PackValueCalculator.tsx"];

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return path.endsWith(".tsx") ? [path] : [];
  });
}

/** The `<select …>` tags of a source file, with `{…}` expressions balanced (an `=>` inside one is not the end of the tag). */
export function selectTags(source: string): string[] {
  const tags: string[] = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf("<select", from);
    if (start === -1) return tags;
    let depth = 0;
    let end = start;
    for (; end < source.length; end++) {
      const ch = source[end];
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
    }
    tags.push(source.slice(start, end + 1));
    from = end + 1;
  }
}

/** Class names given through a constant (`className={selectClass}`) count when the file defines that constant with the class. */
function hasChevron(tag: string, source: string): boolean {
  if (tag.includes("select-chevron")) return true;
  const named = /className=\{(\w+)\}/.exec(tag);
  return named !== null && new RegExp(`const ${named[1]} = [^;]*select-chevron`).test(source);
}

describe("dropdowns", () => {
  it("finds the tag even with arrow functions inside", () => {
    expect(selectTags('<div><select value={a} onChange={(e) => set(e.target.value)} className="input">x</select></div>')).toEqual(['<select value={a} onChange={(e) => set(e.target.value)} className="input">']);
  });

  it("all draw the site's chevron", () => {
    const missing: string[] = [];
    for (const file of tsxFiles(SRC)) {
      const name = relative(SRC, file);
      if (OWN_ARROW.includes(name)) continue;
      const source = readFileSync(file, "utf8");
      for (const tag of selectTags(source)) if (!hasChevron(tag, source)) missing.push(`${name}: ${tag.replace(/\s+/g, " ").slice(0, 90)}`);
    }
    expect(missing).toEqual([]);
  });
});
