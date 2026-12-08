// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.

/**
 * MightPulse's numbers of a kingdom (pure, unit-tested; the calls are in
 * sync.ts): GET /v1/kingdoms/{kid} is the overview (totals over the kingdom's
 * leaderboards), GET /v1/kingdoms/{kid}/ranks?board=personal_power its
 * strongest players. Both come with the free key. A field with an unexpected
 * shape is left out, never guessed.
 */

export interface KingdomFigures {
  /** Governor power plus alliance power, as MightPulse adds them up. */
  power: number;
  alliancePower: number | null;
  /** Players seen on the map. */
  players: number | null;
  troopPower: number | null;
  heroPower: number | null;
  researchPower: number | null;
  kills: number | null;
  /** Governor gear and governor charms: where a kingdom's biggest spenders show. Missing in a snapshot stored before Dec 2026. */
  gearPower: number | null;
  charmPower: number | null;
}

/** The lines of the comparison, in the order shown. */
export const FIGURE_KEYS = ["power", "alliancePower", "players", "troopPower", "heroPower", "researchPower", "gearPower", "charmPower", "kills"] as const satisfies readonly (keyof KingdomFigures)[];
export type FigureKey = (typeof FIGURE_KEYS)[number];

export interface TopPlayer {
  name: string;
  /** Alliance tag, as the game writes it. */
  tag: string | null;
  power: number;
}

export interface TopAlliance {
  tag: string;
  name: string;
  power: number;
}

/** The players and alliances of the other kingdom shown on the page. */
export const TOP_PLAYERS = 10;
export const TOP_ALLIANCES = 3;

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null);
const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);

function figures(row: Record<string, unknown> | null, names: Record<FigureKey, string>): KingdomFigures | null {
  const power = whole(row?.[names.power]);
  if (!row || !power) return null;
  return {
    power,
    alliancePower: whole(row[names.alliancePower]),
    players: whole(row[names.players]),
    troopPower: whole(row[names.troopPower]),
    heroPower: whole(row[names.heroPower]),
    researchPower: whole(row[names.researchPower]),
    kills: whole(row[names.kills]),
    gearPower: whole(row[names.gearPower]),
    charmPower: whole(row[names.charmPower]),
  };
}

const MIGHTPULSE_NAMES: Record<FigureKey, string> = {
  power: "power",
  alliancePower: "alliance_power",
  players: "active_players",
  troopPower: "troop_power",
  heroPower: "hero_total",
  researchPower: "research_power",
  kills: "kills",
  gearPower: "governor_gear_power",
  charmPower: "governor_charm_power",
};
const OWN_NAMES = Object.fromEntries(FIGURE_KEYS.map((key) => [key, key])) as Record<FigureKey, string>;

/** The overview's numbers, or null when the answer isn't an overview with a power. */
export function parseKingdom(json: unknown): KingdomFigures | null {
  return figures(record(record(json)?.kingdom), MIGHTPULSE_NAMES);
}

/** The same numbers as stored in app_config (our own field names). */
export function parseStoredFigures(value: unknown): KingdomFigures | null {
  return figures(record(value), OWN_NAMES);
}

const boardRows = (json: unknown): unknown[] | null => {
  const body = record(json);
  const board = record(body?.board) ?? record(Array.isArray(body?.boards) ? body.boards[0] : null);
  return board && Array.isArray(board.rows) ? board.rows : null;
};

function players(rows: unknown[], name: string, tag: string, power: string): TopPlayer[] {
  const list: TopPlayer[] = [];
  for (const entry of rows) {
    const row = record(entry);
    const nick = text(row?.[name], 40);
    const score = whole(row?.[power]);
    if (row && nick && score) list.push({ name: nick, tag: text(row[tag], 8), power: score });
  }
  return list.slice(0, TOP_PLAYERS);
}

function alliances(rows: unknown[], tag: string, power: string): TopAlliance[] {
  const list: TopAlliance[] = [];
  for (const entry of rows) {
    const row = record(entry);
    const abbr = text(row?.[tag], 8);
    const name = text(row?.name, 60);
    const score = whole(row?.[power]);
    if (abbr && name && score) list.push({ tag: abbr, name, power: score });
  }
  return list.slice(0, TOP_ALLIANCES);
}

/** The strongest players of a power board (strongest first, as MightPulse lists them); null when it isn't a board. */
export function parsePlayerBoard(json: unknown): TopPlayer[] | null {
  const rows = boardRows(json);
  return rows ? players(rows, "nick_name", "alliance_abbr", "score") : null;
}

export function parseAllianceBoard(json: unknown): TopAlliance[] | null {
  const rows = boardRows(json);
  return rows ? alliances(rows, "abbr", "score") : null;
}

export const parseStoredPlayers = (value: unknown): TopPlayer[] => (Array.isArray(value) ? players(value, "name", "tag", "power") : []);
export const parseStoredAlliances = (value: unknown): TopAlliance[] => (Array.isArray(value) ? alliances(value, "tag", "power") : []);

/** A large number in short ("125.61B"), in the page's language. */
export function formatCompact(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 2 }).format(value);
}

/** A share of the two numbers for a comparison bar: ours as a percentage of both (50 when both are 0). */
export function shareOf(ours: number, theirs: number): number {
  const total = ours + theirs;
  return total > 0 ? Math.round((ours / total) * 100) : 50;
}

/**
 * The axes of the strength radar, in the order drawn (clockwise from the top):
 * what players compare before a KvK. Gear and charms show the big spenders,
 * research and heroes the depth, alliance power and active players the breadth.
 */
export const RADAR_KEYS = ["gearPower", "charmPower", "researchPower", "alliancePower", "players", "heroPower"] as const satisfies readonly FigureKey[];

export interface RadarAxis {
  key: FigureKey;
  /** 0–100 each: the stronger kingdom is 100, the other its share of that. */
  ours: number;
  theirs: number;
}

/**
 * Both kingdoms on the radar's axes: each axis is scaled so the higher of the
 * two is 100, which makes numbers of very different sizes (power in billions,
 * players in hundreds) comparable at a glance. An axis either kingdom has no
 * number for is left out; with fewer than three there is no shape to draw.
 */
export function radarAxes(ours: KingdomFigures, theirs: KingdomFigures): RadarAxis[] {
  const axes = RADAR_KEYS.flatMap((key) => {
    const mine = ours[key];
    const other = theirs[key];
    const top = Math.max(mine ?? 0, other ?? 0);
    return mine === null || other === null || top <= 0 ? [] : [{ key, ours: Math.round((mine / top) * 100), theirs: Math.round((other / top) * 100) }];
  });
  return axes.length >= 3 ? axes : [];
}

/** Where a value (0–100) of axis `index` of `count` sits in a square of side `size`: the first axis points up, the rest follow clockwise. */
export function radarPoint(index: number, count: number, value: number, size: number): { x: number; y: number } {
  const angle = (2 * Math.PI * index) / count - Math.PI / 2;
  const radius = (size / 2) * (value / 100);
  return { x: Math.round((size / 2 + radius * Math.cos(angle)) * 10) / 10, y: Math.round((size / 2 + radius * Math.sin(angle)) * 10) / 10 };
}
