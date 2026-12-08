// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import type { KvkMatch } from "@/lib/kvk/record/matches";
import { meetingsWith, type Neighbour, neighbourDue, neighbourKingdoms, NEIGHBOURS_EACH_SIDE, NEIGHBOURS_PER_LOOK, neighboursOf, neighboursToRead } from "@/lib/kvk/record/neighbours";

const match = (number: number, opponent: number, over: Partial<KvkMatch> = {}): KvkMatch => ({ number, date: "2026-12-05", opponent, prep: "won", castle: "won", attacked: true, captured: true, ...over });
const neighbour = (kingdom: number, at: string, played = true): Neighbour => ({ kingdom, at, tally: { played: played ? 3 : 0, prepWon: 0, prepLost: 0, castleWon: 0, castleLost: 0 }, last: played ? match(21, 1500) : null });
const newest = match(21, 1170);
const afterSeason = "2026-12-06T00:00:00Z";

describe("neighbourKingdoms", () => {
  it("is the five kingdoms below and the five above, ours left out", () => {
    expect(NEIGHBOURS_EACH_SIDE).toBe(5);
    expect(neighbourKingdoms(1241)).toEqual([1236, 1237, 1238, 1239, 1240, 1242, 1243, 1244, 1245, 1246]);
  });

  it("has fewer below for the first kingdoms, never a number under 1", () => {
    expect(neighbourKingdoms(2)).toEqual([1, 3, 4, 5, 6, 7]);
  });
});

describe("neighbourDue", () => {
  it("reads a kingdom once when nothing is stored", () => {
    expect(neighbourDue(undefined, newest)).toBe(true);
    expect(neighbourDue(undefined, { ...newest, castle: null })).toBe(true);
  });

  it("reads it again after a season, once our own castle result is listed", () => {
    const before = neighbour(1240, "2026-12-03T06:00:00Z");
    expect(neighbourDue(before, { ...newest, castle: null })).toBe(false);
    expect(neighbourDue(before, newest)).toBe(true);
    // Read after the battle's end: it has this season's result.
    expect(neighbourDue(neighbour(1240, "2026-12-05T18:00:00Z"), newest)).toBe(false);
  });
});

describe("neighboursToRead", () => {
  it("takes a few per look, lowest number first", () => {
    expect(NEIGHBOURS_PER_LOOK).toBe(3);
    expect(neighboursToRead({}, 1241, newest)).toEqual([1236, 1237, 1238]);
    expect(neighboursToRead({ 1236: neighbour(1236, afterSeason), 1238: neighbour(1238, afterSeason) }, 1241, newest)).toEqual([1237, 1239, 1240]);
  });

  it("is empty once every neighbour has this season's result, one that never played included", () => {
    const stored = Object.fromEntries(neighbourKingdoms(1241).map((kingdom) => [kingdom, neighbour(kingdom, afterSeason, kingdom !== 1242)]));
    expect(neighboursToRead(stored, 1241, newest)).toEqual([]);
  });
});

describe("neighboursOf", () => {
  it("shows the stored neighbours that have played, lowest number first, and no kingdom from further away", () => {
    const stored = { 1244: neighbour(1244, afterSeason), 1242: neighbour(1242, afterSeason, false), 1236: neighbour(1236, afterSeason), 1300: neighbour(1300, afterSeason) };
    expect(neighboursOf(stored, 1241).map((entry) => entry.kingdom)).toEqual([1236, 1244]);
  });

  it("knows the KvKs we met a neighbour in", () => {
    const ours = [match(21, 1170), match(18, 1244, { date: "2026-09-12" }), match(12, 1244, { date: "2026-03-28" })];
    expect(meetingsWith(ours, 1244).map((meeting) => meeting.number)).toEqual([18, 12]);
    expect(meetingsWith(ours, 1236)).toEqual([]);
  });
});
