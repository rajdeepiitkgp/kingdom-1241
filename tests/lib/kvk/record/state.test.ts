// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { prepRound } from "@/lib/kvk/prep";
import { demoKvkRecord } from "@/lib/kvk/record/demo";
import type { KvkMatch } from "@/lib/kvk/record/matches";
import { neighbourKingdoms } from "@/lib/kvk/record/neighbours";
import {
  BACKFILL_PER_LOOK,
  detailsDue,
  detailsToRead,
  type KvkRecord,
  type MatchDetails,
  matchStage,
  matchViewOf,
  overviewOf,
  parseKvkRecordState,
  sameRecord,
  SYNC_DAILY_MS,
  SYNC_GAP_MS,
  syncDue,
} from "@/lib/kvk/record/state";

const HOUR = 3_600_000;
const iso = (time: number) => new Date(time).toISOString();
const round = prepRound(1); // Sunday 29 Nov 2026, battle on Saturday 5 Dec
const saturday = "2026-12-05";
const match = (over: Partial<KvkMatch> = {}): KvkMatch => ({ number: 21, date: saturday, opponent: 1170, prep: "won", castle: "lost", attacked: true, captured: false, ...over });
const older = (number: number): KvkMatch => match({ number, date: `2026-0${number - 10}-15`, opponent: 1000 + number });
const snapshot = (at: string): MatchDetails => ({ ...demoKvkRecord(1241).details[8], at });
const record = (over: Partial<KvkRecord> = {}): KvkRecord => ({ at: "2026-12-06T06:23:00.000Z", kingdom: 1241, matches: [match()], details: { 21: snapshot("2026-12-04T06:23:00.000Z") }, scores: {}, ranks: {}, neighbours: {}, ...over });

describe("parseKvkRecordState", () => {
  it("reads back what the sync stores, the demo record included", () => {
    for (const stored of [record(), demoKvkRecord(1241)]) {
      const state = { attemptAt: "2026-12-08T06:23:00.000Z", record: stored };
      expect(parseKvkRecordState(JSON.parse(JSON.stringify(state)))).toEqual(state);
    }
  });

  it("counts a value without a pairing as nothing stored", () => {
    for (const value of [null, "x", {}, { record: null }, { record: { ...record(), matches: [] } }, { record: { ...record(), at: "soon" } }]) expect(parseKvkRecordState(value).record).toBeNull();
    expect(parseKvkRecordState({ attemptAt: "2026-12-08T06:23:00Z" }).attemptAt).toBe("2026-12-08T06:23:00.000Z");
  });

  it("drops the parts with an unexpected shape, and snapshots of pairings that are gone", () => {
    const parsed = parseKvkRecordState({
      record: { ...record(), matches: [match(), { number: 20 }, "x"], details: { 21: { at: "2026-12-04T06:23:00Z", ours: { figures: { power: "big" }, players: "x" }, theirs: null }, 20: snapshot("2026-11-01T00:00:00.000Z"), 19: { at: "never" } } },
    }).record!;
    expect(parsed.matches).toHaveLength(1);
    expect(Object.keys(parsed.details)).toEqual(["21"]);
    expect(parsed.scores).toEqual({});
    expect(parsed.details[21]).toEqual({ at: "2026-12-04T06:23:00.000Z", ours: { figures: null, players: [], alliances: [] }, theirs: { figures: null, players: [], alliances: [] }, theirTally: null });
  });
});

describe("the stored prep points", () => {
  const points = demoKvkRecord(1241).scores[8];

  it("stay with their pairing, and are dropped when they name another opponent", () => {
    const kept = parseKvkRecordState({ record: { ...record(), scores: { 21: { ...points, opponent: 1170 }, 20: points } } }).record!;
    expect(kept.scores).toEqual({ 21: { ...points, opponent: 1170 } });
    expect(parseKvkRecordState({ record: { ...record(), scores: { 21: points } } }).record!.scores).toEqual({});
  });
});

describe("the stored prep ranking and the neighbours", () => {
  const demo = demoKvkRecord(1241);

  it("keeps a ranking with its pairing only", () => {
    const ranking = { ...demo.ranks[8], opponent: 1170 };
    expect(parseKvkRecordState({ record: { ...record(), ranks: { 21: ranking, 20: ranking } } }).record!.ranks).toEqual({ 21: ranking });
    expect(parseKvkRecordState({ record: { ...record(), ranks: { 21: demo.ranks[8] } } }).record!.ranks).toEqual({});
  });

  it("keeps a kingdom only while it is one of ours' neighbours, one that never played included", () => {
    const kept = parseKvkRecordState({ record: { ...record(), neighbours: { ...demo.neighbours, 1300: demo.neighbours[1239], 1240: { at: "never" } } } }).record!;
    expect(kept.neighbours).toEqual(demo.neighbours);
    expect(kept.neighbours[1242]).toMatchObject({ last: null, tally: { played: 0 } });
  });
});

describe("sameRecord", () => {
  it("ignores when the pairings were read, and nothing else", () => {
    expect(sameRecord(record(), record({ at: "2027-01-01T00:00:00.000Z" }))).toBe(true);
    expect(sameRecord(record(), record({ matches: [match({ castle: "won" })] }))).toBe(false);
    expect(sameRecord(record(), record({ details: {} }))).toBe(false);
    expect(sameRecord(null, null)).toBe(true);
    expect(sameRecord(null, record())).toBe(false);
  });
});

describe("syncDue", () => {
  const quiet = Date.parse("2026-12-10T12:00:00Z"); // the Thursday after the battle
  const state = (at: number, matches = [match()], attemptAt = at) => ({
    attemptAt: iso(attemptAt),
    // Every snapshot is there and every neighbour was read at that look, so only the clock and the results decide.
    record: record({
      at: iso(at),
      matches,
      details: Object.fromEntries(matches.map((entry) => [entry.number, snapshot(iso(at))])),
      neighbours: Object.fromEntries(neighbourKingdoms(1241).map((kingdom) => [kingdom, { kingdom, at: iso(at), tally: { played: 1, prepWon: 1, prepLost: 0, castleWon: 0, castleLost: 1 }, last: null }])),
    }),
  });

  it("looks when nothing is stored, and once a day after that", () => {
    expect(syncDue(quiet, { attemptAt: null, record: null })).toBe(true);
    expect(syncDue(quiet, state(quiet - 2 * HOUR))).toBe(false);
    expect(syncDue(quiet, state(quiet - SYNC_DAILY_MS))).toBe(true);
  });

  it("never looks twice within the hour, whatever is due", () => {
    expect(syncDue(quiet, { attemptAt: iso(quiet - SYNC_GAP_MS + 1), record: null })).toBe(false);
    expect(syncDue(quiet, { attemptAt: iso(quiet - SYNC_GAP_MS), record: null })).toBe(true);
  });

  it("looks every hour while a KvK has no snapshot yet", () => {
    const filling = state(quiet - 2 * HOUR, [match(), older(15)]);
    delete filling.record.details[15];
    expect(syncDue(quiet, filling)).toBe(true);
  });

  it("looks every hour while a neighbour is still to be read, or to be read again after a season", () => {
    const unread = state(quiet - 2 * HOUR);
    delete unread.record.neighbours[1246];
    expect(syncDue(quiet, unread)).toBe(true);
    // Read during the prep week: once our castle result is listed, it is due again.
    const stale = state(quiet - 2 * HOUR);
    stale.record.neighbours[1240].at = "2026-12-02T06:00:00.000Z";
    expect(syncDue(quiet, stale)).toBe(true);
  });

  it("looks every hour from the end of the castle battle until the result is in", () => {
    const open = [match({ castle: null, captured: null })];
    const during = Date.parse(`${saturday}T16:00:00Z`);
    const after = Date.parse(`${saturday}T18:30:00Z`);
    expect(syncDue(during, state(during - 2 * HOUR, open))).toBe(false);
    expect(syncDue(after, state(after - 2 * HOUR, open))).toBe(true);
    // The result is in and everything was read after the battle's end: back to once a day.
    expect(syncDue(after, state(after - HOUR))).toBe(false);
  });

  it("looks every hour from the Sunday a prep week begins until its pairing is listed", () => {
    const before = [match({ number: 20, date: "2026-11-07" })];
    const sunday = round.start.getTime() + 16 * HOUR;
    expect(syncDue(sunday, state(sunday - 2 * HOUR, before))).toBe(true);
    expect(syncDue(sunday, state(sunday - 2 * HOUR, [match({ prep: null, castle: null, attacked: null, captured: null }), ...before]))).toBe(false);
    // Between two rounds nothing is awaited.
    const between = round.start.getTime() - 5 * 24 * HOUR;
    expect(syncDue(between, state(between - 2 * HOUR, before))).toBe(false);
  });
});

describe("the snapshots a look reads", () => {
  const thursday = Date.parse("2026-12-03T07:00:00Z");
  const battleDay = Date.parse(`${saturday}T00:00:00Z`);

  it("keeps the newest pairing's current once a day until its battle Saturday begins, then leaves it alone", () => {
    expect(detailsDue(thursday, undefined, match(), true)).toBe(true);
    expect(detailsDue(thursday, snapshot(iso(thursday - HOUR)), match(), true)).toBe(false);
    expect(detailsDue(thursday, snapshot(iso(thursday - SYNC_DAILY_MS)), match(), true)).toBe(true);
    expect(detailsDue(battleDay, snapshot(iso(battleDay - 3 * SYNC_DAILY_MS)), match(), true)).toBe(false);
    // Still read once when the site first sees a KvK after its battle.
    expect(detailsDue(battleDay + HOUR, undefined, match(), true)).toBe(true);
  });

  it("reads a past KvK's once, a few per look, newest first", () => {
    expect(detailsDue(thursday, snapshot("2026-01-01T00:00:00.000Z"), older(15), false)).toBe(false);
    const matches = [match(), older(18), older(17), older(16), older(15)];
    const stored = record({ matches, details: { 21: snapshot(iso(thursday - HOUR)), 17: snapshot(iso(thursday)) } });
    expect(BACKFILL_PER_LOOK).toBe(2);
    expect(detailsToRead(thursday, stored, matches).map((entry) => entry.number)).toEqual([18, 16]);
    expect(detailsToRead(thursday, null, matches).map((entry) => entry.number)).toEqual([21, 18, 17]);
  });
});

describe("what a page gets", () => {
  const stored = demoKvkRecord(1241);

  it("gives the overview every pairing and the newest snapshot only", () => {
    const overview = overviewOf(stored);
    expect(overview.matches).toBe(stored.matches);
    expect(overview.details).toBe(stored.details[8]);
    expect(overview.scores).toBe(stored.scores[8]);
    expect(overview.ranking).toBe(stored.ranks[8]);
    // The neighbours read so far that have played a KvK, lowest number first.
    expect(overview.neighbours.map((neighbour) => neighbour.kingdom)).toEqual([1239, 1244]);
    expect(overviewOf({ ...stored, details: {} }).details).toBeNull();
  });

  it("gives a KvK's page that pairing, with or without a snapshot, and nothing for an unknown number", () => {
    expect(matchViewOf(stored, 6)).toEqual({ kingdom: 1241, match: stored.matches[2], details: stored.details[6], scores: null, ranking: null, newest: false });
    expect(matchViewOf(stored, 8)).toMatchObject({ scores: stored.scores[8], ranking: stored.ranks[8], newest: true });
    expect(matchViewOf(stored, 7)?.details).toBeNull();
    expect(matchViewOf(stored, 99)).toBeNull();
  });
});

describe("matchStage", () => {
  it("follows what is decided", () => {
    expect(matchStage(match({ prep: null, castle: null }))).toBe("prep");
    expect(matchStage(match({ castle: null }))).toBe("battle");
    expect(matchStage(match())).toBe("over");
  });
});
