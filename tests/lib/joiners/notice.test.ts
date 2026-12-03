// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { noticeInStep, type StoredNotice, translatedNotice } from "@/lib/joiners/notice";

const stored: StoredNotice = {
  id: "n1",
  intro: { en: "<p>Battle {{when}}</p>", fr: "<p>Bataille {{when}}</p>", de: "  " },
  introSource: { en: "Battle {{when}}" },
};

describe("the council's note in the visitor's language", () => {
  it("shows the stored translation while the row's English is the note as saved", () => {
    expect(translatedNotice(stored, "Battle {{when}}", "fr")).toBe("<p>Bataille {{when}}</p>");
    // Line endings and outer blanks of the form don't make it another text.
    expect(translatedNotice(stored, "  Battle {{when}}\r\n", "fr")).toBe("<p>Bataille {{when}}</p>");
  });

  it("renders from the Markdown for English, a missing or empty language, and without a row", () => {
    expect(translatedNotice(stored, "Battle {{when}}", "en")).toBeNull();
    expect(translatedNotice(stored, "Battle {{when}}", "ko")).toBeNull();
    expect(translatedNotice(stored, "Battle {{when}}", "de")).toBeNull();
    expect(translatedNotice(null, "Battle {{when}}", "fr")).toBeNull();
  });

  it("never shows the translation of an older text", () => {
    expect(noticeInStep(stored, "Battle {{when}}")).toBe(true);
    expect(noticeInStep(stored, "Battle moved to Sunday")).toBe(false);
    expect(translatedNotice(stored, "Battle moved to Sunday", "fr")).toBeNull();
    expect(noticeInStep({ ...stored, introSource: {} }, "Battle {{when}}")).toBe(false);
  });
});
