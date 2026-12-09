// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { TroopType } from "@/lib/data/types";
import { battleMinutes, STANDARD_BATTLE } from "@/lib/kvk/battle-window";
import { DAY, MINUTE } from "@/lib/time";

/**
 * The joiner survey (pure, unit-tested): before a battle the council asks who
 * can join rallies, when, with which troops and which joiner heroes. One
 * survey per battle plan, a fresh one each time (players move between
 * kingdoms and their troops grow); what a player answers is self-declared.
 *
 * - **Hours**: the battle from its start to its end in one-hour steps; a
 *   player ticks the hours they can play. An hour is stored as its start in
 *   minutes after 00:00 UTC of the battle's day, so an answer keeps meaning
 *   the same clock time when the council moves the battle's start.
 * - **Troops**: per troop type the tier (below T10, T10, T11) and, apart from
 *   it, the Truegold level (below TG5, TG5 … TG8).
 * - **Heroes**: the council lists the joiner heroes it wants per battle; a
 *   player ticks the ones they have with the top-right (expedition) skill at
 *   level 5, which is what makes a hero count for a joiner.
 */

export const TROOP_TYPES = ["infantry", "cavalry", "archers"] as const satisfies readonly TroopType[];

/** Troop tier: below T10, T10 or T11. */
export const TIERS = ["below", "t10", "t11"] as const;
export type Tier = (typeof TIERS)[number];

/** Truegold level; 0 stands for "below TG5". */
export const TG_LEVELS = [0, 5, 6, 7, 8] as const;
export type TgLevel = (typeof TG_LEVELS)[number];

export interface TroopAnswer {
  tier: Tier;
  tg: TgLevel;
}
export type Troops = Record<TroopType, TroopAnswer>;

/** The ids of the listed heroes the player has with the top-right skill at level 5. */
export type HeroAnswers = string[];

export const NOTE_MAX = 500;
/** Heroes the council can ask about in one survey. */
export const MAX_SURVEY_HEROES = 12;
/** Answers one battle's survey takes. */
export const MAX_RESPONSES_PER_PLAN = 600;
/** Hours a battle is cut into at most (a plan with a wrong end time never draws a wall of buttons). */
export const MAX_SLOTS = 12;

export const isTier = (value: unknown): value is Tier => TIERS.includes(value as Tier);
export const isTgLevel = (value: unknown): value is TgLevel => TG_LEVELS.includes(value as TgLevel);
export const tierRank = (tier: Tier): number => TIERS.indexOf(tier);

/* ───────────────────────────── the battle's hours ───────────────────────────── */

export interface HourSlot {
  /** Start, in minutes after 00:00 UTC of the battle's day: what an answer stores. */
  start: number;
  /** End, on the same scale (the last hour of a battle may be shorter). */
  end: number;
}

export interface BattleHours {
  /** 00:00 UTC of the battle's day (ms), or null while the plan has no start: the standard window then, without a date. */
  day: number | null;
  slots: HourSlot[];
}

/** The battle cut into hours, from its start to its end (the standard 12:00–17:00 UTC while the plan has no times). */
export function battleHours(battleAt: string | null, battleEndAt: string | null): BattleHours {
  const startMs = battleAt ? Date.parse(battleAt) : Number.NaN;
  const day = Number.isNaN(startMs) ? null : Math.floor(startMs / DAY) * DAY;
  const first = day === null ? STANDARD_BATTLE.startHourUtc * 60 : Math.round((startMs - day) / MINUTE);
  const last = first + battleMinutes(Number.isNaN(startMs) ? null : battleAt, battleEndAt);
  const slots: HourSlot[] = [];
  for (let start = first; start < last && slots.length < MAX_SLOTS; start += 60) slots.push({ start, end: Math.min(start + 60, last) });
  return { day, slots };
}

const clock = (minutes: number): string => {
  const inDay = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(inDay / 60)).padStart(2, "0")}:${String(inDay % 60).padStart(2, "0")}`;
};

/** "12:00–13:00", UTC. */
export const slotLabel = (slot: HourSlot): string => `${clock(slot.start)}–${clock(slot.end)}`;

/** The picked hours that belong to the battle as it stands, in clock order. */
export function hoursIn(hours: readonly number[], slots: readonly HourSlot[]): number[] {
  return slots.map((slot) => slot.start).filter((start) => hours.includes(start));
}

/**
 * The hours as runs of the clock: 12–13 and 13–14 read "12:00–14:00". With every hour of the battle picked the
 * answer is `whole`, which the pages write as "the whole battle".
 */
export function hourRuns(hours: readonly number[], slots: readonly HourSlot[]): { whole: boolean; runs: string[] } {
  const picked = slots.filter((slot) => hours.includes(slot.start));
  const runs: HourSlot[] = [];
  for (const slot of picked) {
    const open = runs[runs.length - 1];
    if (open && open.end === slot.start) open.end = slot.end;
    else runs.push({ ...slot });
  }
  return { whole: slots.length > 0 && picked.length === slots.length, runs: runs.map(slotLabel) };
}

/* ───────────────────────────── stored values, read tolerantly ───────────────────────────── */

export const NO_TROOPS: Troops = { infantry: { tier: "below", tg: 0 }, cavalry: { tier: "below", tg: 0 }, archers: { tier: "below", tg: 0 } };

export function parseTroops(value: unknown): Troops {
  const stored = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const troops = {} as Troops;
  for (const type of TROOP_TYPES) {
    const entry = stored[type] && typeof stored[type] === "object" ? (stored[type] as Record<string, unknown>) : {};
    troops[type] = { tier: isTier(entry.tier) ? entry.tier : "below", tg: isTgLevel(entry.tg) ? entry.tg : 0 };
  }
  return troops;
}

export function parseHours(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const hours = value.filter((entry): entry is number => Number.isInteger(entry) && entry >= 0 && entry < 3 * 1440);
  return [...new Set(hours)].sort((a, b) => a - b);
}

export function parseHeroAnswers(value: unknown): HeroAnswers {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 64))].slice(0, MAX_SURVEY_HEROES * 4);
}

/** A stored Auto-Help answer: anything but true is "no" (a row from before the column included). */
export const parseAutoHelp = (value: unknown): boolean => value === true;

/** The troops a player can send in one rally (their deployment capacity): what the game allows lies well inside these. */
export const MARCH_MIN = 1_000;
export const MARCH_MAX = 2_000_000;

/** A stored deployment capacity: a whole number in range, else null (a row from before the question, or "I can't play"). */
export const parseMarchCapacity = (value: unknown): number | null => {
  const amount = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  return typeof amount === "number" && Number.isInteger(amount) && amount >= MARCH_MIN && amount <= MARCH_MAX ? amount : null;
};

/**
 * The game's deployment capacity buff a player plans to use in the battle, in percent: none or +20 %, which lasts
 * 12 hours. Only what holds for the whole battle counts (the owner, 8 Dec 2026): the +10 % buff and a pet's
 * squad boost run out after 2 hours, and a player planned with them couldn't send their troops afterwards.
 */
export const MARCH_BUFFS = [0, 20] as const;
export type MarchBuff = (typeof MARCH_BUFFS)[number];
/** A stored or posted buff: anything but 20 is none (a row from before the question included). */
export const parseMarchBuff = (value: unknown): MarchBuff => {
  const amount = typeof value === "string" ? Number(value) : value;
  return amount === 20 ? 20 : 0;
};
/** What the player can send with the buff on: the typed capacity plus the buff's percent, rounded down. Null stays null. */
export const marchWithBuff = (capacity: number | null, buff: MarchBuff): number | null => (capacity === null ? null : Math.floor((capacity * (100 + buff)) / 100));

/**
 * A player who can also lead a rally says how many troops their rally holds in the battle, every buff counted
 * (the owner, 9 Dec 2026: there are too many buffs to ask for each, so leaders type the total). Null = not a leader.
 */
export const RALLY_MIN = 10_000;
export const RALLY_MAX = 9_999_999;
export const parseRallyCapacity = (value: unknown): number | null => {
  const amount = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  return typeof amount === "number" && Number.isInteger(amount) && amount >= RALLY_MIN && amount <= RALLY_MAX ? amount : null;
};
/** The rally capacity as typed, with or without separators: the number, null when empty, "invalid" for anything else. */
export function typedRallyCapacity(raw: string): number | null | "invalid" {
  const typed = raw.replace(/[\s,.\u00a0\u202f']/g, "");
  if (typed === "") return null;
  if (!/^\d{1,9}$/.test(typed)) return "invalid";
  return parseRallyCapacity(Number(typed)) ?? "invalid";
}

/** The field as typed, "150,000", "150 000" or "150.000": the number, null when empty, "invalid" for anything else or out of range. */
export function typedMarchCapacity(raw: string): number | null | "invalid" {
  const typed = raw.replace(/[\s,.\u00a0\u202f']/g, "");
  if (typed === "") return null;
  if (!/^\d{1,9}$/.test(typed)) return "invalid";
  return parseMarchCapacity(Number(typed)) ?? "invalid";
}

/* ───────────────────────────── the council's settings ───────────────────────────── */

export interface SurveySettings {
  /** Players with the battle plan unlocked can answer. */
  open: boolean;
  /** Ids of the catalogue heroes the survey asks about, in the catalogue's order. */
  heroes: string[];
  /** The council's note on top of the survey: Markdown in the language it was written in (no images: the page is locked), "" = none. */
  notice: string;
  /** Until when players can answer (ISO), so the council can plan from a full list; null = until the battle ends. */
  deadline: string | null;
}

/** A stored or typed moment as an ISO string, or null. */
const moment = (value: unknown): string | null => {
  const ms = typeof value === "string" && value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
};

/** Whether the council's deadline still lies ahead; a survey without one has none to pass. */
export const beforeDeadline = (settings: Pick<SurveySettings, "deadline">, now: Date): boolean => settings.deadline === null || now.getTime() < Date.parse(settings.deadline);

/** Longest note of the council on the survey page. */
export const NOTICE_MAX = 1500;

export const CLOSED_SURVEY: SurveySettings = { open: false, heroes: [], notice: "", deadline: null };

/** Per battle plan id. Stored as app_config `joiner_survey`: `{ plans: { "<plan id>": { open, heroes, notice } } }`. */
export type SurveySettingsMap = Record<string, SurveySettings>;

/** Plans whose settings are kept (the newest ones; a survey belongs to one battle). */
export const KEEP_PLANS = 8;

export function parseSurveySettings(value: unknown): SurveySettingsMap {
  const plans = value && typeof value === "object" ? (value as { plans?: unknown }).plans : null;
  if (!plans || typeof plans !== "object" || Array.isArray(plans)) return {};
  const map: SurveySettingsMap = {};
  for (const [planId, raw] of Object.entries(plans as Record<string, unknown>)) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Record<string, unknown>;
    const heroes = Array.isArray(entry.heroes) ? [...new Set(entry.heroes.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 64))].slice(0, MAX_SURVEY_HEROES) : [];
    map[planId] = { open: entry.open === true, heroes, notice: typeof entry.notice === "string" ? entry.notice.slice(0, NOTICE_MAX) : "", deadline: moment(entry.deadline) };
  }
  return map;
}

/** The stored value with one plan's settings replaced; the oldest plans beyond `KEEP_PLANS` are dropped. */
export function withPlanSettings(stored: SurveySettingsMap, planId: string, settings: SurveySettings): { plans: SurveySettingsMap } {
  const rest = Object.entries(stored).filter(([id]) => id !== planId);
  return { plans: Object.fromEntries([...rest.slice(-(KEEP_PLANS - 1)), [planId, settings]]) };
}

/* ───────────────────────────── answers and their overview ───────────────────────────── */

export interface JoinerResponse {
  id: string;
  planId: string;
  governorId: string;
  gameName: string;
  allianceTag: string | null;
  /** Name and alliance came from MightPulse. */
  verified: boolean;
  /** The player's power as MightPulse last saw it, when it said. */
  power: number | null;
  hours: number[];
  troops: Troops;
  heroes: HeroAnswers;
  /** Alliance Auto-Help (the game's Ultra Value Monthly Card): yes or no. An answer from before the question counts as no (the owner's call: no third state), and so does "I can't play", which isn't asked. */
  autoHelp: boolean;
  /** How many troops the player can send in one rally; null for an answer from before the question and for "I can't play". */
  marchCapacity: number | null;
  /** The deployment capacity buff the player plans to use, in percent (0 = none); the capacity above is without it. */
  marchBuff: MarchBuff;
  /** The player can also lead a rally: the troops their rally holds in the battle, every buff counted. Null = not a leader. */
  rallyCapacity: number | null;
  note: string;
  locale: string;
  createdAt: string;
  updatedAt: string;
}

type Counted = Pick<JoinerResponse, "hours" | "troops" | "heroes" | "allianceTag" | "autoHelp">;

/** What the filter looks at: the answer, and the name as the list shows it. */
type Listed = Counted & { name?: string };

/**
 * "I can't play in this battle": an answer stored without any hour. (An answer whose hours all fell out of a
 * moved battle still has them stored, so it never reads as this.)
 */
export const cantPlay = (response: Pick<JoinerResponse, "hours">): boolean => response.hours.length === 0;

export interface SurveySummary {
  /** Players who can play: everything below counts them only. */
  total: number;
  /** Players who answered that they can't play in this battle. */
  away: number;
  /** Per troop type, how many players have it at each tier. */
  tiers: Record<TroopType, Record<Tier, number>>;
  /** Per troop type, how many players have it at each Truegold level. */
  tg: Record<TroopType, Record<TgLevel, number>>;
  /** Players by their best troop type: the highest tier and the highest Truegold level they have in any type. */
  best: { tiers: Record<Tier, number>; tg: Record<TgLevel, number> };
  /** Players available in each hour of the battle, and in all of them. */
  hours: number[];
  wholeBattle: number;
  /** Per listed hero: players who have it with the top-right skill at level 5. */
  heroes: Record<string, number>;
  /** Players with and without Alliance Auto-Help. */
  autoHelp: { yes: number; no: number };
  /** Players per alliance, most first (ties by tag); `tag` null = no alliance or another one. Tags are case-sensitive. */
  alliances: Array<{ tag: string | null; count: number }>;
}

const tierCounts = (): Record<Tier, number> => ({ below: 0, t10: 0, t11: 0 });
const tgCounts = (): Record<TgLevel, number> => ({ 0: 0, 5: 0, 6: 0, 7: 0, 8: 0 });

export const bestTier = (troops: Troops): Tier => TIERS[Math.max(...TROOP_TYPES.map((type) => tierRank(troops[type].tier)))];
export const bestTg = (troops: Troops): TgLevel => Math.max(...TROOP_TYPES.map((type) => troops[type].tg)) as TgLevel;

export function summarise(responses: readonly Counted[], slots: readonly HourSlot[], heroIds: readonly string[]): SurveySummary {
  const playing = responses.filter((response) => !cantPlay(response));
  const summary: SurveySummary = {
    total: playing.length,
    away: responses.length - playing.length,
    tiers: { infantry: tierCounts(), cavalry: tierCounts(), archers: tierCounts() },
    tg: { infantry: tgCounts(), cavalry: tgCounts(), archers: tgCounts() },
    best: { tiers: tierCounts(), tg: tgCounts() },
    hours: slots.map(() => 0),
    wholeBattle: 0,
    heroes: Object.fromEntries(heroIds.map((id) => [id, 0])),
    autoHelp: { yes: 0, no: 0 },
    alliances: [],
  };
  const byAlliance = new Map<string | null, number>();
  for (const response of playing) {
    byAlliance.set(response.allianceTag, (byAlliance.get(response.allianceTag) ?? 0) + 1);
    for (const type of TROOP_TYPES) {
      summary.tiers[type][response.troops[type].tier] += 1;
      summary.tg[type][response.troops[type].tg] += 1;
    }
    summary.best.tiers[bestTier(response.troops)] += 1;
    summary.best.tg[bestTg(response.troops)] += 1;
    slots.forEach((slot, index) => {
      if (response.hours.includes(slot.start)) summary.hours[index] += 1;
    });
    if (slots.length > 0 && slots.every((slot) => response.hours.includes(slot.start))) summary.wholeBattle += 1;
    for (const id of heroIds) {
      if (response.heroes.includes(id)) summary.heroes[id] += 1;
    }
    summary.autoHelp[response.autoHelp ? "yes" : "no"] += 1;
  }
  summary.alliances = [...byAlliance]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || (a.tag === null ? 1 : b.tag === null ? -1 : a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
  return summary;
}

/* ───────────────────────────── the council's filter ───────────────────────────── */

export interface SurveyFilter {
  /** Start of an hour the player must be available in; `CANT_PLAY` = only players who can't play; null = any. */
  hour: number | null;
  /** The troop type the tier and Truegold limits apply to; null = the player's best type. */
  troop: TroopType | null;
  minTier: Tier;
  minTg: TgLevel;
  /** A hero the player must have ready (top-right skill at level 5); null = any. */
  hero: string | null;
  /** Alliance Auto-Help: true = players who have it, false = players who said no; null = any. */
  autoHelp: boolean | null;
  /** The player's alliance tag, exactly (tags are case-sensitive); `NO_ALLIANCE_FILTER` = players without one; null = any. */
  alliance: string | null;
  /** Part of the name, any case; "" = any. */
  name: string;
}

/** The hour filter's value for players who answered that they can't play. */
export const CANT_PLAY = -1;

/** The alliance filter's value for players without an alliance. */
export const NO_ALLIANCE_FILTER = "-";

export const NO_FILTER: SurveyFilter = { hour: null, troop: null, minTier: "below", minTg: 0, hero: null, autoHelp: null, alliance: null, name: "" };

export function matchesFilter(response: Listed, filter: SurveyFilter): boolean {
  if (filter.hour === CANT_PLAY ? !cantPlay(response) : filter.hour !== null && !response.hours.includes(filter.hour)) return false;
  if (filter.alliance !== null && (filter.alliance === NO_ALLIANCE_FILTER ? response.allianceTag !== null : response.allianceTag !== filter.alliance)) return false;
  const wanted = filter.name.trim().toLowerCase();
  if (wanted && !(response.name ?? "").toLowerCase().includes(wanted)) return false;
  const types = filter.troop ? [filter.troop] : TROOP_TYPES;
  // A player who can't play gave no troops, heroes or Auto-Help: any limit on those leaves them out.
  if (cantPlay(response)) return filter.minTier === "below" && filter.minTg === 0 && filter.troop === null && filter.hero === null && filter.autoHelp === null;
  // One troop type has to meet both limits: T11 infantry and TG8 archers don't make "T11 at TG8".
  if (!types.some((type) => tierRank(response.troops[type].tier) >= tierRank(filter.minTier) && response.troops[type].tg >= filter.minTg)) return false;
  if (filter.autoHelp !== null && response.autoHelp !== filter.autoHelp) return false;
  return filter.hero === null || response.heroes.includes(filter.hero);
}

/** When a battle's answers are deleted: this long after its start. */
export const KEEP_ANSWERS = 30 * DAY;

/* ───────────────────────────── the council's forms and export ───────────────────────────── */

/** The settings form: the open switch, the deadline, the note to players and one `hero` value per hero ticked; only heroes of the catalogue count, in its order. */
export function parseSurveyForm(fd: FormData, catalogueIds: readonly string[]): { ok: true; value: SurveySettings } | { ok: false; errors: Record<string, string> } {
  const ticked = new Set(fd.getAll("hero"));
  const heroes = catalogueIds.filter((id) => ticked.has(id));
  if (heroes.length > MAX_SURVEY_HEROES) return { ok: false, errors: { heroes: `Pick at most ${MAX_SURVEY_HEROES} heroes.` } };
  const raw = fd.get("notice");
  const notice = typeof raw === "string" ? raw.replace(/\r\n/g, "\n").trim() : "";
  if (notice.length > NOTICE_MAX) return { ok: false, errors: { notice: `Keep the note to ${NOTICE_MAX} characters (it has ${notice.length}).` } };
  // A `datetime-local` value the form labels as UTC; empty = no deadline.
  const typed = fd.get("deadline");
  const when = typeof typed === "string" ? typed.trim() : "";
  const deadline = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(when) ? moment(`${when}Z`) : null;
  if (when && !deadline) return { ok: false, errors: { deadline: "Pick a date and time, or leave it empty." } };
  return { ok: true, value: { open: fd.get("open") === "on", heroes, notice, deadline } };
}

export const TIER_NAME: Record<Tier, string> = { below: "Below T10", t10: "T10", t11: "T11" };
export const tgName = (tg: TgLevel): string => (tg === 0 ? "Below TG5" : `TG${tg}`);

/** The answers as rows of a sheet (English, for the council): one row per player, one column per hour and per hero. */
export function responseRows(responses: readonly JoinerResponse[], slots: readonly HourSlot[], heroes: ReadonlyArray<{ id: string; name: string }>): unknown[][] {
  const header = [
    "governor_id",
    "name",
    "alliance",
    "verified",
    "power",
    "can_play",
    ...slots.map((slot) => `${slotLabel(slot)} UTC`),
    ...TROOP_TYPES.flatMap((type) => [`${type}_tier`, `${type}_truegold`]),
    ...heroes.map((hero) => `${hero.name} (skill 5)`),
    "auto_help",
    "march_capacity",
    "march_buff_percent",
    "march_with_buff",
    "rally_capacity",
    "note",
    "answered_utc",
  ];
  const rows = responses.map((response) => [
    response.governorId,
    response.gameName,
    response.allianceTag ?? "",
    response.verified ? "yes" : "no",
    response.power ?? "",
    cantPlay(response) ? "no" : "yes",
    ...slots.map((slot) => (response.hours.includes(slot.start) ? "yes" : "")),
    ...TROOP_TYPES.flatMap((type) => (cantPlay(response) ? ["", ""] : [TIER_NAME[response.troops[type].tier], tgName(response.troops[type].tg)])),
    ...heroes.map((hero) => (response.heroes.includes(hero.id) ? "yes" : "")),
    cantPlay(response) ? "" : response.autoHelp ? "yes" : "no",
    response.marchCapacity ?? "",
    response.marchCapacity ? response.marchBuff : "",
    marchWithBuff(response.marchCapacity, response.marchBuff) ?? "",
    response.rallyCapacity ?? "",
    response.note,
    response.updatedAt,
  ]);
  return [header, ...rows];
}

/* ───────────────────────────── the print view ───────────────────────────── */

/** How the council's printout is shown; it travels in the URL (`?ids=show&paper=dark`). */
export interface PrintView {
  /** Governor IDs under the names. Off unless asked for: names are enough to place people. */
  ids: boolean;
  /** Dark paper (a PDF to read on a screen) instead of white. */
  darkPaper: boolean;
}

export function parsePrintView(query: Record<string, string | string[] | undefined>): PrintView {
  return { ids: query.ids === "show", darkPaper: query.paper === "dark" };
}

/** The query string of a view ("" or "?ids=show&paper=dark"), defaults left out. */
export function printViewQuery(view: PrintView): string {
  const parts = [view.ids ? "ids=show" : "", view.darkPaper ? "paper=dark" : ""].filter(Boolean);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

/** The printout's order: alliance by alliance (tags as written, players without one last), then by name. */
export function printOrder<T extends { allianceTag: string | null; gameName: string }>(responses: readonly T[]): T[] {
  const byText = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" }) || (a < b ? -1 : a > b ? 1 : 0);
  return [...responses].sort((a, b) => {
    if (a.allianceTag === null || b.allianceTag === null) return a.allianceTag === b.allianceTag ? byText(a.gameName, b.gameName) : a.allianceTag === null ? 1 : -1;
    return byText(a.allianceTag, b.allianceTag) || byText(a.gameName, b.gameName);
  });
}
