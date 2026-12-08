// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { readConfig, writeConfig } from "@/lib/config/app-config";
import { getSettings } from "@/lib/data";
import { readJson } from "@/lib/fetch-json";
import { createLogger, elapsedMs } from "@/lib/log";
import { MIGHTPULSE_API } from "@/lib/retro/mightpulse";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { parseAllianceBoard, parseKingdom, parsePlayerBoard, TOP_ALLIANCES, TOP_PLAYERS } from "./figures";
import { isMatchList, type KvkMatch, matchesUrl, parseMatches, tally } from "./matches";
import { parsePrepRanking, type PrepRanking, rankingPath } from "./prep-ranking";
import { type MightPulsePlan, parsePlan, parsePrepScores, type PrepScores, scoresDue } from "./prep-scores";
import { type Neighbour, neighboursToRead } from "./neighbours";
import { detailsToRead, type KvkRecord, type KvkRecordState, type MatchDetails, parseKvkRecordState, sameRecord, type Side, syncDue } from "./state";

/**
 * The KvK status sync (server only): the kingdom's pairings from kingshot.net
 * (one call), and, for the pairings whose snapshot is due (`detailsToRead`),
 * both kingdoms' numbers with their strongest players and alliances from
 * MightPulse (three calls a kingdom, the free key) and the other kingdom's own
 * pairings (one more call to kingshot.net).
 * The result is kept in app_config "kvk_record", which the page's loader
 * reads. Asked by the hourly gift-code run, it looks only when `syncDue` says
 * so. Never throws: a source that doesn't answer leaves its part as it was.
 */

const log = createLogger("kvk-record");

const TIMEOUT_MS = 20_000;

export type KvkRecordSyncResult = { status: "synced"; changed: boolean } | { status: "not_due" | "no_database" | "unavailable" };

async function getJson(url: string, headers: Record<string, string>, source: string, expected: readonly number[] = []): Promise<unknown> {
  const started = performance.now();
  try {
    const response = await fetch(url, { headers: { Accept: "application/json", ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    if (expected.includes(response.status)) return null;
    if (!response.ok) {
      log.warn(`${source} answered with an error`, { status: response.status, elapsedMs: elapsedMs(started) });
      return null;
    }
    return await readJson(response);
  } catch (error) {
    log.warn(`${source} unreachable`, { error: error instanceof Error ? error.message : String(error), elapsedMs: elapsedMs(started) });
    return null;
  }
}

const kingshot = async (kingdom: number): Promise<KvkMatch[] | null> => parseMatches(await getJson(matchesUrl(kingdom), {}, "kingshot.net"), kingdom);

async function mightPulse(path: string, expected: readonly number[] = []): Promise<unknown> {
  const key = process.env.MIGHTPULSE_API_KEY?.trim();
  return key ? getJson(`${MIGHTPULSE_API}${path}`, { "X-Api-Key": key }, "MightPulse", expected) : null;
}

/**
 * The kingdom's prep points as MightPulse has them now, or null: without the
 * paid key it answers 403, between KvKs 404, and neither is a problem. Also
 * what the page's live route calls.
 */
export async function readPrepScores(kingdom: number): Promise<PrepScores | null> {
  return parsePrepScores(await mightPulse(`/kingdoms/${kingdom}/kvk/scores`, [403, 404]), new Date().toISOString());
}

/** Which plan the site's MightPulse key is on right now, for the owner's Usage tab (one call when the owner looks). */
export async function readMightPulsePlan(): Promise<MightPulsePlan> {
  if (!process.env.MIGHTPULSE_API_KEY?.trim()) return "none";
  return parsePlan(await mightPulse("/usage"));
}

/** Who scored what in the current prep phase, both kingdoms together; null like the points without the paid key. */
async function readPrepRanking(kingdom: number, at: string): Promise<PrepRanking | null> {
  const [players, alliances] = await Promise.all([mightPulse(rankingPath(kingdom, "players"), [403, 404]), mightPulse(rankingPath(kingdom, "alliances"), [403, 404])]);
  return parsePrepRanking(players, alliances, at);
}

/**
 * The neighbours this look reads (`neighboursToRead`). A kingdom that never
 * played is stored as that, so it isn't asked every hour; one kingshot.net
 * doesn't answer for is asked again next time.
 */
async function readNeighbours(wanted: readonly number[], at: string): Promise<Record<number, Neighbour>> {
  const read: Record<number, Neighbour> = {};
  const lists = await Promise.all(wanted.map(async (kingdom) => ({ kingdom, answer: await getJson(matchesUrl(kingdom), {}, "kingshot.net") })));
  for (const { kingdom, answer } of lists) {
    if (!isMatchList(answer)) continue;
    const pairings = parseMatches(answer, kingdom) ?? [];
    read[kingdom] = { kingdom, at, tally: tally(pairings), last: pairings[0] ?? null };
  }
  return read;
}

const sideOf = async (kingdom: number): Promise<Side> => {
  const [overview, players, alliances] = await Promise.all([
    mightPulse(`/kingdoms/${kingdom}`),
    mightPulse(`/kingdoms/${kingdom}/ranks?board=personal_power&limit=${TOP_PLAYERS}`),
    mightPulse(`/kingdoms/${kingdom}/ranks?board=alliance_power&limit=${TOP_ALLIANCES}`),
  ]);
  return { figures: parseKingdom(overview), players: parsePlayerBoard(players) ?? [], alliances: parseAllianceBoard(alliances) ?? [] };
};

/** A side MightPulse told nothing about isn't a snapshot. */
const empty = (side: Side) => !side.figures && side.players.length === 0 && side.alliances.length === 0;

/**
 * The snapshots this look reads (`detailsToRead`): our kingdom once, each
 * opponent with its own pairings. The newest pairing's is left out while
 * MightPulse tells nothing about its opponent, so the next look asks again.
 */
async function readDetails(kingdom: number, wanted: readonly KvkMatch[], newest: number, at: string): Promise<Record<number, MatchDetails>> {
  if (wanted.length === 0) return {};
  const [ours, ...theirs] = await Promise.all([sideOf(kingdom), ...wanted.map(async (match) => ({ match, side: await sideOf(match.opponent), pairings: await kingshot(match.opponent) }))]);
  const read: Record<number, MatchDetails> = {};
  // Nothing about our own kingdom either: MightPulse is down, and the next look asks again.
  if (empty(ours)) return read;
  for (const { match, side, pairings } of theirs) {
    // A past opponent MightPulse knows nothing about is stored as that, or every hourly run would ask for it again.
    if (!empty(side) || match.number !== newest) read[match.number] = { at, ours, theirs: side, theirTally: pairings ? tally(pairings) : null };
  }
  return read;
}

export async function syncKvkRecord({ force = false }: { force?: boolean } = {}): Promise<KvkRecordSyncResult> {
  if (!isSupabaseAdminConfigured()) return { status: "no_database" };
  const admin = createAdminClient();
  const started = performance.now();
  let state: KvkRecordState;
  try {
    state = parseKvkRecordState(await readConfig(admin, "kvk_record"));
  } catch (error) {
    // Without the stored state nothing says when the last look was: wait for the next run instead of looking every hour.
    log.warn("Could not read the stored KvK record", { error: error instanceof Error ? error.message : String(error) });
    return { status: "unavailable" };
  }
  const now = Date.now();
  if (!force && !syncDue(now, state)) return { status: "not_due" };

  const at = new Date(now).toISOString();
  const save = async (record: KvkRecord | null) => {
    try {
      await writeConfig(admin, "kvk_record", { attemptAt: at, record } satisfies KvkRecordState);
      return true;
    } catch (error) {
      log.error("Could not store the KvK record", { error: error instanceof Error ? error.message : String(error) });
      return false;
    }
  };

  const { kingdomNumber } = await getSettings();
  const matches = await kingshot(kingdomNumber);
  if (!matches) {
    log.warn("kingshot.net gave no pairings; the KvK record stays as it was", { elapsedMs: elapsedMs(started) });
    await save(state.record);
    return { status: "unavailable" };
  }
  const previous = state.record?.kingdom === kingdomNumber ? state.record : null;
  const wanted = detailsToRead(now, previous, matches);
  const newest = matches[0];
  // The points MightPulse holds are the current pairing's: they are kept only when they name the newest pairing's opponent.
  const points = scoresDue(previous?.scores[newest.number]) ? await readPrepScores(kingdomNumber) : null;
  const mine = points && points.opponent === newest.opponent ? points : null;
  // The ranking goes with the points: read while they are, final when they are.
  const ranking = mine ? await readPrepRanking(kingdomNumber, at) : null;
  const neighbours = await readNeighbours(neighboursToRead(previous?.neighbours ?? {}, kingdomNumber, newest), at);
  const record: KvkRecord = {
    at,
    kingdom: kingdomNumber,
    matches,
    details: { ...previous?.details, ...(await readDetails(kingdomNumber, wanted, newest.number, at)) },
    scores: { ...previous?.scores, ...(mine ? { [newest.number]: mine } : {}) },
    ranks: { ...previous?.ranks, ...(ranking && ranking.opponent === newest.opponent ? { [newest.number]: ranking } : {}) },
    neighbours: { ...previous?.neighbours, ...neighbours },
  };
  const changed = !sameRecord(state.record, record);
  if (!(await save(record))) return { status: "unavailable" };
  log.info("KvK record synced", { pairings: matches.length, snapshots: wanted.length, neighbours: Object.keys(neighbours).length, changed, elapsedMs: elapsedMs(started) });
  return { status: "synced", changed };
}
