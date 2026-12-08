// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.

/**
 * kingshot.net's list of a kingdom's KvK pairings (pure, unit-tested; sync.ts
 * makes the call). A free endpoint without a key, like their gift-code list,
 * read by the site's server at most once an hour: one entry per KvK with the
 * two kingdoms, who won the prep phase, who won the castle battle, who
 * attacked and whether the castle fell. A pairing shows on the Sunday the prep
 * week begins; its winners are filled in as the phases end.
 */

export const KINGSHOT_KVK_MATCHES_URL = "https://kingshot.net/api/kvk/matches";
/** Credited on the page (the results come from there). */
export const KINGSHOT_KVK_SITE = "kingshot.net";

/** The call for every pairing of one kingdom, whichever side it is listed on. */
export function matchesUrl(kingdom: number): string {
  return `${KINGSHOT_KVK_MATCHES_URL}?kingdom_a=${kingdom}&status=all&limit=${MAX_MATCHES}`;
}

/** One KvK every four weeks: a hundred pairings are seven years. */
export const MAX_MATCHES = 100;

export type Outcome = "won" | "lost";

/** One KvK of a kingdom, from that kingdom's side. */
export interface KvkMatch {
  /** kingshot.net's number of the KvK ("KvK #21"). */
  number: number;
  /** The battle Saturday, YYYY-MM-DD (UTC). */
  date: string;
  opponent: number;
  /** null: not decided yet. */
  prep: Outcome | null;
  castle: Outcome | null;
  /** The prep winner attacks the other kingdom's castle. null while prep runs. */
  attacked: boolean | null;
  /** Whether the attacked castle fell. null until the battle is over. */
  captured: boolean | null;
}

const whole = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null);
const DATE = /^\d{4}-\d{2}-\d{2}$/u;

function outcome(winner: unknown, kingdom: number, opponent: number): Outcome | null {
  if (winner === kingdom) return "won";
  return winner === opponent ? "lost" : null;
}

/** Whether an answer is kingshot.net's list at all: an empty one is a kingdom that never played, anything else a glitch. */
export function isMatchList(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const body = value as { status?: unknown; data?: unknown };
  return body.status === "success" && Array.isArray(body.data) && body.data.length <= MAX_MATCHES;
}

/**
 * The kingdom's pairings, newest first, or null when the answer isn't the list
 * it should be or holds no pairing of this kingdom: a changed format or a
 * glitch must never read as "no history". Entries that aren't a pairing of the
 * kingdom are skipped.
 */
export function parseMatches(value: unknown, kingdom: number): KvkMatch[] | null {
  if (!isMatchList(value)) return null;
  const body = value as { data: unknown[] };
  const byNumber = new Map<number, KvkMatch>();
  for (const entry of body.data) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const number = whole(row.season_id);
    const a = whole(row.kingdom_a);
    const b = whole(row.kingdom_b);
    const date = typeof row.season_date === "string" && DATE.test(row.season_date) && !Number.isNaN(Date.parse(row.season_date)) ? row.season_date : null;
    if (!number || !a || !b || !date || a === b || (a !== kingdom && b !== kingdom) || byNumber.has(number)) continue;
    const opponent = a === kingdom ? b : a;
    const prep = outcome(row.prep_winner, kingdom, opponent);
    const castle = outcome(row.castle_winner, kingdom, opponent);
    const attacker = outcome(row.attacker, kingdom, opponent);
    // The prep winner attacks: the attacker says the same thing, and stands in while only one of the two is filled in.
    const attacked = attacker ? attacker === "won" : prep ? prep === "won" : null;
    byNumber.set(number, { number, date, opponent, prep: prep ?? attacker, castle, attacked, captured: castle && typeof row.castle_captured === "boolean" ? row.castle_captured : null });
  }
  if (byNumber.size === 0) return null;
  return [...byNumber.values()].sort((x, y) => y.date.localeCompare(x.date) || y.number - x.number);
}

/** How a kingdom's KvKs went. */
export interface KvkTally {
  /** Pairings with at least one decided phase. */
  played: number;
  prepWon: number;
  prepLost: number;
  castleWon: number;
  castleLost: number;
}

export function tally(matches: readonly KvkMatch[]): KvkTally {
  const count = (pick: (match: KvkMatch) => Outcome | null, wanted: Outcome) => matches.filter((match) => pick(match) === wanted).length;
  return {
    played: matches.filter((match) => match.prep || match.castle).length,
    prepWon: count((match) => match.prep, "won"),
    prepLost: count((match) => match.prep, "lost"),
    castleWon: count((match) => match.castle, "won"),
    castleLost: count((match) => match.castle, "lost"),
  };
}

/**
 * What happened at the castle, from the kingdom's side: it took the other
 * castle, was held off there, kept its own, or lost it. null until decided.
 */
export type CastleStory = "captured" | "heldOff" | "defended" | "fallen";

export function castleStory(match: KvkMatch): CastleStory | null {
  if (!match.castle) return null;
  // Without the attacker the winner tells nothing about whose castle it was.
  if (match.attacked === null) return null;
  if (match.attacked) return match.castle === "won" ? "captured" : "heldOff";
  return match.castle === "won" ? "defended" : "fallen";
}
