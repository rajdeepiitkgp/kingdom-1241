import { describe, expect, it } from "vitest";
import { ownValue } from "@/lib/own-value";

describe("ownValue (a notice picked by a query parameter)", () => {
  const NOTICES = { missing: "That entry is gone.", denied: "Not allowed." };

  it("answers the map's own entries", () => {
    expect(ownValue(NOTICES, "missing")).toBe("That entry is gone.");
    expect(ownValue(NOTICES, "other")).toBeUndefined();
  });

  it("answers nothing for what every object inherits, or for a key that is no text", () => {
    for (const key of ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"]) expect(ownValue(NOTICES, key), key).toBeUndefined();
    expect(ownValue(NOTICES, undefined)).toBeUndefined();
    expect(ownValue(NOTICES, ["missing"])).toBeUndefined();
  });
});
