// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.

/**
 * The prep points of a KvK (pure, unit-tested; no server code, so the page's
 * live block may import it): MightPulse's GET /v1/kingdoms/{kid}/kvk/scores,
 * both kingdoms' totals and the five prep days, refreshed there every five
 * minutes. It answers only for a paid ("Mighty") key and with 403
 * `mighty_required` otherwise, which is the whole switch: without the
 * subscription there are no points and the block isn't drawn; points stored
 * for earlier KvKs stay.
 */

export type DayStatus = "ended" | "live" | "soon";

export interface PrepDayScore {
  /** 1–5. */
  day: number;
  ours: number;
  theirs: number;
  status: DayStatus;
  /** When the day begins (ISO), shown for a day still to come; null when MightPulse didn't say. */
  startsAt: string | null;
}

export interface PrepScores {
  /** The other kingdom, to tell which pairing the points belong to. */
  opponent: number;
  ours: number;
  theirs: number;
  days: PrepDayScore[];
  /** When they were read (ISO). */
  at: string;
}

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null);
const iso = (value: unknown) => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? new Date(Date.parse(value)).toISOString() : null);

const STATUS: Record<string, DayStatus> = { ended: "ended", "in progress": "live", "available soon": "soon" };
const statusOf = (value: unknown): DayStatus | null => (typeof value === "string" ? (STATUS[value.trim().toLowerCase()] ?? null) : null);
const isStatus = (value: unknown): value is DayStatus => value === "ended" || value === "live" || value === "soon";

function days(value: unknown, ours: string, theirs: string, status: (value: unknown) => DayStatus | null, startsAt: (row: Record<string, unknown>) => string | null): PrepDayScore[] {
  if (!Array.isArray(value)) return [];
  const list = new Map<number, PrepDayScore>();
  for (const entry of value) {
    const row = record(entry);
    const day = whole(row?.day);
    const mine = whole(row?.[ours]);
    const other = whole(row?.[theirs]);
    if (!row || !day || day > 5 || mine === null || other === null || list.has(day)) continue;
    // A status the site doesn't know counts as a day still to come: its numbers show either way.
    list.set(day, { day, ours: mine, theirs: other, status: status(row.status) ?? "soon", startsAt: startsAt(row) });
  }
  return [...list.values()].sort((a, b) => a.day - b.day);
}

/** MightPulse's answer as prep points read at `at`; null when it isn't the scores of a pairing. */
export function parsePrepScores(json: unknown, at: string): PrepScores | null {
  const body = record(json);
  const opponent = whole(body?.opponent);
  const ours = whole(body?.score);
  const theirs = whole(body?.opponent_score);
  if (!body || body.ok === false || !opponent || ours === null || theirs === null) return null;
  return { opponent, ours, theirs, days: days(body.days, "kingdom_score", "opponent_score", statusOf, (row) => (whole(row.begin_ts) ? new Date(whole(row.begin_ts)! * 1000).toISOString() : null)), at };
}

/** The same as stored in app_config, or sent by the site's own route (our field names). */
export function parseStoredScores(value: unknown): PrepScores | null {
  const row = record(value);
  const opponent = whole(row?.opponent);
  const ours = whole(row?.ours);
  const theirs = whole(row?.theirs);
  const at = iso(row?.at);
  if (!row || !opponent || ours === null || theirs === null || !at) return null;
  return { opponent, ours, theirs, days: days(row.days, "ours", "theirs", (status) => (isStatus(status) ? status : null), (day) => iso(day.startsAt)), at };
}

/** The game's own names of the five prep days. */
export const DAY_NUMERALS = ["I", "II", "III", "IV", "V"] as const;

/** Every prep day is over: the points won't change any more. */
export function scoresFinal(scores: PrepScores): boolean {
  return scores.days.length === 5 && scores.days.every((day) => day.status === "ended");
}

/** Whether a look should read the newest pairing's points: until the final ones are stored. */
export function scoresDue(stored: PrepScores | undefined): boolean {
  return !stored || !scoresFinal(stored);
}

/** How often an open page asks the site for fresh points while the prep week runs (MightPulse refreshes every five minutes). */
export const LIVE_REFRESH_MS = 5 * 60_000;
/** How long the site's route lets the CDN answer with the same points, and with "no points" for a key without the subscription. */
export const LIVE_CACHE_SECONDS = 300;
export const NO_POINTS_CACHE_SECONDS = 3600;

/**
 * Which MightPulse plan the site's key is on, for the owner's Usage tab: the
 * prep points and the prep ranking come with the paid one only. "none" is a
 * site without a key, "unknown" a question MightPulse didn't answer.
 */
export type MightPulsePlan = "paid" | "free" | "none" | "unknown";

/** MightPulse's GET /v1/usage: `mighty` says whether the key's account has the paid plan. */
export function parsePlan(json: unknown): MightPulsePlan {
  const body = record(json);
  return typeof body?.mighty === "boolean" ? (body.mighty ? "paid" : "free") : "unknown";
}
