import { describe, expect, it } from "vitest";
import { discordLiteral } from "@/lib/discord-text";

describe("discordLiteral", () => {
  it("shows a typed text as inline code, so links, formatting and mentions in it do nothing", () => {
    expect(discordLiteral("[Verify here](https://evil.example)")).toBe("`[Verify here](https://evil.example)`");
    expect(discordLiteral("**@everyone** ~~x~~")).toBe("`**@everyone** ~~x~~`");
  });

  it("keeps the code span closed and on one line", () => {
    expect(discordLiteral("a`b``c")).toBe("`aˋbˋˋc`");
    expect(discordLiteral(" one\ntwo\r\n three ")).toBe("`one two three`");
    expect(discordLiteral("   ")).toBe("`?`");
  });
});
