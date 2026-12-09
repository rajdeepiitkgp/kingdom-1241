// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { afterEach, describe, expect, it, vi } from "vitest";
import { fallbackOptions } from "@/lib/translate/anthropic";

const MODEL_VARS = ["ANTHROPIC_MODEL", "RETRO_TRANSLATE_MODEL", "RETRO_ANALYSIS_MODEL"];

/** The model constants are read once at import, so each case imports fresh copies. */
async function models() {
  vi.resetModules();
  const { ANTHROPIC_MODEL } = await import("@/lib/translate/anthropic");
  const { RETRO_TRANSLATE_MODEL, RETRO_ANALYSIS_MODEL } = await import("@/lib/retro/ai");
  return [ANTHROPIC_MODEL, RETRO_TRANSLATE_MODEL, RETRO_ANALYSIS_MODEL];
}

describe("Claude models", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses Claude Haiku for every AI job unless a variable says otherwise (the owner's choice: the larger models ran up the bill)", async () => {
    for (const name of MODEL_VARS) vi.stubEnv(name, " ");
    expect(await models()).toEqual(["claude-haiku-5-5", "claude-haiku-5-5", "claude-haiku-5-5"]);
  });

  it("still lets each variable pick another model", async () => {
    vi.stubEnv("ANTHROPIC_MODEL", "claude-sonnet-5-5");
    vi.stubEnv("RETRO_TRANSLATE_MODEL", "");
    vi.stubEnv("RETRO_ANALYSIS_MODEL", " claude-opus-5-5 ");
    expect(await models()).toEqual(["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"]);
  });

  it("asks for the server-side fallback only on models that have one", () => {
    expect(fallbackOptions("claude-haiku-5-5")).toEqual({});
    expect(fallbackOptions("claude-opus-5-5")).toEqual({ betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
  });
});

describe("Claude token count", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.doUnmock("@anthropic-ai/sdk");
  });

  it("adds each request's tokens to the meter of its own run, so two runs in one process never mix", async () => {
    vi.resetModules();
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    const create = vi.fn(async (request: { messages: Array<{ content: string }> }) => ({
      model: "claude-haiku-5-5",
      stop_reason: "end_turn",
      usage: request.messages[0].content.includes("Hello") ? { input_tokens: 900, output_tokens: 60 } : { input_tokens: 5000, output_tokens: 700 },
      content: [{ type: "text", text: JSON.stringify({ title: "x" }) }],
    }));
    vi.doMock("@anthropic-ai/sdk", () => ({
      default: class {
        beta = { messages: { create } };
      },
    }));
    const { translateFields } = await import("@/lib/translate/anthropic");
    const first = { requests: 0, inputTokens: 0, outputTokens: 0 };
    const second = { requests: 0, inputTokens: 0, outputTokens: 0 };
    await Promise.all([translateFields({ title: "Hello" }, "de", { usage: first }), translateFields({ title: "A long guide" }, "de", { usage: second })]);
    await translateFields({ title: "Hello" }, "ko", { usage: first });
    expect(first).toEqual({ requests: 2, inputTokens: 1800, outputTokens: 120 });
    expect(second).toEqual({ requests: 1, inputTokens: 5000, outputTokens: 700 });
    await expect(translateFields({ title: "Hello" }, "de")).resolves.toEqual({ title: "x" });
  });
});
