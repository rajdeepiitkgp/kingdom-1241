import { describe, expect, it } from "vitest";
import { emphasisParts } from "@/lib/i18n/emphasis";
import { UI_STRINGS } from "@/content/seed/ui-strings";

describe("emphasisParts", () => {
  it("splits a text at its ** pairs", () => {
    expect(emphasisParts("at **4 stars** with **level 5**?")).toEqual([
      { text: "at ", strong: false },
      { text: "4 stars", strong: true },
      { text: " with ", strong: false },
      { text: "level 5", strong: true },
      { text: "?", strong: false },
    ]);
  });

  it("leaves a text without markers as it is", () => {
    expect(emphasisParts("plain")).toEqual([{ text: "plain", strong: false }]);
  });

  it("shows an unpaired marker as plain text, without the asterisks", () => {
    expect(emphasisParts("at **4 stars or more")).toEqual([{ text: "at 4 stars or more", strong: false }]);
  });

  it("marks two key words in the hero question of every hand-written language", () => {
    for (const text of Object.values(UI_STRINGS["joiners.heroes.hint"])) {
      expect(emphasisParts(text).filter((part) => part.strong)).toHaveLength(2);
    }
  });
});
