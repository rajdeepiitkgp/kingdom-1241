// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.

/**
 * Who scored what in a prep phase (pure, unit-tested, safe for the browser):
 * MightPulse's GET /v1/kingdoms/{kid}/kvk/ranks?scope=pair lists the players,
 * and with `type=alliances` the alliances, of both kingdoms of the pairing by
 * their prep points. Like the prep points it comes with the paid key only.
 * A player is kept by name, alliance tag, kingdom and points: never an id,
 * a picture or their power.
 */

export interface RankedPlayer {
  name: string;
  /** Alliance tag, as the game writes it. */
  tag: string | null;
  kingdom: number;
  score: number;
}

export interface RankedAlliance {
  tag: string;
  name: string;
  kingdom: number;
  score: number;
}

/** Both lists in the order of the points, over both kingdoms. */
export interface PrepRanking {
  /** The other kingdom of the pairing these belong to. */
  opponent: number;
  /** When they were read (ISO). */
  at: string;
  players: RankedPlayer[];
  alliances: RankedAlliance[];
}

/** MightPulse's most per call, and what the site keeps. */
export const RANKING_ROWS = 100;
/** Rows of a list shown before "Show all". */
export const RANKING_FIRST = 20;

export const rankingPath = (kingdom: number, type: "players" | "alliances") => `/kingdoms/${kingdom}/kvk/ranks?scope=pair&type=${type}&limit=${RANKING_ROWS}`;

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null);
const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);
const iso = (value: unknown) => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? new Date(Date.parse(value)).toISOString() : null);
const byScore = <Row extends { score: number }>(rows: Row[]) => rows.sort((a, b) => b.score - a.score).slice(0, RANKING_ROWS);

function players(value: unknown, names: { name: string; tag: string; kingdom: string }): RankedPlayer[] {
  if (!Array.isArray(value)) return [];
  const list: RankedPlayer[] = [];
  for (const entry of value) {
    const row = record(entry);
    const name = text(row?.[names.name], 60);
    const kingdom = whole(row?.[names.kingdom]);
    const score = whole(row?.score);
    if (row && name && kingdom && score !== null) list.push({ name, tag: text(row[names.tag], 12), kingdom, score });
  }
  return byScore(list);
}

function alliances(value: unknown, names: { tag: string; kingdom: string }): RankedAlliance[] {
  if (!Array.isArray(value)) return [];
  const list: RankedAlliance[] = [];
  for (const entry of value) {
    const row = record(entry);
    const tag = text(row?.[names.tag], 12);
    const kingdom = whole(row?.[names.kingdom]);
    const score = whole(row?.score);
    if (row && tag && kingdom && score !== null) list.push({ tag, name: text(row.name, 60) ?? tag, kingdom, score });
  }
  return byScore(list);
}

/**
 * MightPulse's two answers as one ranking read at `at`; null when neither is
 * a pairing's list (a refusal, no KvK) or no player is on it.
 */
export function parsePrepRanking(playersJson: unknown, alliancesJson: unknown, at: string): PrepRanking | null {
  const body = record(playersJson);
  const opponent = whole(body?.opponent);
  if (!body || body.ok === false || !opponent) return null;
  const ranked = players(body.rows, { name: "nick_name", tag: "alliance_abbr", kingdom: "kid" });
  if (ranked.length === 0) return null;
  const other = record(alliancesJson);
  return { opponent, at, players: ranked, alliances: other && other.ok !== false && whole(other.opponent) === opponent ? alliances(other.rows, { tag: "abbr", kingdom: "kid" }) : [] };
}

/** The same as stored in app_config (our field names). */
export function parseStoredRanking(value: unknown): PrepRanking | null {
  const row = record(value);
  const opponent = whole(row?.opponent);
  const at = iso(row?.at);
  if (!row || !opponent || !at) return null;
  const ranked = players(row.players, { name: "name", tag: "tag", kingdom: "kingdom" });
  return ranked.length > 0 ? { opponent, at, players: ranked, alliances: alliances(row.alliances, { tag: "tag", kingdom: "kingdom" }) } : null;
}
