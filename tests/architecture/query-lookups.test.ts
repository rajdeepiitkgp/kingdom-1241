import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A notice picked by a query parameter (`?error=…`, `?created=…`) goes through
 * `ownValue`: `NOTICES[key]` also answers for `__proto__`, and the page then
 * tries to draw an object and shows the error page instead.
 */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("notices picked by a query parameter", () => {
  it("are never read with a plain index", () => {
    const root = resolve(process.cwd(), "src");
    const plain = /\b(?:[A-Z_]*NOTICES|ERRORS|CREATED)\[(?!["'`\d])/;
    const found = [...sourceFiles(join(root, "app")), ...sourceFiles(join(root, "components"))].filter((file) => plain.test(readFileSync(file, "utf8")));
    expect(found.map((file) => file.slice(root.length + 1))).toEqual([]);
  });
});
