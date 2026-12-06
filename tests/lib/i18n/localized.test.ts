import { describe, expect, it } from "vitest";
import { forLocale, pick } from "@/lib/i18n/localized";

describe("pick", () => {
  it("prefers the locale, then English, then anything", () => {
    expect(pick({ en: "Hello", de: "Hallo" }, "de")).toBe("Hallo");
    expect(pick({ en: "Hello", de: "" }, "de")).toBe("Hello");
    expect(pick({ en: "Hello" }, "ar")).toBe("Hello");
    expect(pick({ pl: "Cześć" }, "ar")).toBe("Cześć");
    expect(pick(undefined, "en")).toBe("");
  });
});

describe("forLocale", () => {
  const plan = {
    id: "p1",
    password: "secret",
    battleAt: "2026-12-05T12:00:00Z",
    title: { en: "Battle", de: "Schlacht", ko: "전투" },
    intro: { en: "<p>Hi</p>", de: "", ko: "<p>안녕</p>" },
    rules: [
      { id: "r1", kind: "do", text: { en: "Shield", de: "Schild" }, sortOrder: 1 },
      { id: "r2", kind: "dont", text: { en: "", de: "Nur Deutsch" }, note: null },
    ],
    ratio: { infantry: 50, cavalry: 15, archers: 35 },
    lookup: { id: "x" },
    noEnglish: { de: "Hallo", ko: "안녕" },
  };

  it("keeps the language and English of every text, at any depth", () => {
    const de = forLocale(plan, "de");
    expect(de.title).toEqual({ de: "Schlacht", en: "Battle" });
    expect(de.intro).toEqual({ de: "", en: "<p>Hi</p>" });
    expect(de.rules[0].text).toEqual({ de: "Schild", en: "Shield" });
    expect(JSON.stringify(de)).not.toContain("전투");
  });

  it("answers pick exactly as the whole value does, in every language", () => {
    const texts = [plan.title, plan.intro, plan.rules[0].text, plan.rules[1].text];
    for (const locale of ["en", "de", "ko", "ja", "ar"]) {
      const narrowed = forLocale(texts, locale);
      texts.forEach((text, i) => expect(pick(narrowed[i], locale)).toBe(pick(text, locale)));
    }
  });

  it("keeps another language's text when neither the language nor English has one", () => {
    expect(pick(forLocale(plan.rules[1].text, "ko"), "ko")).toBe("Nur Deutsch");
  });

  it("leaves everything that is not a text as it is", () => {
    const ko = forLocale(plan, "ko");
    expect(ko.id).toBe("p1");
    expect(ko.password).toBe("secret");
    expect(ko.battleAt).toBe(plan.battleAt);
    expect(ko.ratio).toEqual(plan.ratio);
    expect(ko.lookup).toEqual({ id: "x" });
    expect(ko.rules[1].note).toBeNull();
    expect(ko.rules).toHaveLength(2);
    expect(ko.noEnglish).toEqual(plan.noEnglish);
  });

  it("returns the data untouched without a language, and null as null", () => {
    expect(forLocale(plan, undefined)).toBe(plan);
    expect(forLocale(null, "de")).toBeNull();
  });
});
