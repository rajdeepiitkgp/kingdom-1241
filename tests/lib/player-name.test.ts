import { describe, expect, it } from "vitest";
import { typedPlayerName } from "@/lib/player-name";

describe("typedPlayerName", () => {
  it("keeps an ordinary name, tag and spaces inside it", () => {
    expect(typedPlayerName("  [NAM] Rudy the Bold ")).toBe("[NAM] Rudy the Bold");
  });

  it("drops invisible and direction characters a name could hide behind", () => {
    expect(typedPlayerName("Ru​dy‮⁦")).toBe("Rudy");
    expect(typedPlayerName("﻿Admin")).toBe("Admin");
  });

  it("folds line breaks, tabs and other control characters into one space", () => {
    expect(typedPlayerName("Rudy\n\r\t@everyone x\u0007y")).toBe("Rudy @everyone x y");
  });

  it("answers an empty name for anything that isn't text", () => {
    expect(typedPlayerName(null)).toBe("");
    expect(typedPlayerName(42)).toBe("");
  });

  it("keeps names in other scripts", () => {
    expect(typedPlayerName("ملك ١٢٤١")).toBe("ملك ١٢٤١");
    expect(typedPlayerName("용사")).toBe("용사");
  });
});
