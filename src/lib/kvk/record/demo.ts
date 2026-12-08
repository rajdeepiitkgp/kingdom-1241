// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { type KvkRecord, parseKvkRecordState, type Side } from "./state";

/**
 * A made-up record for local review and the browser suite
 * (KVK_RECORD_STORE=memory, never on Vercel): invented kingdoms, players and
 * numbers, with every kind of result in the history.
 */
export const kvkRecordMemory = (): boolean => process.env.KVK_RECORD_STORE === "memory" && !process.env.VERCEL;

/**
 * A stored state pasted into KVK_RECORD_LOCAL (the JSON of app_config
 * "kvk_record") stands in for the database in a local review, like
 * PREP_SCHEDULE_LOCAL; never on Vercel, and the browser suite blanks it.
 */
export function localKvkRecord(): KvkRecord | null {
  const raw = process.env.VERCEL ? "" : (process.env.KVK_RECORD_LOCAL?.trim() ?? "");
  if (!raw) return null;
  try {
    return parseKvkRecordState(JSON.parse(raw)).record;
  } catch {
    return null;
  }
}

export function demoKvkRecord(kingdom: number): KvkRecord {
  const at = "2026-11-06T06:30:00.000Z";
  const ours: Side = {
    figures: { power: 125_600_000_000, alliancePower: 108_800_000_000, players: 947, troopPower: 28_900_000_000, heroPower: 5_200_000_000, researchPower: 2_700_000_000, kills: 4_020_000_000, gearPower: 1_130_000_000, charmPower: 1_280_000_000 },
    players: [
      { name: "Demo Falcon", tag: "HOM", power: 910_000_000 },
      { name: "Demo Marigold", tag: "HOM", power: 801_000_000 },
      { name: "Demo Anvil", tag: "OAK", power: 744_000_000 },
    ],
    alliances: [
      { tag: "HOM", name: "DemoHomeguard", power: 31_000_000_000 },
      { tag: "OAK", name: "DemoOakshield", power: 22_400_000_000 },
    ],
  };
  const theirs: Side = {
    figures: { power: 84_500_000_000, alliancePower: 71_700_000_000, players: 781, troopPower: 25_700_000_000, heroPower: 4_770_000_000, researchPower: 2_210_000_000, kills: 3_610_000_000, gearPower: 1_390_000_000, charmPower: 1_020_000_000 },
    players: [
      { name: "Demo Ironhand", tag: "DM1", power: 840_000_000 },
      { name: "Demo Nightowl", tag: "DM2", power: 775_000_000 },
      { name: "Demo Sparrow", tag: "DM1", power: 767_000_000 },
      { name: "Demo Juniper", tag: null, power: 655_000_000 },
    ],
    alliances: [
      { tag: "DM1", name: "DemoUnity", power: 26_000_000_000 },
      { tag: "DM2", name: "DemoVanguard", power: 24_800_000_000 },
      { tag: "DM3", name: "DemoHarvest", power: 11_300_000_000 },
    ],
  };
  return {
    at: "2026-11-08T06:30:00.000Z",
    kingdom,
    matches: [
      { number: 8, date: "2026-11-07", opponent: 9901, prep: "won", castle: "lost", attacked: true, captured: false },
      { number: 7, date: "2026-10-10", opponent: 9902, prep: "lost", castle: "won", attacked: false, captured: false },
      { number: 6, date: "2026-09-12", opponent: 9903, prep: "won", castle: "won", attacked: true, captured: true },
      { number: 5, date: "2026-08-15", opponent: 9904, prep: "lost", castle: "lost", attacked: false, captured: true },
      { number: 4, date: "2026-07-18", opponent: kingdom + 3, prep: "won", castle: "won", attacked: true, captured: true },
    ],
    // What MightPulse's paid key adds: KvK #8 has its prep points, the others have none.
    scores: {
      8: {
        opponent: 9901,
        ours: 6_140_000_000,
        theirs: 5_020_000_000,
        at,
        days: [
          { day: 1, ours: 1_420_000_000, theirs: 1_310_000_000, status: "ended", startsAt: null },
          { day: 2, ours: 1_050_000_000, theirs: 940_000_000, status: "ended", startsAt: null },
          { day: 3, ours: 890_000_000, theirs: 960_000_000, status: "ended", startsAt: null },
          { day: 4, ours: 1_760_000_000, theirs: 1_120_000_000, status: "ended", startsAt: null },
          { day: 5, ours: 1_020_000_000, theirs: 690_000_000, status: "ended", startsAt: null },
        ],
      },
    },
    // The paid key's other part: who scored what in KvK #8, both kingdoms in one list.
    ranks: {
      8: {
        opponent: 9901,
        at,
        players: [
          { name: "Demo Falcon", tag: "HOM", kingdom, score: 412_000_000 },
          { name: "Demo Ironhand", tag: "DM1", kingdom: 9901, score: 388_000_000 },
          { name: "Demo Marigold", tag: "HOM", kingdom, score: 301_000_000 },
          { name: "Demo Anvil", tag: "OAK", kingdom, score: 254_000_000 },
          { name: "Demo Nightowl", tag: "DM2", kingdom: 9901, score: 190_000_000 },
          { name: "Demo Juniper", tag: null, kingdom: 9901, score: 87_000_000 },
        ],
        alliances: [
          { tag: "HOM", name: "DemoHomeguard", kingdom, score: 2_900_000_000 },
          { tag: "DM1", name: "DemoUnity", kingdom: 9901, score: 2_300_000_000 },
          { tag: "OAK", name: "DemoOakshield", kingdom, score: 1_700_000_000 },
        ],
      },
    },
    // Three of the ten neighbours, as they stand now: one we met (KvK #4), one that never played, the rest still to be read.
    neighbours: {
      [kingdom - 2]: { kingdom: kingdom - 2, at, tally: { played: 8, prepWon: 5, prepLost: 3, castleWon: 2, castleLost: 6 }, last: { number: 8, date: "2026-11-07", opponent: 9907, prep: "won", castle: "lost", attacked: true, captured: false } },
      [kingdom + 1]: { kingdom: kingdom + 1, at, tally: { played: 0, prepWon: 0, prepLost: 0, castleWon: 0, castleLost: 0 }, last: null },
      [kingdom + 3]: { kingdom: kingdom + 3, at, tally: { played: 9, prepWon: 3, prepLost: 6, castleWon: 6, castleLost: 3 }, last: { number: 8, date: "2026-11-07", opponent: 9908, prep: "lost", castle: "won", attacked: false, captured: false } },
    },
    // KvK #7 has no snapshot: its page shows the result alone.
    details: {
      8: { at, ours, theirs, theirTally: { played: 9, prepWon: 3, prepLost: 6, castleWon: 6, castleLost: 3 } },
      6: { at: "2026-11-08T06:30:00.000Z", ours, theirs: { ...theirs, players: [], alliances: [] }, theirTally: null },
    },
  };
}
