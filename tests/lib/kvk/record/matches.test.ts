// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { castleStory, isMatchList, type KvkMatch, matchesUrl, MAX_MATCHES, parseMatches, tally } from "@/lib/kvk/record/matches";

const row = (over: Record<string, unknown>) => ({
  kvk_id: 1,
  season_id: 21,
  kingdom_a: 1170,
  kingdom_b: 1241,
  prep_winner: 1241,
  castle_winner: 1170,
  attacker: 1241,
  defender: 1170,
  castle_captured: false,
  season_date: "2026-12-05",
  ...over,
});
const feed = (...rows: unknown[]) => ({ status: "success", data: rows });

describe("parseMatches", () => {
  it("reads a pairing from the kingdom's side, whichever side it is listed on", () => {
    expect(parseMatches(feed(row({})), 1241)).toEqual([{ number: 21, date: "2026-12-05", opponent: 1170, prep: "won", castle: "lost", attacked: true, captured: false }]);
    expect(parseMatches(feed(row({})), 1170)).toEqual([{ number: 21, date: "2026-12-05", opponent: 1241, prep: "lost", castle: "won", attacked: false, captured: false }]);
  });

  it("lists the newest pairing first and each KvK once", () => {
    const matches = parseMatches(feed(row({ season_id: 19, season_date: "2026-10-10" }), row({}), row({ season_id: 20, season_date: "2026-11-07" }), row({ kingdom_a: 1305 })), 1241);
    expect(matches?.map((match) => match.number)).toEqual([21, 20, 19]);
    expect(matches?.[0].opponent).toBe(1170);
  });

  it("leaves a phase open until it is decided", () => {
    const [announced] = parseMatches(feed(row({ prep_winner: null, castle_winner: null, attacker: null, defender: null })), 1241)!;
    expect(announced).toMatchObject({ prep: null, castle: null, attacked: null, captured: null });
    const [prepOver] = parseMatches(feed(row({ castle_winner: null })), 1241)!;
    expect(prepOver).toMatchObject({ prep: "won", castle: null, attacked: true, captured: null });
  });

  it("takes the attacker for the prep winner while only one of them is filled in", () => {
    expect(parseMatches(feed(row({ prep_winner: null })), 1241)?.[0]).toMatchObject({ prep: "won", attacked: true });
    expect(parseMatches(feed(row({ attacker: null, prep_winner: 1170 })), 1241)?.[0]).toMatchObject({ prep: "lost", attacked: false });
  });

  it("answers null for anything that isn't the list, or holds no pairing of the kingdom", () => {
    for (const value of [null, "x", {}, { status: "error", data: [] }, { status: "success", data: {} }, feed(), feed(row({ kingdom_b: 1300 })), feed("x", null, row({ season_date: "soon" }), row({ season_id: 0 }), row({ kingdom_a: 1241 }))]) {
      expect(parseMatches(value, 1241)).toBeNull();
    }
    expect(parseMatches(feed(...Array.from({ length: MAX_MATCHES + 1 }, (_, index) => row({ season_id: index + 1 }))), 1241)).toBeNull();
  });

  it("tells a list without a pairing (a kingdom that never played) from an answer that isn't the list", () => {
    expect(isMatchList(feed())).toBe(true);
    expect(isMatchList(feed(row({})))).toBe(true);
    for (const value of [null, "x", {}, { status: "error", data: [] }, { status: "success", data: {} }]) expect(isMatchList(value)).toBe(false);
  });

  it("asks for the kingdom's whole history in one call", () => {
    expect(matchesUrl(1241)).toBe(`https://kingshot.net/api/kvk/matches?kingdom_a=1241&status=all&limit=${MAX_MATCHES}`);
  });
});

const match = (over: Partial<KvkMatch>): KvkMatch => ({ number: 1, date: "2026-01-31", opponent: 1, prep: "won", castle: "won", attacked: true, captured: true, ...over });

describe("tally and castleStory", () => {
  it("counts decided phases only", () => {
    const matches = [match({}), match({ prep: "lost", castle: "won", attacked: false }), match({ prep: "won", castle: null }), match({ prep: null, castle: null, attacked: null })];
    expect(tally(matches)).toEqual({ played: 3, prepWon: 2, prepLost: 1, castleWon: 2, castleLost: 0 });
    expect(tally([])).toEqual({ played: 0, prepWon: 0, prepLost: 0, castleWon: 0, castleLost: 0 });
  });

  it("says whose castle it was and what became of it", () => {
    expect(castleStory(match({}))).toBe("captured");
    expect(castleStory(match({ castle: "lost" }))).toBe("heldOff");
    expect(castleStory(match({ attacked: false }))).toBe("defended");
    expect(castleStory(match({ attacked: false, castle: "lost" }))).toBe("fallen");
    expect(castleStory(match({ castle: null }))).toBeNull();
    expect(castleStory(match({ attacked: null }))).toBeNull();
  });
});
