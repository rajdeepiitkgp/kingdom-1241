// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { cantPlay, isTgLevel, isTier, KEEP_PLANS, type MarchBuff, marchWithBuff, type TgLevel, type Tier, tierRank, TROOP_TYPES, type Troops } from "./survey";

/**
 * Battle groups (pure): who joins whose rally or garrison. The council sorts
 * the players of a battle into groups, from the joiner survey's answers and
 * by hand, since some players only answer in the game chat; whoever is in no
 * group is placed on the day. Players see the groups once the council
 * publishes them, behind the battle plan's password, names and alliance tags
 * only. A player may be in several groups (a rally early, a garrison later).
 *
 * A group may carry the troop ratio the whole rally or garrison should reach,
 * and a player their own ratio to send, when the council wants each player
 * to send what they have best (T11 archers from one, TG8 infantry from
 * another) so the total comes out right. Percentages alone don't settle
 * it, since every player's march holds a different number of troops: a group
 * may also say how many troops its joiners send in all and the most one
 * player sends, and each player then gets numbers, worked out by
 * `shareTroops` or typed by hand, whose totals `troopTotals` holds against
 * the group's ratio.
 *
 * Everything of one battle is one small value (app_config `joiner_groups`,
 * per plan id), changed by reading it, applying one of the functions below
 * and writing it back only while nobody else wrote in between.
 */

export const GROUP_KINDS = ["rally", "garrison"] as const;
export type GroupKind = (typeof GROUP_KINDS)[number];
export const isGroupKind = (value: unknown): value is GroupKind => GROUP_KINDS.includes(value as GroupKind);

/** Where a rally or garrison happens: the castle or one of the turrets. A second dimension next to the kind. */
export const GROUP_PLACES = ["castle", "turret"] as const;
export type GroupPlace = (typeof GROUP_PLACES)[number];
export const isGroupPlace = (value: unknown): value is GroupPlace => GROUP_PLACES.includes(value as GroupPlace);

/** The battle alliance a group plays in on the day: [KvK] or [TMP]. */
export const GROUP_TEAMS = ["kvk", "tmp"] as const;
export type GroupTeam = (typeof GROUP_TEAMS)[number];
export const isGroupTeam = (value: unknown): value is GroupTeam => GROUP_TEAMS.includes(value as GroupTeam);
/** The tags are names, the same in every language. */
export const TEAM_TAG: Record<GroupTeam, string> = { kvk: "[KvK]", tmp: "[TMP]" };

export const MAX_GROUPS = 40;
/** Players in all groups of one battle together. */
export const MAX_GROUP_MEMBERS = 800;
export const GROUP_NAME_MAX = 60;
export const GROUP_NOTE_MAX = 160;
export const MEMBER_NAME_MAX = 40;
const TAG_MAX = 8;
/** Names typed by hand in one go. */
export const MAX_HAND_NAMES = 60;

/** Infantry, cavalry and archers in percent; the three add up to 100. */
export type TroopRatio = { infantry: number; cavalry: number; archers: number };

/** A stored ratio, or null for anything that isn't three whole percentages adding up to 100. */
export function parseRatio(value: unknown): TroopRatio | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const parts = TROOP_TYPES.map((type) => row[type]);
  if (!parts.every((part): part is number => typeof part === "number" && Number.isInteger(part) && part >= 0 && part <= 100)) return null;
  if (parts.reduce((sum, part) => sum + part, 0) !== 100) return null;
  return { infantry: parts[0], cavalry: parts[1], archers: parts[2] };
}

export const RATIO_PROBLEM = "The three numbers must be whole percentages that add up to 100, or all be left empty.";

/** Three form fields `<prefix>Infantry`, `<prefix>Cavalry`, `<prefix>Archers`: all empty is "no ratio"; an empty one next to a number counts as 0. */
export function parseRatioFields(fd: FormData, prefix: string): { ok: true; value: TroopRatio | null } | { ok: false; error: string } {
  const typed = ["Infantry", "Cavalry", "Archers"].map((name) => {
    const raw = fd.get(`${prefix}${name}`);
    return typeof raw === "string" ? raw.trim() : "";
  });
  if (typed.every((part) => part === "")) return { ok: true, value: null };
  if (!typed.every((part) => /^\d{0,3}$/.test(part))) return { ok: false, error: RATIO_PROBLEM };
  const [infantry, cavalry, archers] = typed.map((part) => (part === "" ? 0 : Number(part)));
  const value = parseRatio({ infantry, cavalry, archers });
  return value ? { ok: true, value } : { ok: false, error: RATIO_PROBLEM };
}

/** "50/40/10": infantry, cavalry, archers. */
export const ratioText = (ratio: TroopRatio): string => `${ratio.infantry}/${ratio.cavalry}/${ratio.archers}`;

/** Infantry, cavalry and archers as numbers of troops. */
export type TroopCount = { infantry: number; cavalry: number; archers: number };
/** The most one number may be: far above any rally. */
export const TROOPS_MAX = 9_999_999;

const isCount = (part: unknown): part is number => typeof part === "number" && Number.isInteger(part) && part >= 0 && part <= TROOPS_MAX;

/** Stored numbers of troops, or null for anything else and for three zeros. */
export function parseTroops(value: unknown): TroopCount | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const parts = TROOP_TYPES.map((type) => row[type]);
  if (!parts.every(isCount) || parts.every((part) => part === 0)) return null;
  return { infantry: parts[0], cavalry: parts[1], archers: parts[2] };
}

/** A stored number of troops above 0, or null. */
export const parseAmount = (value: unknown): number | null => (isCount(value) && value > 0 ? value : null);

export const TROOPS_PROBLEM = "Type whole numbers of troops, such as 120000, or leave all three empty.";
export const AMOUNT_PROBLEM = "Type a whole number of troops, such as 150000, or leave it empty.";

/** "120,000", "120 000" or "120.000" as typed: the digits, or null when it isn't a whole number in range. */
function typedAmount(raw: FormDataEntryValue | null): number | null | "bad" {
  const typed = typeof raw === "string" ? raw.replace(/[\s,.\u00a0\u202f']/g, "") : "";
  if (typed === "") return null;
  if (!/^\d{1,7}$/.test(typed)) return "bad";
  return Number(typed);
}

/** One form field holding a number of troops; empty (or 0) is "not said". */
export function parseAmountField(fd: FormData, name: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const amount = typedAmount(fd.get(name));
  if (amount === "bad") return { ok: false, error: AMOUNT_PROBLEM };
  return { ok: true, value: amount || null };
}

/** Three form fields `<prefix>Infantry`, `<prefix>Cavalry`, `<prefix>Archers` holding troops: all empty is "no numbers"; an empty one next to a number counts as 0. */
export function parseTroopFields(fd: FormData, prefix: string): { ok: true; value: TroopCount | null } | { ok: false; error: string } {
  const typed = ["Infantry", "Cavalry", "Archers"].map((name) => typedAmount(fd.get(`${prefix}${name}`)));
  if (typed.some((part) => part === "bad")) return { ok: false, error: TROOPS_PROBLEM };
  if (typed.every((part) => part === null)) return { ok: true, value: null };
  const [infantry, cavalry, archers] = typed.map((part) => (typeof part === "number" ? part : 0));
  const value = parseTroops({ infantry, cavalry, archers });
  return value ? { ok: true, value } : { ok: false, error: TROOPS_PROBLEM };
}

/** 120000 → "120,000": the same on the server and in every browser, whatever the page's language. */
export const troopsText = (amount: number): string => String(amount).replace(/\B(?=(\d{3})+$)/g, ",");
/** "120,000/0/30,000": infantry, cavalry, archers. */
export const countText = (count: TroopCount): string => TROOP_TYPES.map((type) => troopsText(count[type])).join("/");
/** "150,000" or, with a buff, "150,000 +20% = 180,000": what a player can send in one rally, for the council. */
export const marchText = (capacity: number, buff: MarchBuff): string => (buff > 0 ? `${troopsText(capacity)} +${buff}% = ${troopsText(marchWithBuff(capacity, buff) ?? capacity)}` : troopsText(capacity));
export const countSum = (count: TroopCount): number => count.infantry + count.cavalry + count.archers;

/** One of the three troop types. */
export type TroopKind = (typeof TROOP_TYPES)[number];

/** The troop types a player may send, in the order infantry, cavalry, archers; null for "all three" and for anything else. */
export function parseOnly(value: unknown): TroopKind[] | null {
  if (!Array.isArray(value)) return null;
  const kinds = TROOP_TYPES.filter((type) => value.includes(type));
  return kinds.length === 0 || kinds.length === TROOP_TYPES.length ? null : kinds;
}

/** The "troop types allowed" dropdown: "" keeps what is stored, "all" is all three, else the types with commas between. */
export function parseOnlyField(raw: FormDataEntryValue | null): { keep: true } | { keep: false; value: TroopKind[] | null } {
  if (typeof raw !== "string" || raw === "") return { keep: true };
  return { keep: false, value: parseOnly(raw.split(",")) };
}

/** Every choice of the dropdown: one type, or two. */
export const ONLY_CHOICES: TroopKind[][] = [["infantry"], ["cavalry"], ["archers"], ["infantry", "cavalry"], ["infantry", "archers"], ["cavalry", "archers"]];

export interface GroupMember {
  id: string;
  name: string;
  /** The home alliance's tag, case kept; null when unknown. */
  tag: string | null;
  /** The joiner survey answer the player came from; null for a name typed by hand. */
  responseId: string | null;
  /** What this player sends, when it differs from the group's ratio; null = like everyone. */
  send: TroopRatio | null;
  /** The troops this player sends, in numbers; they come before `send` wherever both are set. Null = none given. */
  troops: TroopCount | null;
  /** The troop types the council wants from this player (their T11 infantry and nothing else); null = all three. `shareTroops` keeps to it. */
  only: TroopKind[] | null;
  /** A reserve: stands in when a player of the group is missing or there is room left. Their numbers are what to bring then, and never count in the group's totals. */
  reserve: boolean;
  /** The troops to send once the group holds what it took (the group's defence ratio); set by Work out the numbers. */
  hold?: TroopCount;
  /** The hero (catalogue id) this player puts first in their march, so the rally has the council's joiner heroes. */
  hero?: string;
  /** The same for the defence afterwards. */
  holdHero?: string;
}

/** A copy without some keys (optional fields are stored only when set). */
function without<T extends object, K extends keyof T>(value: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) delete copy[key];
  return copy;
}

/** A rally or garrison counts the first hero of its four best joiners. */
export const HERO_SLOTS = 4;

/** The joiner heroes the council wants in every attack and in every defence: up to four each, a hero may be named more than once ("2 Chenko, 2 Amane"). */
export interface HeroNeeds {
  rally: string[];
  garrison: string[];
}

const heroId = (value: unknown): string | null => (typeof value === "string" && value.length > 0 && value.length <= 64 ? value : null);
const heroList = (value: unknown): string[] => (Array.isArray(value) ? value.map(heroId).filter((id): id is string => id !== null).slice(0, HERO_SLOTS) : []);

export function parseHeroNeeds(value: unknown): HeroNeeds | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const needs = { rally: heroList(row.rally), garrison: heroList(row.garrison) };
  return needs.rally.length + needs.garrison.length > 0 ? needs : null;
}

export interface BattleGroup {
  id: string;
  kind: GroupKind;
  /** Castle or turret; null = not said. */
  place: GroupPlace | null;
  /** The battle alliance the group plays in; null = not said. */
  team: GroupTeam | null;
  /** Usually the rally leader's name, or the building a garrison holds. Not translated: a name. */
  name: string;
  /** A short line for the group, such as when it starts. English, as the council wrote it. */
  note: string;
  /** The troop ratio the whole rally or garrison should reach; null = none given. */
  ratio: TroopRatio | null;
  /** How many troops the whole rally or garrison holds, the leader's own included; null = not said. */
  capacity: number | null;
  /** The troops that are in it before any joiner: the rally leader's own march, typed by the council (leaders aren't joiners, so the survey doesn't know). Null = none. */
  leader: TroopCount | null;
  /** The leader's own deployment capacity without a buff, as the council typed it; the leader's troops are suggested from it. Null = not said. */
  leaderMarch: number | null;
  /** The leader uses the +20% deployment capacity buff that lasts the battle. */
  leaderBuff: boolean;
  /** A rally that succeeds becomes a defence: the ratio the same players send then, for the same capacity. Null or missing = none. */
  holdRatio?: TroopRatio | null;
  /** This group's own joiner heroes, where they differ from the battle's (a side left empty follows the battle's). */
  heroNeeds?: HeroNeeds | null;
  /** The survey answer of the player who leads it, when the group was made from the survey's rally leaders: that player is never a joiner of their own group. */
  leaderId?: string;
  /** The most one player sends; null = no limit of the council's. */
  maxEach: number | null;
  /** Only troops of at least this tier count for the group ("below" = any): the top rally takes nothing under T11. */
  minTier: Tier;
  /** Only troops of at least this Truegold level count for the group (0 = any). */
  minTg: TgLevel;
  members: GroupMember[];
}

export interface PlanGroups {
  /** Players see the groups (behind the battle plan's password). */
  published: boolean;
  groups: BattleGroup[];
  /** Survey answers automatic placing leaves out: joiners who lead a rally themselves. Placing by hand still takes them. */
  skip: string[];
  /** Survey answers of players who said they can lead a rally and whom the council doesn't let lead one. */
  declined?: string[];
  /** The joiner heroes every attack and every defence should have. */
  heroes?: HeroNeeds;
  /** When the site placed the players by itself at the survey's deadline (or found nothing to place); it does so once. */
  autoAt?: string;
  /**
   * Numbers use every player's deployment capacity to the troop (163,450) where they are otherwise rounded down
   * to whole thousands (163,000): the owner, 9 Dec 2026, since a player sets the formation up beforehand and a
   * rounded number leaves part of every march unused.
   */
  exact?: boolean;
}

export const NO_GROUPS: PlanGroups = { published: false, groups: [], skip: [] };

export type GroupsMap = Record<string, PlanGroups>;

const text = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

function parseMember(value: unknown): GroupMember | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = text(row.id, 64);
  const name = text(row.name, MEMBER_NAME_MAX);
  if (!id || !name) return null;
  return { id, name, tag: text(row.tag, TAG_MAX) || null, responseId: text(row.responseId, 64) || null, send: parseRatio(row.send), troops: parseTroops(row.troops), only: parseOnly(row.only), reserve: row.reserve === true, ...(parseTroops(row.hold) ? { hold: parseTroops(row.hold)! } : {}), ...(heroId(row.hero) ? { hero: heroId(row.hero)! } : {}), ...(heroId(row.holdHero) ? { holdHero: heroId(row.holdHero)! } : {}) };
}

function parseGroup(value: unknown): BattleGroup | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = text(row.id, 64);
  const name = text(row.name, GROUP_NAME_MAX);
  if (!id || !name) return null;
  const members = Array.isArray(row.members) ? row.members.map(parseMember).filter((member): member is GroupMember => member !== null) : [];
  return { id, kind: isGroupKind(row.kind) ? row.kind : "rally", place: isGroupPlace(row.place) ? row.place : null, team: isGroupTeam(row.team) ? row.team : null, name, note: text(row.note, GROUP_NOTE_MAX), ratio: parseRatio(row.ratio), capacity: parseAmount(row.capacity), leader: parseTroops(row.leader), leaderMarch: parseAmount(row.leaderMarch), leaderBuff: row.leaderBuff === true, maxEach: parseAmount(row.maxEach), minTier: isTier(row.minTier) ? row.minTier : "below", minTg: isTgLevel(row.minTg) ? row.minTg : 0, ...(parseRatio(row.holdRatio) ? { holdRatio: parseRatio(row.holdRatio) } : {}), ...(parseHeroNeeds(row.heroNeeds) ? { heroNeeds: parseHeroNeeds(row.heroNeeds) } : {}), ...(typeof row.leaderId === "string" && row.leaderId ? { leaderId: row.leaderId } : {}), members };
}

/** The stored value, read tolerantly: anything that isn't a group or a member is left out, never an error. */
export function parseGroupsState(value: unknown): GroupsMap {
  const plans = value && typeof value === "object" ? (value as { plans?: unknown }).plans : null;
  if (!plans || typeof plans !== "object") return {};
  const out: GroupsMap = {};
  for (const [planId, entry] of Object.entries(plans as Record<string, unknown>)) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const groups = Array.isArray(row.groups) ? row.groups.map(parseGroup).filter((group): group is BattleGroup => group !== null).slice(0, MAX_GROUPS) : [];
    const skip = Array.isArray(row.skip) ? [...new Set(row.skip.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 64))].slice(0, MAX_GROUP_MEMBERS) : [];
    const declined = Array.isArray(row.declined) ? [...new Set(row.declined.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 64))].slice(0, MAX_GROUP_MEMBERS) : [];
    const autoAt = typeof row.autoAt === "string" && !Number.isNaN(Date.parse(row.autoAt)) ? row.autoAt : null;
    out[planId] = { published: row.published === true, groups, skip, ...(declined.length > 0 ? { declined } : {}), ...(autoAt ? { autoAt } : {}), ...(row.exact === true ? { exact: true } : {}), ...(parseHeroNeeds(row.heroes) ? { heroes: parseHeroNeeds(row.heroes)! } : {}) };
  }
  return out;
}

/** The value to store with one plan's groups replaced; the newest plans are kept, like the survey's settings. */
export function withPlanGroups(stored: GroupsMap, planId: string, groups: PlanGroups, keep = KEEP_PLANS): { plans: GroupsMap } {
  const rest = Object.entries(stored).filter(([id]) => id !== planId);
  return { plans: Object.fromEntries([...rest.slice(-(keep - 1)), [planId, groups]]) };
}

/** The stored groups of the plans in `gone` (battles long over, plans that were deleted); null when none is stored. */
export function withoutPlans(stored: GroupsMap, gone: ReadonlySet<string>): { plans: GroupsMap; removed: number } | null {
  const kept = Object.entries(stored).filter(([id]) => !gone.has(id));
  const removed = Object.keys(stored).length - kept.length;
  return removed === 0 ? null : { plans: Object.fromEntries(kept), removed };
}

export type Change = { ok: true; value: PlanGroups } | { ok: false; error: string };
const no = (error: string): Change => ({ ok: false, error });
const yes = (value: PlanGroups): Change => ({ ok: true, value });

export const GROUP_GONE = "That group is no longer there. Reload the page.";
export const MEMBER_GONE = "That player is no longer in a group. Reload the page.";

export const memberCount = (plan: PlanGroups): number => plan.groups.reduce((sum, group) => sum + group.members.length, 0);

export interface GroupInput {
  kind: GroupKind;
  place: GroupPlace | null;
  team: GroupTeam | null;
  name: string;
  note: string;
  ratio: TroopRatio | null;
  capacity: number | null;
  leader: TroopCount | null;
  leaderMarch: number | null;
  leaderBuff: boolean;
  maxEach: number | null;
  minTier: Tier;
  minTg: TgLevel;
  /** The ratio for the defence after a rally that succeeded; null = none. */
  holdRatio?: TroopRatio | null;
  /** The group's own joiner heroes; null = the battle's. */
  heroNeeds?: HeroNeeds | null;
}

/** Whether a group asks for troops of a least quality. */
export const hasMinimum = (group: Pick<BattleGroup, "minTier" | "minTg">): boolean => group.minTier !== "below" || group.minTg > 0;

/** The troop types of a player that meet a group's minimum (tier and Truegold level both); all three for a group without one. */
export function meetingTypes(troops: Troops, group: Pick<BattleGroup, "minTier" | "minTg">): TroopKind[] {
  return TROOP_TYPES.filter((type) => tierRank(troops[type].tier) >= tierRank(group.minTier) && troops[type].tg >= group.minTg);
}

/** What a leader sends when the council typed only their capacity: that many troops (with the +20% buff when ticked), split by the group's ratio. */
export function suggestedLeader(march: number, buff: boolean, ratio: TroopRatio): TroopCount {
  return neededTroops(marchWithBuff(march, buff ? 20 : 0) ?? march, ratio);
}

/**
 * The add and edit form of a group. The leader's own troops are typed, or left empty next to the leader's
 * deployment capacity and a ratio: then they are suggested (`suggestedLeader`) and can be changed by hand after.
 */
export function parseGroupForm(fd: FormData): { ok: true; value: GroupInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const kind = fd.get("kind");
  const place = fd.get("place");
  const team = fd.get("team");
  const name = typeof fd.get("name") === "string" ? String(fd.get("name")).trim() : "";
  const note = typeof fd.get("note") === "string" ? String(fd.get("note")).trim() : "";
  if (!isGroupKind(kind)) errors.kind = "Pick rally or garrison.";
  if (!name) errors.name = "Give the group a name, such as the rally leader's.";
  else if (name.length > GROUP_NAME_MAX) errors.name = `Keep the name under ${GROUP_NAME_MAX} characters.`;
  if (note.length > GROUP_NOTE_MAX) errors.note = `Keep the note under ${GROUP_NOTE_MAX} characters.`;
  const ratio = parseRatioFields(fd, "ratio");
  const hold = parseRatioFields(fd, "hold");
  if (!hold.ok) errors.hold = hold.error;
  if (!ratio.ok) errors.ratio = ratio.error;
  const capacity = parseAmountField(fd, "capacity");
  if (!capacity.ok) errors.capacity = capacity.error;
  const leaderMarch = parseAmountField(fd, "leaderMarch");
  if (!leaderMarch.ok) errors.leaderMarch = leaderMarch.error;
  const leaderBuff = fd.get("leaderBuff") === "yes";
  let leader = parseTroopFields(fd, "leader");
  if (leader.ok && !leader.value && leaderMarch.ok && leaderMarch.value && ratio.ok && ratio.value) leader = { ok: true, value: suggestedLeader(leaderMarch.value, leaderBuff, ratio.value) };
  if (!leader.ok) errors.leader = leader.error;
  else if (leader.value && capacity.ok && capacity.value !== null && countSum(leader.value) >= capacity.value) errors.leader = "The leader's own troops must be fewer than the whole rally or garrison holds.";
  const maxEach = parseAmountField(fd, "maxEach");
  if (!maxEach.ok) errors.maxEach = maxEach.error;
  if (Object.keys(errors).length > 0 || !ratio.ok || !hold.ok || !capacity.ok || !maxEach.ok || !leader.ok || !leaderMarch.ok) return { ok: false, errors };
  return {
    ok: true,
    value: { kind: kind as GroupKind, place: isGroupPlace(place) ? place : null, team: isGroupTeam(team) ? team : null, name, note, ratio: ratio.value, capacity: capacity.value, leader: leader.value, leaderMarch: leaderMarch.value, leaderBuff, maxEach: maxEach.value, minTier: isTier(fd.get("minTier")) ? (fd.get("minTier") as Tier) : "below", minTg: isTgLevel(Number(fd.get("minTg"))) ? (Number(fd.get("minTg")) as TgLevel) : 0, holdRatio: hold.value, heroNeeds: parseHeroNeeds({ rally: fd.getAll("ownRally").filter(Boolean), garrison: fd.getAll("ownGarrison").filter(Boolean) }) },
  };
}

export function addGroup(plan: PlanGroups, input: GroupInput, id: string): Change {
  if (plan.groups.length >= MAX_GROUPS) return no(`A battle takes at most ${MAX_GROUPS} groups.`);
  return yes({ ...plan, groups: [...plan.groups, { id, ...input, members: [] }] });
}

export function editGroup(plan: PlanGroups, id: string, input: GroupInput): Change {
  if (!plan.groups.some((group) => group.id === id)) return no(GROUP_GONE);
  return yes({ ...plan, groups: plan.groups.map((group) => (group.id === id ? { ...group, ...input } : group)) });
}

/** The group goes; its players are in no group again. */
export function removeGroup(plan: PlanGroups, id: string): Change {
  if (!plan.groups.some((group) => group.id === id)) return no(GROUP_GONE);
  return yes({ ...plan, groups: plan.groups.filter((group) => group.id !== id) });
}

/** One place up or down the list. At the end of the list nothing changes. */
export function moveGroup(plan: PlanGroups, id: string, direction: "up" | "down"): Change {
  const at = plan.groups.findIndex((group) => group.id === id);
  if (at < 0) return no(GROUP_GONE);
  const to = direction === "up" ? at - 1 : at + 1;
  if (to < 0 || to >= plan.groups.length) return yes(plan);
  const groups = [...plan.groups];
  [groups[at], groups[to]] = [groups[to], groups[at]];
  return yes({ ...plan, groups });
}

export type NewMember = Omit<GroupMember, "id">;

/**
 * Puts players into a group. A player may be in several groups, but once in each: a survey answer that is in
 * this group already keeps its place and takes the new "what to send". Names typed by hand are taken as they
 * come (two players may share a name).
 */
export function placeMembers(plan: PlanGroups, groupId: string, members: readonly NewMember[], makeId: () => string): Change {
  const group = plan.groups.find((entry) => entry.id === groupId);
  if (!group) return no(GROUP_GONE);
  if (members.length === 0) return no("Tick a player or type a name first.");
  if (group.leaderId && members.some((member) => member.responseId === group.leaderId)) return no(LEADS_IT);
  const again = new Map<string, NewMember>();
  const seen = new Set(group.members.map((member) => member.responseId).filter((id): id is string => id !== null));
  const fresh: NewMember[] = [];
  for (const member of members) {
    if (!member.responseId) fresh.push(member);
    else if (seen.has(member.responseId)) again.set(member.responseId, member);
    else {
      seen.add(member.responseId);
      fresh.push(member);
    }
  }
  const kept = group.members.map((member) => (member.responseId && again.has(member.responseId) ? { ...member, send: again.get(member.responseId)!.send, only: again.get(member.responseId)!.only } : member));
  const next = { ...plan, groups: plan.groups.map((entry) => (entry.id === groupId ? { ...entry, members: [...kept, ...fresh.map((member) => ({ ...member, id: makeId() }))] } : entry)) };
  if (memberCount(next) > MAX_GROUP_MEMBERS) return no(`The groups of one battle hold at most ${MAX_GROUP_MEMBERS} places.`);
  return yes(next);
}

export function removeMember(plan: PlanGroups, memberId: string): Change {
  if (!plan.groups.some((group) => group.members.some((member) => member.id === memberId))) return no(MEMBER_GONE);
  return yes({ ...plan, groups: plan.groups.map((group) => ({ ...group, members: group.members.filter((member) => member.id !== memberId) })) });
}

export const ALREADY_THERE = "That player is in that group already.";
/** One player can't lead a rally and join it at the same time (they may join others). */
export const LEADS_IT = "That player leads this group, so they can't join it as well. Untick them, or pick another group.";

/** One place of a player changes group and goes to the end of the new one (their places in other groups stay). */
export function moveMember(plan: PlanGroups, memberId: string, groupId: string): Change {
  const member = plan.groups.flatMap((group) => group.members).find((entry) => entry.id === memberId);
  if (!member) return no(MEMBER_GONE);
  const target = plan.groups.find((group) => group.id === groupId);
  if (!target) return no(GROUP_GONE);
  if (member.responseId && target.members.some((entry) => entry.id !== memberId && entry.responseId === member.responseId)) return no(ALREADY_THERE);
  if (member.responseId && target.leaderId === member.responseId) return no(LEADS_IT);
  return yes({
    ...plan,
    groups: plan.groups.map((group) => {
      const without = group.members.filter((entry) => entry.id !== memberId);
      return group.id === groupId ? { ...group, members: [...without, member] } : { ...group, members: without };
    }),
  });
}

/** What one player sends in one group; null = like everyone in the group. */
export function setMemberSend(plan: PlanGroups, memberId: string, send: TroopRatio | null): Change {
  if (!plan.groups.some((group) => group.members.some((member) => member.id === memberId))) return no(MEMBER_GONE);
  return yes({ ...plan, groups: plan.groups.map((group) => ({ ...group, members: group.members.map((member) => (member.id === memberId ? { ...member, send } : member)) })) });
}

/** The troops one player sends in one group, in numbers; null = none given. */
export function setMemberTroops(plan: PlanGroups, memberId: string, troops: TroopCount | null): Change {
  if (!plan.groups.some((group) => group.members.some((member) => member.id === memberId))) return no(MEMBER_GONE);
  return yes({ ...plan, groups: plan.groups.map((group) => ({ ...group, members: group.members.map((member) => (member.id === memberId ? { ...member, troops } : member)) })) });
}

/** The troop types the council wants from one player in one group; null = all three. */
export function setMemberOnly(plan: PlanGroups, memberId: string, only: TroopKind[] | null): Change {
  if (!plan.groups.some((group) => group.members.some((member) => member.id === memberId))) return no(MEMBER_GONE);
  return yes({ ...plan, groups: plan.groups.map((group) => ({ ...group, members: group.members.map((member) => (member.id === memberId ? { ...member, only } : member)) })) });
}

/** Makes one place a reserve's, or a regular one again. The numbers they had as a regular player go: Work out the numbers gives a reserve theirs. */
export function setMemberReserve(plan: PlanGroups, memberId: string, reserve: boolean): Change {
  if (!plan.groups.some((group) => group.members.some((member) => member.id === memberId))) return no(MEMBER_GONE);
  return yes({ ...plan, groups: plan.groups.map((group) => ({ ...group, members: group.members.map((member) => (member.id === memberId ? { ...member, reserve, troops: reserve ? null : member.troops } : member)) })) });
}

/** How far a troop type may be off the group's ratio, in percent of the whole rally (the owner, 9 Dec 2026: the list is volatile, 2% at most). */
export const RATIO_TOLERANCE = 2;

/** Numbers are rounded down to this, so the game chat reads "37,000" and not "37,413". */
export const TROOP_STEP = 1000;

/**
 * How good a player's troops of one type are, from the survey. Tier and Truegold level are two separate scales
 * (the owner, 9 Dec 2026): the Truegold level counts first, then the tier, so the order runs TG8 T11, TG8 T10,
 * TG7 T11, TG7 T10 and so on down. Unknown (a name added by hand) is 0.
 */
export const troopQuality = (troops: Troops | undefined, type: (typeof TROOP_TYPES)[number]): number => (troops ? troops[type].tg * 10 + tierRank(troops[type].tier) + 1 : 0);

export const SHARE_NEEDS = "Give the group a troop ratio and say how many troops it holds first (Edit or remove).";

/** What the survey says about a player, as far as the numbers need it. */
export interface KnownPlayer {
  troops: Troops;
  /** The troops the player can send in one rally; null when the answer is from before the question. */
  march: number | null;
  /** The survey heroes the player ticked, and the hours they can play: for the joiner heroes. */
  heroes?: readonly string[];
  hours?: readonly number[];
}

const NO_TROOPS_YET: TroopCount = { infantry: 0, cavalry: 0, archers: 0 };

/**
 * A total split by a ratio into whole troops per type, with `already` (the leader's own) counted in: what is
 * still needed of each type so the whole comes out at the ratio. A type the leader alone overfills needs
 * nothing, and the other types share `joiners` in proportion to what they lack. The three add up to `joiners`.
 */
export function neededTroops(joiners: number, ratio: TroopRatio, already: TroopCount = NO_TROOPS_YET): TroopCount {
  const whole = joiners + countSum(already);
  const lack = TROOP_TYPES.map((type) => Math.max(0, (whole * ratio[type]) / 100 - already[type]));
  const lacking = lack.reduce((sum, amount) => sum + amount, 0);
  const need: TroopCount = { infantry: 0, cavalry: 0, archers: 0 };
  if (lacking <= 0) return { ...need, infantry: joiners };
  let given = 0;
  const lacks = TROOP_TYPES.filter((_, at) => lack[at] > 0);
  for (const type of lacks) {
    need[type] = Math.min(joiners - given, Math.round((joiners * lack[TROOP_TYPES.indexOf(type)]) / lacking));
    given += need[type];
  }
  // The last type that lacks something takes what rounding leaves.
  need[lacks[lacks.length - 1]] += joiners - given;
  return need;
}

/**
 * Works out how many troops of each type every player of a group sends, so the whole rally or garrison, the
 * leader's own troops included, comes out at its ratio. How many: a rally fills fastest with few joiners, and
 * players who aren't needed are free for another rally (the owner, 9 Dec 2026), so what the group holds less
 * the leader's troops goes to the biggest marches first, each sending all they can (the deployment capacity of
 * their survey answer, with the buff they plan to use, and never above the council's "most one player sends"),
 * until the rally is full; whoever comes after that gets no numbers and can be made a reserve or moved. Players
 * whose limit nobody knows share what is left evenly. Each is rounded down to whole thousands, unless the battle's groups are set to exact numbers (`exact`: every march to the troop). A type may go over its share by `RATIO_TOLERANCE` when players held to it have room left. Which type a player sends follows the survey: the best troops
 * of each type are taken first (the higher Truegold level, then T11 before T10), so a player with the best
 * archers sends archers and one with the best infantry sends infantry, until each type's share is full.
 * Players the survey knows nothing about fill what is left. Any numbers typed by hand before are replaced.
 * **Hour by hour** (the owner, 9 Dec 2026): players said which hours they can play, so the rally is full when
 * the players who can play an hour fill it, in every hour (`slots`: the battle's hours; without them the hours
 * the group's players named). A player sends what the emptiest of their hours still lacks, never more than they
 * can, so whoever covers an hour others are away for gets numbers too, and an hour with everyone there holds
 * more than the rally takes: the game lets in whoever comes first. A player whose hours are all full gets none.
 */
export function shareTroops(plan: PlanGroups, groupId: string, known: ReadonlyMap<string, KnownPlayer>, slots?: readonly number[]): Change {
  const group = plan.groups.find((entry) => entry.id === groupId);
  if (!group) return no(GROUP_GONE);
  const exact = plan.exact === true;
  const numbers = sharesOf(group, known, exact, slots);
  if (typeof numbers === "string") return no(numbers);
  // A rally that succeeds becomes a defence: the same players, the same capacity, the defence ratio. The leader's
  // troops follow that ratio too (from their capacity when the council gave it, else the troops typed, split anew).
  const holdLeader = group.holdRatio ? (group.leaderMarch ? suggestedLeader(group.leaderMarch, group.leaderBuff, group.holdRatio) : group.leader ? neededTroops(countSum(group.leader), group.holdRatio) : null) : null;
  const held = group.holdRatio ? sharesOf({ ...group, ratio: group.holdRatio, leader: holdLeader && group.capacity && countSum(holdLeader) < group.capacity ? holdLeader : null }, known, exact, slots) : null;
  return yes({
    ...plan,
    groups: plan.groups.map((entry) =>
      entry.id === groupId
        ? {
            ...entry,
            members: entry.members.map((before) => {
              const hold = held && typeof held !== "string" ? held.get(before.id) : null;
              return { ...without(before, "hold"), troops: numbers.get(before.id) ?? null, ...(hold ? { hold } : {}) };
            }),
          }
        : entry,
    ),
  });
}

/** Stands for "every hour" where no hour of the battle is known. */
const WHOLE_BATTLE = -1;

/** Every member's numbers for one ratio of a group (see `shareTroops`), or why there are none. */
function sharesOf(group: BattleGroup, known: ReadonlyMap<string, KnownPlayer>, exact = false, slots?: readonly number[]): Map<string, TroopCount | null> | string {
  if (!group.ratio || !group.capacity) return SHARE_NEEDS;
  // Reserves stand in for someone who is missing: the rally is filled without them, and they get their numbers after (below).
  const senders = group.members.filter((member) => !member.reserve);
  const count = senders.length;
  if (count === 0) return "Put players into the group first.";
  const answer = (member: GroupMember) => (member.responseId ? known.get(member.responseId) : undefined);
  const limits = senders.map((member) => Math.min(group.maxEach ?? TROOPS_MAX, answer(member)?.march ?? TROOPS_MAX));
  // Whole thousands for the game chat, or every march to the troop (`exact`).
  const whole = (amount: number) => (!exact && amount >= TROOP_STEP ? amount - (amount % TROOP_STEP) : amount);
  // As few joiners as possible fill the rally: the biggest marches first, each sending all they can, until it
  // is full. Players whose limit nobody knows (no survey capacity, no "most one joiner sends") share what is left.
  const room = senders.map(() => 0);
  const open = group.capacity - (group.leader ? countSum(group.leader) : 0);
  // Hour by hour: the survey's hours of each player (a name added by hand, or an answer without hours, plays
  // them all). Without any known hour the whole battle is one hour, and the rally is filled once.
  const plays = senders.map((member) => answer(member)?.hours ?? null);
  const named = slots ?? [...new Set(plays.flatMap((hours) => hours ?? []))];
  const hours = named.length > 0 ? named : [WHOLE_BATTLE];
  const there = (at: number, hour: number) => plays[at] === null || hour === WHOLE_BATTLE || plays[at].includes(hour);
  const filled = new Map(hours.map((hour) => [hour, 0]));
  // What the emptiest hour the player can play still lacks.
  const lacks = (at: number) => Math.max(0, ...hours.filter((hour) => there(at, hour)).map((hour) => open - (filled.get(hour) ?? 0)));
  const give = (at: number, amount: number) => {
    room[at] = amount;
    for (const hour of hours) if (there(at, hour)) filled.set(hour, (filled.get(hour) ?? 0) + amount);
  };
  const order = limits.map((_, index) => index).sort((a, b) => limits[b] - limits[a] || a - b);
  for (const at of order.filter((index) => limits[index] < TROOPS_MAX)) give(at, whole(Math.floor(Math.min(limits[at], lacks(at)))));
  let waiting = order.filter((index) => limits[index] >= TROOPS_MAX).length;
  for (const at of order.filter((index) => limits[index] >= TROOPS_MAX)) {
    give(at, whole(Math.floor(lacks(at) / waiting)));
    waiting -= 1;
  }
  const total = room.reduce((sum, amount) => sum + amount, 0);
  if (total < 1) return "That is less than one troop. Check the group's numbers.";
  const left = neededTroops(total, group.ratio, group.leader ?? NO_TROOPS_YET);
  const sends: TroopCount[] = senders.map(() => ({ infantry: 0, cavalry: 0, archers: 0 }));
  // A group with a minimum takes from a survey player only the troop types that meet it (a name typed by hand is the council's own call).
  const allowed = senders.map((member): readonly TroopKind[] => {
    const types = member.only ?? TROOP_TYPES;
    const troops = answer(member)?.troops;
    return troops && hasMinimum(group) ? types.filter((type) => meetingTypes(troops, group).includes(type)) : types;
  });
  const pairs = senders.flatMap((member, at) => allowed[at].map((type) => ({ at, type, quality: troopQuality(answer(member)?.troops, type) })));
  // Players held to fewer troop types first, or the others would take their type's share; then the best troops;
  // among equals the list's order, so the result is the same on every run.
  pairs.sort((a, b) => allowed[a.at].length - allowed[b.at].length || b.quality - a.quality || a.at - b.at);
  for (const { at, type } of pairs) {
    const amount = Math.min(room[at], left[type]);
    if (amount <= 0) continue;
    sends[at][type] += amount;
    room[at] -= amount;
    left[type] -= amount;
  }
  // Players held to troop types that are full have room left: each type may go over by the tolerance, so they
  // send more of what the council wants from them while the rally stays close to its ratio.
  const slack = Math.floor(((total + (group.leader ? countSum(group.leader) : 0)) * RATIO_TOLERANCE) / 100);
  const over: TroopCount = { infantry: slack, cavalry: slack, archers: slack };
  for (const { at, type } of pairs) {
    const fits = Math.min(room[at], over[type]);
    const amount = exact ? fits : fits >= TROOP_STEP ? fits - (fits % TROOP_STEP) : 0;
    if (amount <= 0) continue;
    sends[at][type] += amount;
    room[at] -= amount;
    over[type] -= amount;
  }
  // Whoever still has room sends less (or nothing): the totals show the gap.
  const numbers = new Map(senders.map((member, at) => [member.id, countSum(sends[at]) > 0 ? sends[at] : null]));
  // A reserve is told what to bring when they step in: as much as the biggest regular player sends (never more
  // than they can), split by the group's ratio over the troop types they may send.
  const biggest = Math.max(0, ...sends.map(countSum));
  for (const member of group.members) {
    if (!member.reserve) continue;
    const march = Math.min(group.maxEach ?? TROOPS_MAX, answer(member)?.march ?? TROOPS_MAX);
    const amount = whole(Math.min(march, biggest));
    const troops = answer(member)?.troops;
    const types = (member.only ?? TROOP_TYPES).filter((type) => !troops || !hasMinimum(group) || meetingTypes(troops, group).includes(type));
    const asked = types.filter((type) => group.ratio![type] > 0);
    const share = asked.length > 0 ? asked : types;
    const weight = (type: TroopKind) => (asked.length > 0 ? group.ratio![type] : 1);
    const weights = share.reduce((sum, type) => sum + weight(type), 0);
    if (amount <= 0 || share.length === 0) {
      numbers.set(member.id, null);
      continue;
    }
    const count: TroopCount = { infantry: 0, cavalry: 0, archers: 0 };
    for (const type of share) count[type] = whole(Math.floor((amount * weight(type)) / weights));
    // What rounding left goes to the type the ratio asks most of.
    const most = [...share].sort((a, b) => weight(b) - weight(a))[0];
    count[most] += amount - countSum(count);
    numbers.set(member.id, count);
  }
  return numbers;
}

/** What automatic placing takes a player for whose survey answer is from before the capacity question, in a group without a "most one joiner sends". */
export const ASSUMED_MARCH = 100_000;
export const AUTO_PER_PLAYER = [1, 2, 3, 4, 5] as const;
/** In how many more groups one player may be a reserve. */
export const AUTO_RESERVE_PLACES = [0, 1, 2, 3, 4] as const;
/** What a run uses when nobody chose: one regular place and two as a reserve per player (three groups at most), twelve regular players and one reserve per group. */
export const AUTO_DEFAULTS = { perPlayer: 1, reservePlaces: 2, perGroup: 12, reserves: 1 } as const;
export const AUTO_RESERVES = [0, 1, 2, 3, 4, 5] as const;
/** The game lets 15 players into a rally or a garrison, its leader included: 14 joiners. */
export const GROUP_JOINERS = 14;
/** How many regular players automatic placing plans a group for; the rest of the 14 is room for reserves. */
export const AUTO_PER_GROUP = [8, 9, 10, 11, 12, 13, 14] as const;
/** Players one run puts into one group at most, reserves aside. */
const AUTO_GROUP_MAX = 150;
/** Marches this close count as the same size when automatic placing picks a player. */
export const AUTO_MARCH_STEP = 10_000;

/** A survey player, as far as automatic placing needs them. */
export interface AutoPlayer extends KnownPlayer {
  id: string;
  name: string;
  tag: string | null;
  /** The battle hours the player can play, as the survey stores them. */
  hours: number[];
}

export interface AutoOptions {
  /** In how many groups one player may be a regular player, the ones they are in already counted. */
  perPlayer: number;
  /** In how many more groups the player may be a reserve. */
  reservePlaces: number;
  /** Regular players a rally or garrison is planned for at most. */
  perGroup: number;
  /** Reserves added to every group; none holds more than `GROUP_JOINERS` players with them. */
  reserves: number;
  /** Take every survey player out first (names added by hand stay). */
  fresh: boolean;
  /** The battle's hours (their starts). */
  slots: readonly number[];
}

export interface AutoResult {
  /** Regular places filled by this run. */
  placed: number;
  reserves: number;
  /** Groups left alone: they don't say how many troops they hold. */
  unsized: number;
  /** Groups that are not full in at least one hour of the battle. */
  short: number;
}

/**
 * Spreads the survey's players over the groups. The groups are filled in the order of the list, so the first
 * ones (the strongest leaders) get the best troops. A group is full when, in every hour of the battle, the
 * players of it who can play that hour could fill what the leader's troops leave of its capacity; so each
 * step looks at the hour that is furthest from full and adds, of the players who can play then, the one who
 * can send the most troops (so a group needs as few joiners as possible and the others are free for more
 * rallies), among marches of the same size the one with the best troops of the type the group's ratio still
 * lacks most, then whoever can play more hours, then whoever is in fewer groups. A player may be in several groups (they join one rally at a time, and rallies
 * take turns), up to `perPlayer` as a regular player and `reservePlaces` more as a reserve. Then every group gets its reserves the same way, for the hours it is weakest
 * in. A group is planned for at most `perGroup` regular players and never holds more than 14 joiners, reserves
 * included (the game's 15 with the leader, in a rally and in a garrison alike). A group with a minimum (say
 * T11 and TG8) takes only players who have such troops of a type its ratio asks for, and holds each to those
 * types. Players on the plan's skip list are left out; players already in a group keep their place.
 */
export function autoPlace(plan: PlanGroups, players: readonly AutoPlayer[], options: AutoOptions, makeId: () => string): { ok: true; value: PlanGroups; result: AutoResult } | { ok: false; error: string } {
  if (plan.groups.length === 0) return { ok: false, error: "Add a group first." };
  if (options.slots.length === 0) return { ok: false, error: "The battle has no hours to plan for." };
  const skip = new Set(plan.skip);
  const byId = new Map(players.map((player) => [player.id, player]));
  const groups = plan.groups.map((group) => (options.fresh ? { ...group, members: group.members.filter((member) => member.responseId === null) } : group));
  // Regular places and reserve places are counted apart: a player has one main group and stands by for others.
  const places = new Map<string, number>();
  const standby = new Map<string, number>();
  for (const group of groups) for (const member of group.members) if (member.responseId) (member.reserve ? standby : places).set(member.responseId, ((member.reserve ? standby : places).get(member.responseId) ?? 0) + 1);
  const result: AutoResult = { placed: 0, reserves: 0, unsized: 0, short: 0 };
  const hoursLeft = (player: AutoPlayer) => player.hours.filter((hour) => options.slots.includes(hour)).length;

  // Two rounds over the list: every group's regular players first, then every group's reserves, so a reserve is
  // someone the regular places left over where there is one, never a player the next group needs as a regular.
  const fill = (group: BattleGroup, round: "regulars" | "reserves"): BattleGroup => {
    if (!group.capacity) {
      if (round === "regulars") result.unsized += 1;
      return group;
    }
    const most = group.maxEach ?? TROOPS_MAX;
    const limitOf = (player: AutoPlayer | undefined) => Math.min(most, player?.march ?? group.maxEach ?? ASSUMED_MARCH);
    const need = group.capacity - (group.leader ? countSum(group.leader) : 0);
    const lack = group.ratio ? neededTroops(need, group.ratio, group.leader ?? NO_TROOPS_YET) : null;
    const cover = new Map(options.slots.map((slot) => [slot, 0]));
    const members = [...group.members];
    const inside = new Set(members.map((member) => member.responseId));
    // What a regular player adds: their troops to every hour they can play (all of them for a name added by hand), and to the type the ratio lacks most.
    const count = (player: AutoPlayer | undefined, only: TroopKind[] | null): TroopKind | null => {
      const limit = limitOf(player);
      for (const slot of options.slots) if (!player || player.hours.includes(slot)) cover.set(slot, (cover.get(slot) ?? 0) + limit);
      if (!lack) return null;
      const types = only ?? TROOP_TYPES;
      const type = [...types].sort((a, b) => lack[b] - lack[a] || troopQuality(player?.troops, b) - troopQuality(player?.troops, a))[0];
      lack[type] = Math.max(0, lack[type] - limit);
      return type;
    };
    for (const member of members) if (!member.reserve) count(member.responseId ? byId.get(member.responseId) : undefined, member.only);
    // With a minimum, a player counts only with the troop types that meet it and that the group's ratio asks for.
    const usable = (player: AutoPlayer): TroopKind[] => meetingTypes(player.troops, group).filter((type) => !hasMinimum(group) || !group.ratio || group.ratio[type] > 0);
    const wanted = (): TroopKind | null => {
      if (!lack) return null;
      const type = [...TROOP_TYPES].sort((a, b) => lack[b] - lack[a])[0];
      return lack[type] > 0 ? type : null;
    };
    const best = (slot: number | null, reserve = false): AutoPlayer | null => {
      const held = reserve ? standby : places;
      const limit = reserve ? options.reservePlaces : options.perPlayer;
      const type = wanted();
      const quality = (player: AutoPlayer) => {
        const types = usable(player);
        return type && types.includes(type) ? troopQuality(player.troops, type) : Math.max(...types.map((kind) => troopQuality(player.troops, kind)));
      };
      // The fewest joiners fill a group when the biggest marches come first; marches within the same 10,000 count as equal, and the troops decide.
      const size = (player: AutoPlayer) => Math.floor(limitOf(player) / AUTO_MARCH_STEP);
      // A player joins one rally at a time, so whoever has no place yet comes before a second place for someone
      // who has one (for a reserve: whoever is in no group at all); only then the size of the march decides.
      const busy = (player: AutoPlayer) => (places.get(player.id) ?? 0) + (reserve ? (standby.get(player.id) ?? 0) : 0);
      const better = (a: AutoPlayer, b: AutoPlayer) => busy(b) - busy(a) || size(a) - size(b) || quality(a) - quality(b) || hoursLeft(a) - hoursLeft(b) || (held.get(b.id) ?? 0) - (held.get(a.id) ?? 0);
      let pick: AutoPlayer | null = null;
      for (const player of players) {
        if (skip.has(player.id) || inside.has(player.id) || player.id === group.leaderId || (held.get(player.id) ?? 0) >= limit) continue;
        if (slot === null ? hoursLeft(player) === 0 : !player.hours.includes(slot)) continue;
        if (usable(player).length === 0) continue;
        if (!pick || better(player, pick) > 0) pick = player;
      }
      return pick;
    };
    const add = (player: AutoPlayer, reserve: boolean) => {
      members.push({ id: makeId(), name: player.name, tag: player.tag, responseId: player.id, send: null, troops: null, only: parseOnly(usable(player)), reserve });
      inside.add(player.id);
      const held = reserve ? standby : places;
      held.set(player.id, (held.get(player.id) ?? 0) + 1);
    };
    const weakest = (among: readonly number[]) => [...among].sort((a, b) => (cover.get(a) ?? 0) - (cover.get(b) ?? 0) || a - b)[0];
    const stuck = new Set<number>();
    const regulars = () => members.filter((member) => !member.reserve).length;
    for (let step = 0; round === "regulars" && step < AUTO_GROUP_MAX; step += 1) {
      if (regulars() >= Math.min(options.perGroup, GROUP_JOINERS)) break;
      const open = options.slots.filter((slot) => !stuck.has(slot) && (cover.get(slot) ?? 0) < need);
      if (open.length === 0) break;
      const slot = weakest(open);
      const player = best(slot);
      if (!player) {
        stuck.add(slot);
        continue;
      }
      add(player, false);
      count(player, parseOnly(usable(player)));
      result.placed += 1;
    }
    if (round === "regulars" && options.slots.some((slot) => (cover.get(slot) ?? 0) < need)) result.short += 1;
    for (let step = 0; round === "reserves" && step < options.reserves; step += 1) {
      if (members.length >= GROUP_JOINERS) break;
      const player = best(weakest(options.slots), true) ?? best(null, true);
      if (!player) break;
      add(player, true);
      // Counted for the next reserve only, so it goes to another weak hour.
      for (const slot of options.slots) if (player.hours.includes(slot)) cover.set(slot, (cover.get(slot) ?? 0) + limitOf(player));
      result.reserves += 1;
    }
    return { ...group, members };
  };
  const filled = groups.map((group) => fill(group, "regulars")).map((group) => fill(group, "reserves"));
  const next = { ...plan, groups: filled };
  if (memberCount(next) > MAX_GROUP_MEMBERS) return { ok: false, error: `The groups of one battle hold at most ${MAX_GROUP_MEMBERS} places. Allow fewer groups per player.` };
  return { ok: true, value: next, result };
}

/** The players automatic placing leaves out; ids that are no survey answer of the battle are dropped. */
/** Whether the numbers use every march to the troop or are rounded down to whole thousands. Numbers worked out before stay until they are worked out again. */
export function setExact(plan: PlanGroups, exact: boolean): Change {
  if ((plan.exact === true) === exact) return no("Nothing changed.");
  const next: PlanGroups = { ...plan };
  if (exact) next.exact = true;
  else delete next.exact;
  return yes(next);
}

export function setSkip(plan: PlanGroups, ids: readonly string[], answers: ReadonlySet<string>): Change {
  return yes({ ...plan, skip: [...new Set(ids)].filter((id) => answers.has(id)) });
}

/** Per battle hour: how many of a group's regular players and reserves can play it. A name added by hand counts for every hour (the survey knows nothing of them). */
export function hourCover(group: Pick<BattleGroup, "members">, hours: ReadonlyMap<string, readonly number[]>, slots: readonly number[]): Array<{ start: number; players: number; reserves: number }> {
  return slots.map((start) => {
    const there = group.members.filter((member) => !member.responseId || !hours.has(member.responseId) || hours.get(member.responseId)!.includes(start));
    return { start, players: there.filter((member) => !member.reserve).length, reserves: there.filter((member) => member.reserve).length };
  });
}

export interface TroopTotals {
  /** What is in the rally or garrison: the players' numbers and the leader's own troops. */
  sent: TroopCount;
  total: number;
  /** Each type's share of the total in percent, one decimal; null while nothing is sent. */
  share: TroopCount | null;
  /** The group's ratio in troops of this total; null without a ratio or numbers. */
  target: TroopCount | null;
  /** Regular players of the group without numbers (reserves never have any). */
  missing: number;
  /** Players whose numbers are above the group's "most one player sends". */
  over: number;
  /** The total is above what the group holds. */
  full: boolean;
  /** How many troops a type may be off its target and still count as fine (`RATIO_TOLERANCE` of the total). */
  tolerance: number;
}

/** A group's numbers added up, the leader's own troops included, and held against its ratio and limits, for the council's page. */
export function troopTotals(group: Pick<BattleGroup, "ratio" | "capacity" | "leader" | "maxEach" | "members">): TroopTotals {
  const sent: TroopCount = { ...(group.leader ?? NO_TROOPS_YET) };
  let missing = 0;
  let over = 0;
  let numbered = 0;
  for (const member of group.members) {
    if (member.reserve) continue;
    if (!member.troops) {
      missing += 1;
      continue;
    }
    numbered += 1;
    for (const type of TROOP_TYPES) sent[type] += member.troops[type];
    if (group.maxEach !== null && countSum(member.troops) > group.maxEach) over += 1;
  }
  // The leader's troops alone are no numbers to show yet.
  const total = numbered > 0 ? countSum(sent) : 0;
  const percent = (amount: number) => Math.round((amount * 1000) / total) / 10;
  const share = total > 0 ? { infantry: percent(sent.infantry), cavalry: percent(sent.cavalry), archers: percent(sent.archers) } : null;
  const target = total > 0 && group.ratio ? neededTroops(total, group.ratio) : null;
  return { sent, total, share, target, missing, over, full: group.capacity !== null && total > group.capacity, tolerance: Math.floor((total * RATIO_TOLERANCE) / 100) };
}

/** One hour of the battle in a group: the troops there, and whether the rally or garrison fills. */
export interface HourTroops {
  start: number;
  /** The leader's troops and those of the regular players who can play the hour. */
  troops: number;
  /** What the reserves who can play the hour would bring. */
  reserves: number;
  /** What the regular players leave empty of the group's capacity. */
  short: number;
}

/**
 * Per battle hour, the troops a group has when only the players who can play it come (the owner, 9 Dec 2026: an
 * hour somebody is away for is filled by the rest, by the reserves, or it is said so). `short` > 0 with reserves
 * of at least that many troops: the reserves fill it; with fewer: the hour stays short. A name added by hand
 * counts for every hour. Empty without a capacity or before any regular player has numbers.
 */
export function hourTroops(group: Pick<BattleGroup, "members" | "capacity" | "leader">, hours: ReadonlyMap<string, readonly number[]>, slots: readonly number[]): HourTroops[] {
  const capacity = group.capacity;
  if (!capacity || !group.members.some((member) => !member.reserve && member.troops)) return [];
  const leader = group.leader ? countSum(group.leader) : 0;
  return slots.map((start) => {
    const there = group.members.filter((member) => !member.responseId || !hours.has(member.responseId) || hours.get(member.responseId)!.includes(start));
    const sum = (reserve: boolean) => there.filter((member) => Boolean(member.reserve) === reserve).reduce((total, member) => total + (member.troops ? countSum(member.troops) : 0), 0);
    const troops = leader + sum(false);
    return { start, troops, reserves: sum(true), short: Math.max(0, capacity - troops) };
  });
}

/** In how many groups each survey answer sits. */
export function groupCounts(plan: PlanGroups): Map<string, number> {
  const counts = new Map<string, number>();
  for (const group of plan.groups) for (const member of group.members) if (member.responseId) counts.set(member.responseId, (counts.get(member.responseId) ?? 0) + 1);
  return counts;
}

/**
 * Survey answers that were removed keep their player in the group, as a name added by hand (`ids` null: every
 * survey player), so a new answer of the same player shows up to be placed again instead of being taken for placed.
 */
export function detachResponses(plan: PlanGroups, ids: ReadonlySet<string> | null): Change {
  return yes({
    ...plan,
    groups: plan.groups.map(({ leaderId, ...group }) => ({
      ...group,
      ...(leaderId && ids && !ids.has(leaderId) ? { leaderId } : {}),
      members: group.members.map((member) => (member.responseId && (!ids || ids.has(member.responseId)) ? { ...member, responseId: null } : member)),
    })),
  });
}

/** A typed line, `[TAG] Name` or `Name`: the tag keeps its case. Null for an empty line. */
export function parseHandName(line: string): NewMember | null {
  const clean = line.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\ufeff]/g, "").trim();
  if (!clean) return null;
  const tagged = /^\[([^\[\]\s]{1,8})\]\s*(.+)$/.exec(clean);
  const name = (tagged ? tagged[2] : clean).trim().slice(0, MEMBER_NAME_MAX);
  return name ? { name, tag: tagged ? tagged[1] : null, responseId: null, send: null, troops: null, only: null, reserve: false } : null;
}

/** The names of the "add by hand" field, one per line. */
export function parseHandNames(value: string): { ok: true; value: NewMember[] } | { ok: false; error: string } {
  const members = value.split(/\r?\n/).map(parseHandName).filter((member): member is NewMember => member !== null);
  if (members.length > MAX_HAND_NAMES) return { ok: false, error: `Add at most ${MAX_HAND_NAMES} names at a time.` };
  return { ok: true, value: members };
}

/** Survey answers that can play and sit in no group yet, in the order given. */
export function unplaced<T extends { id: string; hours: number[] }>(responses: readonly T[], plan: PlanGroups): T[] {
  const placed = new Set(plan.groups.flatMap((group) => group.members.map((member) => member.responseId)));
  return responses.filter((response) => !cantPlay(response) && !placed.has(response.id));
}

/** A rally leader of the battle plan, as far as a group needs it. */
export interface LeaderSeed {
  name: string;
  side: "attack" | "defense" | "any";
  allianceTag: string | null;
  /** The battle alliance the leader plays in on the day. */
  team?: GroupTeam | null;
}

export const leaderGroupName = (leader: LeaderSeed): string => `${leader.allianceTag ? `[${leader.allianceTag}] ` : ""}${leader.name}`.slice(0, GROUP_NAME_MAX);

/** One group per rally leader of the plan that has none yet (by name): defenders lead a garrison, everyone else a rally. */
export function groupsFromLeaders(plan: PlanGroups, leaders: readonly LeaderSeed[], makeId: () => string): Change {
  const names = new Set(plan.groups.map((group) => group.name));
  const fresh: BattleGroup[] = [];
  for (const leader of leaders) {
    const name = leaderGroupName(leader);
    if (!name.trim() || names.has(name)) continue;
    names.add(name);
    fresh.push({ id: makeId(), kind: leader.side === "defense" ? "garrison" : "rally", place: null, team: leader.team ?? null, name, note: "", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below", minTg: 0, members: [] });
  }
  if (fresh.length === 0) return no("Every rally leader of the plan has a group already.");
  if (plan.groups.length + fresh.length > MAX_GROUPS) return no(`A battle takes at most ${MAX_GROUPS} groups.`);
  return yes({ ...plan, groups: [...plan.groups, ...fresh] });
}

/** A player who said in the survey that they can lead a rally. */
export interface SurveyLeader {
  /** The id of their survey answer. */
  id: string;
  name: string;
  tag: string | null;
  /** The troops their rally holds in the battle, every buff counted. */
  rally: number;
  /** Their own deployment capacity without a buff, and whether they plan the +20%. */
  march: number | null;
  buff: boolean;
}

/**
 * One rally per survey leader who has none yet (by their answer, or a group of their name): it holds what the
 * leader typed, and the leader's own troops are suggested from their deployment capacity once the group has a ratio.
 */
export function groupsFromSurvey(plan: PlanGroups, leaders: readonly SurveyLeader[], makeId: () => string): Change {
  const linked = new Set(plan.groups.map((group) => group.leaderId));
  const names = new Map(plan.groups.map((group) => [group.name, group]));
  const groups = [...plan.groups];
  let changed = 0;
  for (const leader of leaders) {
    if (linked.has(leader.id)) continue;
    const name = leaderGroupName({ name: leader.name, side: "attack", allianceTag: leader.tag });
    if (!name.trim()) continue;
    const there = names.get(name);
    // A group of that name without a leader (made from the leader page, or by hand) becomes this leader's, and keeps what the council typed.
    if (there && !there.leaderId) {
      const at = groups.findIndex((group) => group.id === there.id);
      groups[at] = { ...there, capacity: there.capacity ?? leader.rally, leaderMarch: there.leaderMarch ?? leader.march, leaderBuff: there.leaderMarch ? there.leaderBuff : leader.buff, leaderId: leader.id, members: there.members.filter((member) => member.responseId !== leader.id) };
    } else {
      groups.push({ id: makeId(), kind: "rally", place: null, team: null, name, note: "", ratio: null, capacity: leader.rally, leader: null, leaderMarch: leader.march, leaderBuff: leader.buff, maxEach: null, minTier: "below", minTg: 0, leaderId: leader.id, members: [] });
    }
    linked.add(leader.id);
    changed += 1;
  }
  if (changed === 0) return no(leaders.length === 0 ? "No player has said in the survey that they can lead a rally yet." : "Every rally leader of the survey has a group already.");
  if (groups.length > MAX_GROUPS) return no(`A battle takes at most ${MAX_GROUPS} groups.`);
  return yes({ ...plan, groups });
}

/** Automatic placing, then the numbers of every group that can have them (a ratio and a capacity); one that can't keeps what it had. */
export function autoPlaceAndShare(plan: PlanGroups, players: readonly AutoPlayer[], options: AutoOptions, makeId: () => string, asked: ReadonlySet<string> = new Set()): ReturnType<typeof autoPlace> {
  const placed = autoPlace(plan, players, options, makeId);
  if (!placed.ok) return placed;
  const known = new Map(players.map((player) => [player.id, player]));
  let next = placed.value;
  for (const group of next.groups) {
    if (!group.ratio || !group.capacity) continue;
    const shared = shareTroops(next, group.id, known, options.slots);
    if (shared.ok) next = shared.value;
  }
  return { ok: true, value: assignHeroes(next, asked, known), result: placed.result };
}

/** The heroes a group's attack and its defence afterwards should have: a garrison only defends, a rally with a defence ratio does both. */
export function heroesWanted(group: Pick<BattleGroup, "kind" | "holdRatio" | "heroNeeds">, battle: HeroNeeds | undefined): { hero: string[]; holdHero: string[] } {
  // The battle's heroes go for every group; a group that names its own for a side takes those instead (not every
  // rally can have the rare defence heroes, so the top ones get them and the others a line-up they can fill).
  const own = group.heroNeeds;
  const needs = { rally: own?.rally.length ? own.rally : (battle?.rally ?? []), garrison: own?.garrison.length ? own.garrison : (battle?.garrison ?? []) };
  return group.kind === "garrison" ? { hero: needs.garrison, holdHero: [] } : { hero: needs.rally, holdHero: group.holdRatio ? needs.garrison : [] };
}

/**
 * Says who puts which hero first, in every group: the game counts the first hero of a rally's four best joiners,
 * so the council names up to four heroes for attack and for defence, and each goes to one regular player of the
 * group who has it. A hero the survey didn't ask about is taken as owned by everyone (most players have it); one
 * it asked about only by players who ticked it; a name added by hand is the council's own call. Players who can
 * play more hours come first, then the group's order. The other players of the group, reserves last, get the
 * line-up's heroes in the same proportion (2 and 2 of four stays half and half over twelve), so whoever moves up
 * when one of the first is absent keeps the balance; a player who can bring none of them gets none. Earlier
 * picks are replaced.
 */
export function assignHeroes(plan: PlanGroups, asked: ReadonlySet<string>, known: ReadonlyMap<string, KnownPlayer>): PlanGroups {
  return {
    ...plan,
    groups: plan.groups.map((group) => {
      const wanted = heroesWanted(group, plan.heroes);
      const regulars = group.members.filter((member) => !member.reserve);
      const hoursOf = (member: GroupMember) => (member.responseId ? (known.get(member.responseId)?.hours?.length ?? 0) : Number.MAX_SAFE_INTEGER);
      const order = regulars.map((member, at) => ({ member, at })).sort((a, b) => hoursOf(b.member) - hoursOf(a.member) || a.at - b.at);
      const has = (member: GroupMember, hero: string) => !member.responseId || !asked.has(hero) || (known.get(member.responseId)?.heroes?.includes(hero) ?? false);
      const picks = (heroes: readonly string[]) => {
        const taken = new Map<string, string>();
        for (const hero of heroes) {
          const pick = order.find(({ member }) => !taken.has(member.id) && has(member, hero));
          if (pick) taken.set(pick.member.id, hero);
        }
        // Everyone else, reserves last, carries the same mix: each gets the hero of the line-up that is furthest
        // behind its share among those they can bring, so the balance holds when one of the first players is absent.
        const given = new Map<string, number>();
        for (const hero of taken.values()) given.set(hero, (given.get(hero) ?? 0) + 1);
        const share = new Map<string, number>();
        for (const hero of heroes) share.set(hero, (share.get(hero) ?? 0) + 1);
        for (const member of [...order.map((entry) => entry.member), ...group.members.filter((entry) => entry.reserve)]) {
          if (taken.has(member.id)) continue;
          const behind = (hero: string) => (given.get(hero) ?? 0) / share.get(hero)!;
          const pick = [...share.keys()].filter((hero) => has(member, hero)).sort((one, other) => behind(one) - behind(other))[0];
          if (!pick) continue;
          taken.set(member.id, pick);
          given.set(pick, (given.get(pick) ?? 0) + 1);
        }
        return taken;
      };
      const first = picks(wanted.hero);
      const later = picks(wanted.holdHero);
      return {
        ...group,
        members: group.members.map((member) => ({ ...without(member, "hero", "holdHero"), ...(first.has(member.id) ? { hero: first.get(member.id)! } : {}), ...(later.has(member.id) ? { holdHero: later.get(member.id)! } : {}) })),
      };
    }),
  };
}

/** The wanted heroes no regular player of the group brings yet (one entry per missing place). */
export function heroGaps(group: BattleGroup, needs: HeroNeeds | undefined): { hero: string[]; holdHero: string[] } {
  const wanted = heroesWanted(group, needs);
  const missing = (heroes: readonly string[], field: "hero" | "holdHero") => {
    const there = group.members.filter((member) => !member.reserve).map((member) => member[field]);
    return heroes.filter((hero) => {
      const at = there.indexOf(hero);
      if (at < 0) return true;
      there.splice(at, 1);
      return false;
    });
  };
  return { hero: missing(wanted.hero, "hero"), holdHero: missing(wanted.holdHero, "holdHero") };
}

/** The council's joiner heroes for the battle (anything that isn't a list of up to four heroes of the catalogue reads as none). */
export function setHeroNeeds(plan: PlanGroups, needs: HeroNeeds, catalogue: ReadonlySet<string>): Change {
  const clean = { rally: needs.rally.filter((id) => catalogue.has(id)).slice(0, HERO_SLOTS), garrison: needs.garrison.filter((id) => catalogue.has(id)).slice(0, HERO_SLOTS) };
  const next: PlanGroups = { ...plan };
  if (clean.rally.length + clean.garrison.length > 0) next.heroes = clean;
  else delete next.heroes;
  return yes(next);
}

/** Every hero the battle or one of its groups asks for, each once. */
export const heroChoices = (plan: PlanGroups): string[] => [...new Set([plan.heroes, ...plan.groups.map((group) => group.heroNeeds)].flatMap((needs) => (needs ? [...needs.rally, ...needs.garrison] : [])))];

/** The council's own pick of one player's first hero (null = none), for the attack or the defence afterwards; the hero must be one of the battle's joiner heroes. */
export function setMemberHero(plan: PlanGroups, memberId: string, field: "hero" | "holdHero", hero: string | null): Change {
  if (!plan.groups.some((group) => group.members.some((member) => member.id === memberId))) return no(MEMBER_GONE);
  if (hero && !heroChoices(plan).includes(hero)) return no("That hero isn't one of the battle's joiner heroes. Pick them on the Leaders tab or in the group first.");
  return yes({
    ...plan,
    groups: plan.groups.map((group) => ({
      ...group,
      members: group.members.map((member) => {
        if (member.id !== memberId) return member;
        return hero ? { ...member, [field]: hero } : without(member, field);
      }),
    })),
  });
}

/**
 * What happens by itself once the survey's deadline has passed, once per battle: the players are placed with
 * the usual numbers, as a draft the council corrects and publishes. Groups that are out already are never
 * changed under the players' eyes, and with no group that says what it holds there is nothing to place; both
 * are marked as done too, so the council's own button is the only thing that places players afterwards.
 * Null = nothing to do (no deadline, not reached, or done before).
 */
export function deadlineRun(plan: PlanGroups, players: readonly AutoPlayer[], slots: readonly number[], deadline: string | null, now: Date, makeId: () => string, asked: ReadonlySet<string> = new Set()): { value: PlanGroups; result: AutoResult | null } | null {
  if (!deadline || plan.autoAt) return null;
  const at = Date.parse(deadline);
  if (Number.isNaN(at) || now.getTime() < at) return null;
  const marked = { ...plan, autoAt: now.toISOString() };
  if (plan.published || players.length === 0 || !plan.groups.some((group) => group.capacity)) return { value: marked, result: null };
  const placed = autoPlaceAndShare(plan, players, { ...AUTO_DEFAULTS, fresh: false, slots }, makeId, asked);
  return placed.ok ? { value: { ...placed.value, autoAt: marked.autoAt }, result: placed.result } : { value: marked, result: null };
}

/**
 * Ties a group to its leader's survey answer (the council typed the leader's Governor ID): the leader is never a
 * joiner of that group from then on and leaves it if they were, and what the council left empty is filled from
 * the answer: the capacity from the rally capacity, the leader's own capacity and buff, and from those the
 * leader's troops when the group has a ratio.
 */
export function linkLeader(plan: PlanGroups, groupId: string, leader: Pick<SurveyLeader, "id" | "march" | "buff"> & { rally: number | null }): Change {
  if (!plan.groups.some((group) => group.id === groupId)) return no(GROUP_GONE);
  return yes({
    ...plan,
    groups: plan.groups.map((group) => {
      if (group.id !== groupId) return group;
      const leaderMarch = group.leaderMarch ?? leader.march;
      const leaderBuff = group.leaderMarch ? group.leaderBuff : leader.buff;
      const troops = group.leader ?? (leaderMarch && group.ratio ? suggestedLeader(leaderMarch, leaderBuff, group.ratio) : null);
      const capacity = group.capacity ?? leader.rally;
      return { ...group, capacity, leaderMarch, leaderBuff, leader: troops && (!capacity || countSum(troops) < capacity) ? troops : group.leader, leaderId: leader.id, members: group.members.filter((member) => member.responseId !== leader.id) };
    }),
  });
}

/**
 * The council's word on the survey's rally leaders: the ticked ones get a rally (those who have none yet), the
 * others are remembered as not leading, so they are joiners only. A leader who has a rally keeps it whatever
 * is ticked: the council removes the group itself.
 */
export function confirmLeaders(plan: PlanGroups, leaders: readonly SurveyLeader[], chosen: ReadonlySet<string>, makeId: () => string): Change {
  const linked = new Set(plan.groups.map((group) => group.leaderId));
  const declined = leaders.filter((leader) => !chosen.has(leader.id) && !linked.has(leader.id)).map((leader) => leader.id);
  const wanted = leaders.filter((leader) => chosen.has(leader.id) && !linked.has(leader.id));
  const before = plan.declined ?? [];
  const same = before.length === declined.length && declined.every((id) => before.includes(id));
  if (wanted.length === 0 && same) return no("Nothing changed: tick who leads a rally, untick who doesn't.");
  const base: PlanGroups = { ...plan };
  if (declined.length > 0) base.declined = declined;
  else delete base.declined;
  if (wanted.length === 0) return yes(base);
  return groupsFromSurvey(base, wanted, makeId);
}

/** Whether players have something to see: the groups are published and at least one holds a player. */
export const groupsOut = (plan: PlanGroups): boolean => plan.published && plan.groups.some((group) => group.members.length > 0);

/** What a player's browser gets: names and tags, and which entries are this browser's own answers. Never an id of an answer. */
export interface PublicGroup {
  id: string;
  kind: GroupKind;
  place: GroupPlace | null;
  team: GroupTeam | null;
  name: string;
  note: string;
  ratio: TroopRatio | null;
  /** The ratio once the group defends what it took; null = none. */
  holdRatio: TroopRatio | null;
  /** `hold`: the troops for that defence. `hero`, `holdHero`: the hero to put first, for the attack and for the defence. */
  members: PublicMember[];
}

/** A hero as players see it: the name in their language and the portrait, never an id. */
export interface PublicHero {
  name: string;
  icon: string | null;
}

export interface PublicMember {
  name: string;
  tag: string | null;
  send: TroopRatio | null;
  troops: TroopCount | null;
  reserve: boolean;
  mine: boolean;
  hold: TroopCount | null;
  hero: PublicHero | null;
  holdHero: PublicHero | null;
}

export function publicGroups(plan: PlanGroups, mine: ReadonlySet<string> = new Set(), heroName: (id: string) => PublicHero | null = () => null): PublicGroup[] {
  return plan.groups.map((group) => ({
    id: group.id,
    kind: group.kind,
    place: group.place,
    team: group.team,
    name: group.name,
    note: group.note,
    ratio: group.ratio,
    holdRatio: group.holdRatio ?? null,
    members: group.members.map((member) => ({
      name: member.name,
      tag: member.tag,
      send: member.send,
      troops: member.troops,
      reserve: member.reserve,
      mine: member.responseId !== null && mine.has(member.responseId),
      // Only a group with a defence ratio has a defence: numbers left from an earlier setting are never shown.
      hold: group.holdRatio ? (member.hold ?? null) : null,
      hero: member.hero ? heroName(member.hero) : null,
      holdHero: group.holdRatio && member.holdHero ? heroName(member.holdHero) : null,
    })),
  }));
}

export const memberLabel = (member: { name: string; tag: string | null }): string => `${member.tag ? `[${member.tag}] ` : ""}${member.name}`;

/** The players' filter: part of a name, a tag, or the group's name, case ignored. An empty filter shows everyone. */
export function matchesGroupFilter(group: Pick<PublicGroup, "name">, member: { name: string; tag: string | null }, query: string): boolean {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return true;
  return memberLabel(member).toLowerCase().includes(wanted) || group.name.toLowerCase().includes(wanted);
}

/** The fewest letters of a name that "Where do I go?" looks for, so one letter doesn't list half the kingdom. */
export const FIND_MIN = 2;

/** One player's places over all groups, for "Where do I go?": the group and the player's entry in it. */
export interface PlayerPlaces {
  name: string;
  tag: string | null;
  mine: boolean;
  places: Array<{ group: PublicGroup; member: PublicMember }>;
}

/**
 * Where each player goes: this browser's own accounts (`mine`, "<group id>:<position>") and, from `FIND_MIN`
 * letters on, everyone whose tag and name contain what was typed (case ignored; the group's name plays no part).
 * A player in several groups is one entry with every place, in the order of the groups; the browser's own first.
 */
export function playerPlaces(groups: readonly PublicGroup[], mine: ReadonlySet<string>, query: string): PlayerPlaces[] {
  const wanted = query.trim().toLowerCase();
  const typed = wanted.length >= FIND_MIN;
  const found = new Map<string, PlayerPlaces>();
  for (const group of groups) {
    group.members.forEach((member, index) => {
      const own = mine.has(`${group.id}:${index}`);
      const label = memberLabel(member);
      if (!own && !(typed && label.toLowerCase().includes(wanted))) return;
      const entry = found.get(label) ?? { name: member.name, tag: member.tag, mine: false, places: [] };
      entry.mine ||= own;
      entry.places.push({ group, member });
      found.set(label, entry);
    });
  }
  return [...found.values()].sort((one, other) => Number(other.mine) - Number(one.mine));
}


/** Players per alliance tag over all groups, most first (then by tag); players without a tag are left out. Tags are case-sensitive. */
export function allianceCounts(groups: ReadonlyArray<{ members: ReadonlyArray<{ tag: string | null }> }>): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const group of groups) for (const member of group.members) if (member.tag) counts.set(member.tag, (counts.get(member.tag) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || (a.tag < b.tag ? -1 : 1));
}

/** Places (a player in two groups counts twice) per battle alliance, so the council sees how the two are balanced; `none` = groups without one. */
export function teamCounts(plan: PlanGroups): Record<GroupTeam | "none", number> {
  const counts = { kvk: 0, tmp: 0, none: 0 };
  for (const group of plan.groups) counts[group.team ?? "none"] += group.members.length;
  return counts;
}

const KIND_WORD: Record<GroupKind, string> = { rally: "Rally", garrison: "Garrison" };
const PLACE_WORD: Record<GroupPlace, string> = { castle: "Castle", turret: "Turret" };
/** "[KvK] Castle rally", "Turret garrison", "Rally": what a group is, in the council's English. */
export const groupKindText = (group: Pick<BattleGroup, "kind" | "place" | "team">): string =>
  [group.team ? TEAM_TAG[group.team] : "", group.place ? `${PLACE_WORD[group.place]} ${KIND_WORD[group.kind].toLowerCase()}` : KIND_WORD[group.kind]].filter(Boolean).join(" ");

/**
 * The groups as lines for the game chat: one line per group, its players after it. Empty groups are left out.
 * A ratio is written infantry/cavalry/archers: the group's after its name, a player's own after theirs.
 */
export function groupsChat(plan: PlanGroups): string {
  return plan.groups
    .filter((group) => group.members.length > 0)
    .map((group) => {
      const extra = [group.note, group.ratio ? ratioText(group.ratio) : ""].filter(Boolean).join("; ");
      const players = group.members.filter((member) => !member.reserve).map((member) => `${memberLabel(member)}${member.troops ? ` (${countText(member.troops)})` : member.send ? ` (${ratioText(member.send)})` : ""}`).join(", ");
      const reserves = group.members.filter((member) => member.reserve).map(memberLabel).join(", ");
      return `${groupKindText(group)} ${group.name}${extra ? ` (${extra})` : ""}: ${[players, reserves ? `Reserve: ${reserves}` : ""].filter(Boolean).join(" | ")}`;
    })
    .join("\n");
}
