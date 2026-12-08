// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { KvkMatch, KvkTally } from "./matches";

/**
 * The kingdoms next to ours, and how they are doing (pure, unit-tested): the
 * few closest by number, each with its own KvK record and its newest pairing,
 * from kingshot.net's list for that kingdom (one call a kingdom). There are
 * thousands of kingdoms and kingshot.net answers for one at a time, so "other
 * kingdoms" are the neighbours, not all of them.
 */

export interface Neighbour {
  kingdom: number;
  /** When it was read (ISO). */
  at: string;
  /** Their KvK record. */
  tally: KvkTally;
  /** Their newest pairing, seen from their side (`opponent` is whom they met, `prep: "won"` that they won it); null for a kingdom without a KvK. */
  last: KvkMatch | null;
}

/** How many kingdoms below and above ours are shown: ten in all. */
export const NEIGHBOURS_EACH_SIDE = 5;
/** Kingdoms read per look, so a first fill is a few calls an hour. */
export const NEIGHBOURS_PER_LOOK = 3;
/** The castle battle ends at 17:00 UTC; a season's results are listed after it. */
const RESULTS_HOUR = 17;

const seasonEnd = (match: KvkMatch) => Date.parse(`${match.date}T00:00:00Z`) + RESULTS_HOUR * 3_600_000;

/** The kingdoms closest to ours by number, lowest first, ours left out; fewer below for the first kingdoms. */
export function neighbourKingdoms(kingdom: number): number[] {
  const numbers: number[] = [];
  for (let number = kingdom - NEIGHBOURS_EACH_SIDE; number <= kingdom + NEIGHBOURS_EACH_SIDE; number++) if (number >= 1 && number !== kingdom) numbers.push(number);
  return numbers;
}

/**
 * Whether a kingdom should be read now: once when nothing is stored, and once
 * more after each season, as soon as our own castle result of that season is
 * listed (kingshot.net fills in a season's results together).
 */
export function neighbourDue(stored: Neighbour | undefined, newest: KvkMatch): boolean {
  if (!stored) return true;
  return Boolean(newest.castle) && Date.parse(stored.at) < seasonEnd(newest);
}

/** The kingdoms this look reads. */
export function neighboursToRead(stored: Readonly<Record<number, Neighbour>>, kingdom: number, newest: KvkMatch): number[] {
  return neighbourKingdoms(kingdom)
    .filter((number) => neighbourDue(stored[number], newest))
    .slice(0, NEIGHBOURS_PER_LOOK);
}

/** The neighbours to show, lowest number first: those read so far that have played a KvK. */
export function neighboursOf(stored: Readonly<Record<number, Neighbour>>, kingdom: number): Neighbour[] {
  return neighbourKingdoms(kingdom).flatMap((number) => (stored[number]?.last ? [stored[number]] : []));
}

/** Our own KvKs against a kingdom, newest first: a neighbour may be one we met. */
export const meetingsWith = (matches: readonly KvkMatch[], kingdom: number): KvkMatch[] => matches.filter((match) => match.opponent === kingdom);
