// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { roundFor } from "@/lib/kvk/prep";
import { type KingdomFigures, parseStoredAlliances, parseStoredFigures, parseStoredPlayers, type TopAlliance, type TopPlayer } from "./figures";
import type { KvkMatch, KvkTally, Outcome } from "./matches";
import { parseStoredRanking, type PrepRanking } from "./prep-ranking";
import { parseStoredScores, type PrepScores } from "./prep-scores";
import { type Neighbour, neighbourKingdoms, neighboursOf, neighboursToRead } from "./neighbours";

/**
 * What the KvK status pages show, as the sync stores it in app_config
 * "kvk_record" (pure, unit-tested): the kingdom's pairings and, per pairing,
 * a snapshot of both kingdoms (numbers, strongest players and alliances, the
 * other kingdom's own record). Read tolerantly: a part with an unexpected
 * shape is left out, and a value that holds no pairing counts as nothing
 * stored.
 */

/** One kingdom in a snapshot. */
export interface Side {
  figures: KingdomFigures | null;
  players: TopPlayer[];
  alliances: TopAlliance[];
}

/**
 * Both kingdoms as MightPulse showed them at `at`. Kept current until the
 * battle Saturday begins and left alone from then on, so a KvK keeps the
 * kingdoms as they went into it; a KvK from before the site looked is read
 * once, as the kingdoms are then.
 */
export interface MatchDetails {
  /** When it was read (ISO). */
  at: string;
  ours: Side;
  theirs: Side;
  /** The other kingdom's KvK record, the pairing with us included. */
  theirTally: KvkTally | null;
}

export interface KvkRecord {
  /** When the pairings were last read from kingshot.net (ISO). */
  at: string;
  kingdom: number;
  /** Newest first. */
  matches: KvkMatch[];
  /** By the pairing's number. */
  details: Record<number, MatchDetails>;
  /** The prep points, by the pairing's number: only for KvKs read with MightPulse's paid key. */
  scores: Record<number, PrepScores>;
  /** Who scored what in the prep phase, by the pairing's number: with the paid key only, like the points. */
  ranks: Record<number, PrepRanking>;
  /** The kingdoms next to ours, by their number. */
  neighbours: Record<number, Neighbour>;
}

/** The stored value: the record and when a sync last tried (it may have failed). */
export interface KvkRecordState {
  attemptAt: string | null;
  record: KvkRecord | null;
}

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const whole = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null);
const iso = (value: unknown) => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? new Date(Date.parse(value)).toISOString() : null);
const outcome = (value: unknown): Outcome | null => (value === "won" || value === "lost" ? value : null);
const flag = (value: unknown) => (typeof value === "boolean" ? value : null);

function storedMatches(value: unknown): KvkMatch[] {
  if (!Array.isArray(value)) return [];
  const matches: KvkMatch[] = [];
  for (const entry of value) {
    const row = record(entry);
    const number = whole(row?.number);
    const opponent = whole(row?.opponent);
    const date = typeof row?.date === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(row.date) ? row.date : null;
    if (!row || !number || !opponent || !date) continue;
    matches.push({ number, date, opponent, prep: outcome(row.prep), castle: outcome(row.castle), attacked: flag(row.attacked), captured: flag(row.captured) });
  }
  return matches;
}

function storedTally(value: unknown): KvkTally | null {
  const row = record(value);
  const numbers = [row?.played, row?.prepWon, row?.prepLost, row?.castleWon, row?.castleLost].map(whole);
  if (!row || numbers.some((number) => number === null)) return null;
  const [played, prepWon, prepLost, castleWon, castleLost] = numbers as number[];
  return { played, prepWon, prepLost, castleWon, castleLost };
}

const storedSide = (value: unknown): Side => {
  const row = record(value);
  return { figures: parseStoredFigures(row?.figures), players: parseStoredPlayers(row?.players), alliances: parseStoredAlliances(row?.alliances) };
};

function storedDetails(value: unknown, matches: readonly KvkMatch[]): Record<number, MatchDetails> {
  const rows = record(value);
  const details: Record<number, MatchDetails> = {};
  if (!rows) return details;
  for (const match of matches) {
    const row = record(rows[match.number]);
    const at = iso(row?.at);
    if (row && at) details[match.number] = { at, ours: storedSide(row.ours), theirs: storedSide(row.theirs), theirTally: storedTally(row.theirTally) };
  }
  return details;
}

function storedScores(value: unknown, matches: readonly KvkMatch[]): Record<number, PrepScores> {
  const rows = record(value);
  const scores: Record<number, PrepScores> = {};
  if (!rows) return scores;
  for (const match of matches) {
    const parsed = parseStoredScores(rows[match.number]);
    if (parsed && parsed.opponent === match.opponent) scores[match.number] = parsed;
  }
  return scores;
}

function storedRanks(value: unknown, matches: readonly KvkMatch[]): Record<number, PrepRanking> {
  const rows = record(value);
  const ranks: Record<number, PrepRanking> = {};
  if (!rows) return ranks;
  for (const match of matches) {
    const parsed = parseStoredRanking(rows[match.number]);
    if (parsed && parsed.opponent === match.opponent) ranks[match.number] = parsed;
  }
  return ranks;
}

const NO_KVK: KvkTally = { played: 0, prepWon: 0, prepLost: 0, castleWon: 0, castleLost: 0 };

function storedNeighbours(value: unknown, kingdom: number): Record<number, Neighbour> {
  const rows = record(value);
  const neighbours: Record<number, Neighbour> = {};
  if (!rows) return neighbours;
  for (const number of neighbourKingdoms(kingdom)) {
    const row = record(rows[number]);
    const at = iso(row?.at);
    if (row && at) neighbours[number] = { kingdom: number, at, tally: storedTally(row.tally) ?? NO_KVK, last: storedMatches([row.last])[0] ?? null };
  }
  return neighbours;
}

export function parseKvkRecordState(value: unknown): KvkRecordState {
  const row = record(value);
  const stored = record(row?.record);
  const at = iso(stored?.at);
  const kingdom = whole(stored?.kingdom);
  const matches = storedMatches(stored?.matches);
  return {
    attemptAt: iso(row?.attemptAt),
    record: stored && at && kingdom && matches.length > 0 ? { at, kingdom, matches, details: storedDetails(stored.details, matches), scores: storedScores(stored.scores, matches), ranks: storedRanks(stored.ranks, matches), neighbours: storedNeighbours(stored.neighbours, kingdom) } : null,
  };
}

/** The same content, whenever it was read: the pages are only rebuilt when this says false. */
export function sameRecord(a: KvkRecord | null, b: KvkRecord | null): boolean {
  if (!a || !b) return a === b;
  return JSON.stringify({ ...a, at: "" }) === JSON.stringify({ ...b, at: "" });
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** The hourly run asks; two looks are never closer than this. */
export const SYNC_GAP_MS = 50 * MINUTE;
/** Outside the hours when news is expected, one look a day. */
export const SYNC_DAILY_MS = 20 * HOUR;
/** The castle battle ends at 17:00 UTC; kingshot.net has had the result within a few hours. */
const BATTLE_END_HOUR = 17;
/** Past KvKs without a snapshot that one look reads (each is five calls), so the first fill spreads over a few hours. */
export const BACKFILL_PER_LOOK = 2;

const saturday = (date: string) => Date.parse(`${date}T00:00:00Z`);

/**
 * Whether a pairing's snapshot should be read now: the newest pairing once a
 * day until its battle Saturday begins (on battle day the players sit in the
 * battle alliances, and afterwards the numbers drift away from the KvK), any
 * pairing once when it has none.
 */
export function detailsDue(now: number, stored: MatchDetails | undefined, match: KvkMatch, newest: boolean): boolean {
  if (!stored) return true;
  if (!newest || now >= saturday(match.date)) return false;
  return now - Date.parse(stored.at) >= SYNC_DAILY_MS;
}

/** The pairings whose snapshot this look reads: the newest when due, then the newest ones still without any. */
export function detailsToRead(now: number, previous: KvkRecord | null, matches: readonly KvkMatch[]): KvkMatch[] {
  const stored = previous?.details ?? {};
  const [newest, ...older] = matches;
  const missing = older.filter((match) => !stored[match.number]).slice(0, BACKFILL_PER_LOOK);
  return [...(detailsDue(now, stored[newest.number], newest, true) ? [newest] : []), ...missing];
}

/**
 * Whether the hourly run should look now. Once a day; and every hour while
 * something is awaited: past KvKs still without a snapshot, a neighbour
 * still to be read (`neighboursToRead`), the result of a castle battle from its
 * end on, and a prep week's pairing from its Sunday on.
 * A look that failed is tried again the next hour.
 */
export function syncDue(now: number, state: KvkRecordState): boolean {
  const attempt = state.attemptAt ? Date.parse(state.attemptAt) : null;
  if (attempt !== null && now - attempt < SYNC_GAP_MS) return false;
  const stored = state.record;
  if (!stored) return true;
  if (now - Date.parse(stored.at) >= SYNC_DAILY_MS) return true;
  if (stored.matches.some((match) => !stored.details[match.number])) return true;
  const newest = stored.matches[0];
  if (neighboursToRead(stored.neighbours, stored.kingdom, newest).length > 0) return true;
  if (!newest.castle && now >= saturday(newest.date) + BATTLE_END_HOUR * HOUR) return true;
  const round = roundFor(new Date(now));
  const roundSaturday = round.battleAt.toISOString().slice(0, 10);
  return now >= round.start.getTime() && !stored.matches.some((match) => match.date === roundSaturday);
}

/** Where a pairing stands, from what is decided (no clock: the page is cached). */
export type MatchStage = "prep" | "battle" | "over";

export function matchStage(match: KvkMatch): MatchStage {
  if (match.castle) return "over";
  return match.prep ? "battle" : "prep";
}

/** What the overview page needs: the pairings and the newest one's snapshot. */
export interface KvkOverview {
  at: string;
  kingdom: number;
  matches: KvkMatch[];
  details: MatchDetails | null;
  scores: PrepScores | null;
  /** The newest pairing's prep ranking. */
  ranking: PrepRanking | null;
  /** The kingdoms next to ours that have played a KvK, lowest number first. */
  neighbours: Neighbour[];
}

export function overviewOf(stored: KvkRecord): KvkOverview {
  const newest = stored.matches[0].number;
  return {
    at: stored.at,
    kingdom: stored.kingdom,
    matches: stored.matches,
    details: stored.details[newest] ?? null,
    scores: stored.scores[newest] ?? null,
    ranking: stored.ranks[newest] ?? null,
    neighbours: neighboursOf(stored.neighbours, stored.kingdom),
  };
}

/** What one KvK's page needs. */
export interface KvkMatchView {
  kingdom: number;
  match: KvkMatch;
  details: MatchDetails | null;
  scores: PrepScores | null;
  ranking: PrepRanking | null;
  /** The newest pairing: only its points can still change. */
  newest: boolean;
}

export function matchViewOf(stored: KvkRecord, number: number): KvkMatchView | null {
  const match = stored.matches.find((candidate) => candidate.number === number);
  return match ? { kingdom: stored.kingdom, match, details: stored.details[number] ?? null, scores: stored.scores[number] ?? null, ranking: stored.ranks[number] ?? null, newest: match === stored.matches[0] } : null;
}

/**
 * Whether a snapshot was read after its KvK's battle day had begun: the site
 * first saw that KvK later (every KvK from before the page existed), so it
 * shows both kingdoms as they were when read, players who moved since
 * included, not as they fought. MightPulse keeps no history to read instead.
 */
export function readAfterBattle(details: Pick<MatchDetails, "at">, match: Pick<KvkMatch, "date">): boolean {
  return Date.parse(details.at) >= Date.parse(`${match.date}T00:00:00Z`);
}
