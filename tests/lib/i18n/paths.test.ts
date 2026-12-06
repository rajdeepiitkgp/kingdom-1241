import { describe, expect, it } from "vitest";
import { languageSwitchTarget, localePath, stripLocale, switchLocaleInPath, switchLocaleInUrl } from "@/lib/i18n/paths";

describe("paths", () => {
  it("builds and rewrites locale-prefixed paths", () => {
    expect(localePath("de")).toBe("/de");
    expect(localePath("de", "/guides/kvk")).toBe("/de/guides/kvk");
    expect(switchLocaleInPath("/en/guides/kvk", "ar")).toBe("/ar/guides/kvk");
    expect(switchLocaleInPath("/", "ar")).toBe("/ar");
    expect(switchLocaleInUrl({ pathname: "/en/rules", search: "?topic=kvk", hash: "#castle" }, "de")).toBe("/de/rules?topic=kvk#castle");
    expect(switchLocaleInUrl({ pathname: "/en", search: "", hash: "" }, "ja")).toBe("/ja");
    expect(stripLocale("/en/guides/kvk")).toBe("/guides/kvk");
    expect(stripLocale("/en")).toBe("/");
  });

  it("leads the language menu to the same page, and from the English-only admin area to Home", () => {
    expect(languageSwitchTarget({ pathname: "/en/rules", search: "?topic=kvk", hash: "#castle" }, "de")).toBe("/de/rules?topic=kvk#castle");
    expect(languageSwitchTarget({ pathname: "/en/admin/kvk/abc", search: "?lang=de", hash: "" }, "de")).toBe("/de");
    expect(languageSwitchTarget({ pathname: "/en/admin", search: "", hash: "" }, "ko")).toBe("/ko");
    expect(languageSwitchTarget({ pathname: "/en/admin/kvk", search: "?x=1", hash: "" }, "en")).toBe("/en/admin/kvk?x=1");
    expect(languageSwitchTarget({ pathname: "/en/administration", search: "", hash: "" }, "de")).toBe("/de/administration");
  });
});
