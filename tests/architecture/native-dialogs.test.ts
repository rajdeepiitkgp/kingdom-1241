import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * No `confirm()`, `alert()` or `prompt()` of the browser in the site's code.
 * A browser may show those boxes late or not at all (an extension, a browser
 * that suppresses repeated boxes, an in-app browser), and the page is frozen
 * until one is answered: the owner's Delete buttons looked dead (Dec 2026).
 * A question is drawn by the page: `useConfirm` / `useConfirmedSubmit` in
 * `src/components/admin/ConfirmDialog.tsx`, or a `<dialog>` of the feature.
 */

const SRC = resolve(__dirname, "../../src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(path) ? [path] : [];
  });
}

/** Code without its comments, so a comment may name the box it replaces. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

const NATIVE_DIALOG = /\bwindow\.(confirm|alert|prompt)\b|(?<![.\w])(confirm|alert|prompt)\(/;

describe("the browser's own dialog boxes", () => {
  it("are not used anywhere in src/", () => {
    const offenders = sourceFiles(SRC)
      .filter((path) => NATIVE_DIALOG.test(code(readFileSync(path, "utf8"))))
      .map((path) => relative(SRC, path));
    expect(offenders).toEqual([]);
  });

  it("would catch the calls it is about", () => {
    expect(NATIVE_DIALOG.test("if (!window.confirm(text)) event.preventDefault();")).toBe(true);
    expect(NATIVE_DIALOG.test("if (confirm(text)) go();")).toBe(true);
    expect(NATIVE_DIALOG.test("alert('done')")).toBe(true);
    expect(NATIVE_DIALOG.test("if (clear.confirm()) send();")).toBe(false);
    expect(NATIVE_DIALOG.test("const confirm = () => run();")).toBe(false);
  });
});
