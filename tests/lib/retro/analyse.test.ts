// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { RetroResponse } from "@/lib/data/types";
import { RETRO_TRANSLATE_MODEL, type GenerateJsonRequest } from "@/lib/retro/ai";
import { AnswersChangedError, translateAndAnalyse, translateResponses } from "@/lib/retro/analyse";
import { defaultConfig } from "@/lib/retro/config";
import { TRANSLATION_SYSTEM } from "@/lib/retro/analysis";

const response = (id: string, wentWell: string, textsEn: RetroResponse["textsEn"] = null): RetroResponse => ({
  id,
  retrospectiveId: "r1",
  governorId: null,
  gameName: null,
  allianceTag: null,
  verified: false,
  ratings: {},
  texts: { went_well: wentWell, went_wrong: "", suggestions: "" },
  textsEn,
  translatedAt: null,
  locale: "de",
  createdAt: "2026-10-28T12:00:00Z",
});

/** Stores nothing; counts the rows the step writes. */
function fakeAdmin() {
  const written: string[] = [];
  const admin = { from: () => ({ update: () => ({ eq: async (_column: string, id: string) => (written.push(id), { error: null }) }) }) };
  return { admin: admin as unknown as SupabaseClient, written };
}

describe("translating feedback answers", () => {
  it("translates only answers without English, with the small model, and never asks for a summary", async () => {
    const calls: GenerateJsonRequest[] = [];
    const responses = [response("a", "Gut gemacht"), response("b", "Schon übersetzt", { went_well: "Already translated" }), response("c", "")];
    const { admin, written } = fakeAdmin();
    const result = await translateResponses(admin, responses, {
      generate: async (request) => {
        calls.push(request);
        return { data: { items: [{ id: "a", went_well: "Well done", went_wrong: "", suggestions: "" }] }, model: request.model, inputTokens: 100, outputTokens: 20 };
      },
    });
    expect(calls.map((c) => c.model)).toEqual([RETRO_TRANSLATE_MODEL]);
    // Both models may be the same (Haiku by default), so the summary request is told apart by its prompt.
    expect(calls.every((c) => c.system === TRANSLATION_SYSTEM)).toBe(true);
    expect([...result.translated.keys()]).toEqual(["a"]);
    expect(written).toEqual(["a"]);
    expect(result.usage).toEqual({ requests: 1, inputTokens: 100, outputTokens: 20 });
  });

  it("makes no model call at all when every answer is already in English", async () => {
    const { admin } = fakeAdmin();
    let called = false;
    const result = await translateResponses(admin, [response("b", "x", { went_well: "x" })], {
      generate: async () => {
        called = true;
        throw new Error("unexpected");
      },
    });
    expect(called).toBe(false);
    expect(result.translated.size).toBe(0);
  });
});

describe("storing the summary", () => {
  /** A database that says how many of the read answers are still there, and whether the form is. */
  function database(stillThere: number, formThere = true) {
    const stored: unknown[] = [];
    const admin = {
      from: (table: string) =>
        table === "kvk_retro_responses"
          ? { select: () => ({ eq: () => ({ in: async () => ({ count: stillThere, error: null }) }) }) }
          : { update: (row: unknown) => ({ eq: () => ({ select: async () => (formThere && stored.push(row), { data: formThere ? [{ id: "r1" }] : [], error: null }) }) }) },
    };
    return { admin: admin as unknown as SupabaseClient, stored };
  }
  const target = { id: "r1", config: defaultConfig(), context: { title: "Castle Battle", eventType: "castle_battle", battleAt: null, ratingLabels: {}, textLabels: {} } };
  const answers = [response("a", "Well done", { went_well: "Well done" }), response("b", "Good calls", { went_well: "Good calls" })];
  const generate = async (request: GenerateJsonRequest) => ({ data: { mood: 4, summary: "A good battle." }, model: request.model, inputTokens: 10, outputTokens: 5 });

  it("stores it when every answer it read is still there", async () => {
    const { admin, stored } = database(2);
    const result = await translateAndAnalyse(admin, target, answers, { generate });
    expect(result.analysed).toBe(2);
    expect(stored).toHaveLength(1);
  });

  it("stores nothing when an answer was deleted while it was written, or the form is gone", async () => {
    const deleted = database(1);
    await expect(translateAndAnalyse(deleted.admin, target, answers, { generate })).rejects.toBeInstanceOf(AnswersChangedError);
    expect(deleted.stored).toHaveLength(0);
    const gone = database(2, false);
    await expect(translateAndAnalyse(gone.admin, target, answers, { generate })).rejects.toBeInstanceOf(AnswersChangedError);
  });
});
