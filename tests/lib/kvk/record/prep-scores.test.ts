// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { parsePlan, parsePrepScores, parseStoredScores, scoresDue, scoresFinal } from "@/lib/kvk/record/prep-scores";

const at = "2026-11-30T03:40:12.000Z";
// The example of MightPulse's documentation, with a second day.
const answer = {
  ok: true,
  season: 22,
  stage: "armament",
  kingdom: 1,
  opponent: 39,
  score: 166_483_680,
  opponent_score: 60_111_200,
  days: [
    { day: 2, name: "II", status: "Available Soon", kingdom_score: 0, opponent_score: 0, begin_ts: 1791244800, end_ts: 1791331200 },
    { day: 1, name: "I", status: "In Progress", kingdom_score: 166_483_680, opponent_score: 60_111_200, begin_ts: 1791158400, end_ts: 1791244800 },
  ],
};

describe("parsePrepScores", () => {
  it("reads both totals and the days in order", () => {
    expect(parsePrepScores(answer, at)).toEqual({
      opponent: 39,
      ours: 166_483_680,
      theirs: 60_111_200,
      at,
      days: [
        { day: 1, ours: 166_483_680, theirs: 60_111_200, status: "live", startsAt: "2026-10-05T00:00:00.000Z" },
        { day: 2, ours: 0, theirs: 0, status: "soon", startsAt: "2026-10-06T00:00:00.000Z" },
      ],
    });
  });

  it("answers null for a refusal or anything that isn't a pairing's scores", () => {
    for (const value of [null, "x", { ok: false, error: "mighty_required" }, { ok: false, error: "scores_unavailable" }, { ok: true, opponent: 39 }, { ok: true, score: 1, opponent_score: 2 }]) expect(parsePrepScores(value, at)).toBeNull();
  });

  it("skips days it can't read, and takes an unknown status for a day to come", () => {
    const days = [{ day: 1, status: "Ended", kingdom_score: 5, opponent_score: 3 }, { day: 1, status: "Ended", kingdom_score: 9, opponent_score: 9 }, { day: 6, kingdom_score: 1, opponent_score: 1 }, { day: 2, kingdom_score: "x", opponent_score: 1 }, { day: 3, status: "Paused", kingdom_score: 1, opponent_score: 2 }, null];
    expect(parsePrepScores({ ...answer, days }, at)?.days).toEqual([
      { day: 1, ours: 5, theirs: 3, status: "ended", startsAt: null },
      { day: 3, ours: 1, theirs: 2, status: "soon", startsAt: null },
    ]);
    expect(parsePrepScores({ ...answer, days: "none" }, at)?.days).toEqual([]);
  });

  it("reads back what the site stores and what its route sends", () => {
    const scores = parsePrepScores(answer, at)!;
    expect(parseStoredScores(JSON.parse(JSON.stringify(scores)))).toEqual(scores);
    for (const value of [null, {}, { ...scores, at: "then" }, { ...scores, opponent: 0 }]) expect(parseStoredScores(value)).toBeNull();
  });
});

describe("scoresFinal and scoresDue", () => {
  const day = (number: number, status: "ended" | "live") => ({ day: number, ours: 1, theirs: 1, status, startsAt: null });
  const scores = (days: ReturnType<typeof day>[]) => ({ opponent: 39, ours: 5, theirs: 5, at, days });

  it("reads the points until all five days are over", () => {
    const running = scores([day(1, "ended"), day(2, "live")]);
    const over = scores([1, 2, 3, 4, 5].map((number) => day(number, "ended")));
    expect(scoresFinal(running)).toBe(false);
    expect(scoresFinal(scores([1, 2, 3, 4].map((number) => day(number, "ended"))))).toBe(false);
    expect(scoresFinal(over)).toBe(true);
    expect(scoresDue(undefined)).toBe(true);
    expect(scoresDue(running)).toBe(true);
    expect(scoresDue(over)).toBe(false);
  });
});

describe("parsePlan", () => {
  it("reads the paid plan from MightPulse's usage answer, and nothing from anything else", () => {
    expect(parsePlan({ ok: true, mighty: true, minute: { limit: 360 } })).toBe("paid");
    expect(parsePlan({ ok: true, mighty: false })).toBe("free");
    for (const answer of [null, "x", {}, { mighty: "yes" }]) expect(parsePlan(answer)).toBe("unknown");
  });
});
