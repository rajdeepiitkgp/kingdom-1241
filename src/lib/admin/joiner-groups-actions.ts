// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { adminPath } from "@/lib/auth/paths";
import { checkAccess, type CurrentUser } from "@/lib/auth/server";
import { getActiveLeaderPlan, getHeroes } from "@/lib/data";
import { surveyOf } from "@/lib/joiners/state";
import {
  addGroup,
  AUTO_DEFAULTS,
  AUTO_PER_PLAYER,
  AUTO_RESERVE_PLACES,
  AUTO_PER_GROUP,
  AUTO_RESERVES,
  type AutoPlayer,
  type AutoResult,
  autoPlaceAndShare,
  type Change,
  type KnownPlayer,
  editGroup,
  groupsFromLeaders,
  confirmLeaders,
  linkLeader,
  assignHeroes,
  setHeroNeeds,
  setMemberHero,
  memberCount,
  moveGroup,
  moveMember,
  type NewMember,
  parseGroupForm,
  parseHandNames,
  parseOnlyField,
  parseRatioFields,
  parseTroopFields,
  placeMembers,
  type PlanGroups,
  type SurveyLeader,
  removeGroup,
  removeMember,
  setMemberOnly,
  setMemberReserve,
  setMemberSend,
  setMemberTroops,
  setExact,
  setSkip,
  shareTroops,
} from "@/lib/joiners/groups";
import { changeGroups } from "@/lib/joiners/groups-store";
import { joinerMemory, joinerStore } from "@/lib/joiners/store";
import { battleHours, cantPlay, marchWithBuff } from "@/lib/joiners/survey";
import { actionLogger, denied, failed, invalid } from "./action-helpers";
import type { ActionState } from "./action-state";
import { audit } from "./audit";
import { localeField, uuidField } from "./forms";
import { lookupMinistryEntryGovernor } from "./ministry-actions";
import { isGovernorId, normalizeGovernorId } from "@/lib/retro/form";
import { activeBattle } from "./joiners-data";

/**
 * Server Actions of the admin battle-groups page (moderators and up): make,
 * rename, order and remove the groups of the active battle, put players in
 * (from the joiner survey's answers or typed by hand), move or take them out,
 * and publish the groups to the players. Every one is audited with counts
 * only, never a name.
 */

const NO_STORE: ActionState = { status: "error", message: "The battle groups need the database." };
const NO_PLAN: ActionState = { status: "error", message: "No battle plan is active. Activate a plan first: the groups belong to it." };
const OTHER_PLAN: ActionState = { status: "error", message: "Another battle plan became active meanwhile. Reload the page." };
const CLASH: ActionState = { status: "error", message: "Someone else changed the groups at the same moment. Reload the page and do it again." };

const problem = (error: unknown): { message: string } => ({ message: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
const counts = (plan: PlanGroups) => ({ groups: plan.groups.length, players: memberCount(plan), published: plan.published });

/** One change to the active battle's groups, with the checks every action shares. */
async function apply(formData: FormData, op: string, saved: string | ((after: PlanGroups) => string), change: (plan: PlanGroups) => Change): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const log = await actionLogger();
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  if (formData.get("plan") !== battle.planId) return OTHER_PLAN;
  try {
    const result = await changeGroups(battle.planId, change);
    if (result.status === "unavailable") return NO_STORE;
    if (result.status === "clash") return CLASH;
    if (result.status === "refused") return { status: "error", message: result.error };
    await record(access.user, { plan: battle.planId, op, before: counts(result.before), after: counts(result.after) });
    log.info("Battle groups changed", { plan: battle.planId, op, ...counts(result.after) });
    revalidatePath(adminPath(localeField(formData), "/joiners/groups"));
    return { status: "saved", message: typeof saved === "string" ? saved : saved(result.after) };
  } catch (error) {
    return failed(log, "Changing the battle groups", problem(error));
  }
}

/** The local review store keeps nothing in the database, so it writes no audit entry either. */
async function record(actor: CurrentUser, details: Record<string, unknown>): Promise<void> {
  if (joinerMemory()) return;
  await audit(actor, "joiners.groups", "app_config", "joiner_groups", details);
}

const groupId = (formData: FormData, name = "group"): string => {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, 64) : "";
};

/** Adds a group, or changes one's kind, name and note (`id` set). */
export async function saveBattleGroup(_previous: ActionState, formData: FormData): Promise<ActionState> {
  // First, before the survey's answers are read: `apply` checks again before the write.
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const parsed = parseGroupForm(formData);
  if (!parsed.ok) return invalid(parsed.errors);
  const id = groupId(formData, "id");
  // The leader's Governor ID is only used to find their survey answer: the group keeps the answer's id, never the Governor ID.
  const typed = String(formData.get("leaderGovernor") ?? "").trim();
  const governorId = normalizeGovernorId(typed);
  if (typed && !isGovernorId(governorId)) return invalid({ leaderGovernor: "A Governor ID is digits only, as the game shows it." });
  let leader: Parameters<typeof linkLeader>[2] | null = null;
  if (typed) {
    const plan = formData.get("plan");
    try {
      const row = (typeof plan === "string" && uuidField(formData, "plan") ? ((await joinerStore()?.list(plan)) ?? []) : []).find((answer) => normalizeGovernorId(answer.governorId) === governorId);
      if (row) leader = { id: row.id, rally: row.rallyCapacity, march: row.marchCapacity, buff: row.marchBuff > 0 };
    } catch (error) {
      return failed(await actionLogger(), "Reading the survey's answers", problem(error));
    }
  }
  // The group's own joiner heroes must be heroes of the catalogue; then everyone's first hero is picked again.
  let survey: Awaited<ReturnType<typeof surveyPlayers>> | null = null;
  if (parsed.value.heroNeeds) {
    try {
      const catalogue = new Set((await getHeroes()).map((hero) => hero.id));
      const own = { rally: parsed.value.heroNeeds.rally.filter((hero) => catalogue.has(hero)), garrison: parsed.value.heroNeeds.garrison.filter((hero) => catalogue.has(hero)) };
      parsed.value.heroNeeds = own.rally.length + own.garrison.length > 0 ? own : null;
    } catch (error) {
      return failed(await actionLogger(), "Reading the hero catalogue", problem(error));
    }
  }
  try {
    const battle = await activeBattle();
    survey = battle ? await surveyPlayers(battle) : null;
  } catch {
    // Without the survey's answers the heroes are picked at the next Work out the numbers.
  }
  const link = typed ? (leader ? " Tied to the leader's survey answer: they are never placed in this group." : " No survey answer has that Governor ID, so the group isn't tied to a player.") : "";
  const fresh = randomUUID();
  return apply(formData, id ? "group_edit" : "group_add", `${id ? "Saved." : "Added. Put players into it on the placing tabs."}${link}`, (plan) => {
    const saved = id ? editGroup(plan, id, parsed.value) : addGroup(plan, parsed.value, fresh);
    const linked = saved.ok && leader ? linkLeader(saved.value, id || fresh, leader) : saved;
    return linked.ok && survey ? { ok: true, value: assignHeroes(linked.value, survey.asked, survey.known) } : linked;
  });
}

export interface LeaderLookup {
  status: "found" | "unknown" | "elsewhere" | "unavailable";
  name?: string;
  allianceTag?: string | null;
  /** The player answered this battle's joiner survey, so the group can be tied to the answer. */
  answered: boolean;
}

/**
 * A rally leader the council adds by hand: the typed Governor ID is looked up at MightPulse for the name and
 * alliance, like a ministry entry a moderator adds, and in this battle's survey answers. Never blocks: without
 * an answer from MightPulse the council types the name.
 */
export async function lookupGroupLeader(rawId: string): Promise<LeaderLookup> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return { status: "unavailable", answered: false };
  const governorId = normalizeGovernorId(String(rawId ?? ""));
  if (!isGovernorId(governorId)) return { status: "unavailable", answered: false };
  let answer: { gameName: string; allianceTag: string | null } | undefined;
  try {
    const battle = await activeBattle();
    answer = battle ? ((await joinerStore()?.list(battle.planId)) ?? []).find((row) => normalizeGovernorId(row.governorId) === governorId) : undefined;
  } catch {
    // The survey is only a second source for the name.
  }
  const result = await lookupMinistryEntryGovernor(governorId);
  if (result.status === "found" && result.name) return { status: "found", name: result.name, allianceTag: result.allianceTag ?? null, answered: Boolean(answer) };
  // MightPulse is down or doesn't know the ID, but the player answered the survey: their own words will do.
  if (answer) return { status: "found", name: answer.gameName, allianceTag: answer.allianceTag, answered: true };
  return { status: result.status, answered: false };
}

export async function removeBattleGroup(_previous: ActionState, formData: FormData): Promise<ActionState> {
  return apply(formData, "group_remove", "Removed. Its players are in no group again.", (plan) => removeGroup(plan, groupId(formData, "id")));
}

export async function moveBattleGroup(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const direction = formData.get("direction") === "up" ? "up" : "down";
  return apply(formData, "group_move", "Moved.", (plan) => moveGroup(plan, groupId(formData, "id"), direction));
}

/** One group per rally leader of the battle plan's leader page that has none yet. */
export async function addGroupsFromLeaders(_previous: ActionState, formData: FormData): Promise<ActionState> {
  // First: the answer below would tell anyone whether the leader page lists rallies.
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const leaders = (await getActiveLeaderPlan())?.rallies ?? [];
  if (leaders.length === 0) return { status: "error", message: "The battle plan's rally-leader page lists no rallies yet. Add the groups by hand." };
  return apply(
    formData,
    "groups_from_leaders",
    (after) => `Added. There are ${after.groups.length} groups now.`,
    (plan) => groupsFromLeaders(plan, leaders.map((leader) => ({ name: leader.name, side: leader.side, allianceTag: leader.allianceTag, team: leader.team })), randomUUID),
  );
}

/** The council's word on who of the survey's rally leaders leads: a rally for each ticked one who has none, the others are joiners only. */
export async function confirmSurveyLeaders(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  const leaders: SurveyLeader[] = [];
  try {
    for (const row of (await joinerStore()?.list(battle.planId)) ?? []) {
      if (!cantPlay(row) && row.rallyCapacity) leaders.push({ id: row.id, name: row.gameName, tag: row.allianceTag, rally: row.rallyCapacity, march: row.marchCapacity, buff: row.marchBuff > 0 });
    }
  } catch (error) {
    return failed(await actionLogger(), "Reading the survey's answers", problem(error));
  }
  // The biggest rallies first: the list's order is the order groups are filled in.
  leaders.sort((a, b) => b.rally - a.rally);
  const chosen = new Set(formData.getAll("lead").filter((value): value is string => typeof value === "string"));
  return apply(formData, "leaders_confirm", (after) => `Saved. There are ${after.groups.length} groups now.`, (plan) => confirmLeaders(plan, leaders, chosen, randomUUID));
}

/** Puts the ticked survey answers and the names typed by hand into a group. */
export async function placeGroupPlayers(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const names = parseHandNames(String(formData.get("names") ?? ""));
  if (!names.ok) return invalid({ names: names.error });
  // What the players placed now send, when it differs from the group's ratio.
  const send = parseRatioFields(formData, "send");
  if (!send.ok) return invalid({ send: send.error });
  const only = parseOnlyField(formData.get("only"));
  const types = only.keep ? null : only.value;
  const reserve = formData.get("reserve") === "yes";
  const ticked = new Set(formData.getAll("response").filter((value): value is string => typeof value === "string"));
  const fromSurvey: NewMember[] = [];
  if (ticked.size > 0) {
    const log = await actionLogger();
    const plan = formData.get("plan");
    try {
      // The name and tag come from the stored answer of this battle, never from the form.
      for (const row of typeof plan === "string" && uuidField(formData, "plan") ? ((await joinerStore()?.list(plan)) ?? []) : []) {
        if (ticked.has(row.id) && !cantPlay(row)) fromSurvey.push({ name: row.gameName, tag: row.allianceTag, responseId: row.id, send: send.value, troops: null, only: types, reserve });
      }
    } catch (error) {
      return failed(log, "Reading the survey's answers", problem(error));
    }
  }
  return apply(
    formData,
    "players_place",
    (after) => `Placed. The groups hold ${memberCount(after)} place${memberCount(after) === 1 ? "" : "s"} now.`,
    (plan) => placeMembers(plan, groupId(formData), [...fromSurvey, ...names.value.map((member) => ({ ...member, send: send.value, only: types, reserve }))], randomUUID),
  );
}

/**
 * One place of a player: to another group (`to` a group id), out of its group (`to` = "out"), or staying (`to`
 * empty); and what the player sends there: numbers of troops, a ratio, none any more (`plain`), or as it was
 * (fields empty). Numbers and a ratio are kept side by side; players are shown the numbers when there are both.
 */
export async function changeGroupPlayer(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const member = groupId(formData, "member");
  const to = groupId(formData, "to");
  const send = parseRatioFields(formData, "send");
  if (!send.ok) return invalid({ send: send.error });
  const troops = parseTroopFields(formData, "troops");
  if (!troops.ok) return invalid({ troops: troops.error });
  const plain = formData.get("plain") === "yes";
  const only = parseOnlyField(formData.get("only"));
  const role = formData.get("role");
  const reserve = role === "reserve" ? true : role === "regular" ? false : null;
  // "" keeps the hero the player has, "none" takes it away, anything else is a hero's id.
  const heroField = (name: string): string | null | undefined => {
    const value = formData.get(name);
    return typeof value !== "string" || value === "" ? undefined : value === "none" ? null : value.slice(0, 64);
  };
  const hero = heroField("hero");
  const holdHero = heroField("holdHero");
  if (to === "out") return apply(formData, "player_remove", "Taken out of that group.", (plan) => removeMember(plan, member));
  if (!to && !plain && !send.value && !troops.value && only.keep && reserve === null && hero === undefined && holdHero === undefined) return { status: "error", message: "Pick where the player goes, or type what they send." };
  return apply(formData, to ? "player_move" : "player_send", to ? "Moved." : "Saved.", (plan) => {
    let next: Change = to ? moveMember(plan, member, to) : { ok: true, value: plan };
    if (next.ok && (plain || send.value)) next = setMemberSend(next.value, member, plain ? null : send.value);
    if (next.ok && (plain || troops.value)) next = setMemberTroops(next.value, member, plain ? null : troops.value);
    if (next.ok && !only.keep) next = setMemberOnly(next.value, member, only.value);
    if (next.ok && reserve !== null) next = setMemberReserve(next.value, member, reserve);
    if (next.ok && hero !== undefined) next = setMemberHero(next.value, member, "hero", hero);
    if (next.ok && holdHero !== undefined) next = setMemberHero(next.value, member, "holdHero", holdHero);
    return next;
  });
}

/**
 * Works the numbers of one group out (`shareTroops`): the total shared evenly, nobody above what they can send,
 * the best troops of each type first, by the survey's answers of this battle. Replaces numbers typed by hand.
 */
export async function shareGroupTroops(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  let survey: Awaited<ReturnType<typeof surveyPlayers>>;
  try {
    survey = await surveyPlayers(battle);
  } catch (error) {
    return failed(await actionLogger(), "Reading the survey's answers", problem(error));
  }
  return apply(formData, "troops_share", "Worked out. Check the totals on the group's card; a player's numbers can still be changed by hand.", (groups) => {
    const shared = shareTroops(groups, groupId(formData, "id"), survey.known, survey.slots);
    return shared.ok ? { ok: true, value: assignHeroes(shared.value, survey.asked, survey.known) } : shared;
  });
}

/** Exact numbers (every march used to the troop) or whole thousands, for every group of the battle. Numbers worked out before stay until they are worked out again. */
export async function saveGroupNumbers(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const exact = formData.get("exact") === "on";
  return apply(formData, exact ? "numbers_exact" : "numbers_rounded", exact ? "Saved: numbers now use each player's full deployment capacity. Press Work out the numbers on a group to get them." : "Saved: numbers are rounded down to whole thousands. Press Work out the numbers on a group to get them.", (plan) => setExact(plan, exact));
}

/** The survey's players who can play, as the placing and the joiner heroes need them, and the heroes the survey asks about. Throws when the answers can't be read. */
async function surveyPlayers(battle: NonNullable<Awaited<ReturnType<typeof activeBattle>>>): Promise<{ players: AutoPlayer[]; known: Map<string, KnownPlayer>; asked: Set<string>; slots: number[] }> {
  const store = joinerStore();
  const players: AutoPlayer[] = [];
  for (const row of (await store?.list(battle.planId)) ?? []) {
    if (!cantPlay(row)) players.push({ id: row.id, name: row.gameName, tag: row.allianceTag, hours: row.hours, troops: row.troops, march: marchWithBuff(row.marchCapacity, row.marchBuff), heroes: row.heroes });
  }
  const { survey } = await surveyOf(battle, store);
  return { players, known: new Map(players.map((player) => [player.id, player])), asked: new Set(survey.settings.heroes), slots: survey.hours.slots.map((slot) => slot.start) };
}

/** The joiner heroes every attack and every defence of the battle should have (up to four each), and who brings which in every group. */
export async function saveGroupHeroes(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  const ids = (name: string) => formData.getAll(name).filter((value): value is string => typeof value === "string" && value !== "");
  let survey: Awaited<ReturnType<typeof surveyPlayers>>;
  let catalogue: Set<string>;
  try {
    survey = await surveyPlayers(battle);
    catalogue = new Set((await getHeroes()).map((hero) => hero.id));
  } catch (error) {
    return failed(await actionLogger(), "Reading the survey's answers", problem(error));
  }
  return apply(formData, "heroes", "Saved. Every group's first four players who have the heroes are told which one to put first.", (plan) => {
    const set = setHeroNeeds(plan, { rally: ids("rally"), garrison: ids("garrison") }, catalogue);
    return set.ok ? { ok: true, value: assignHeroes(set.value, survey.asked, survey.known) } : set;
  });
}

const oneOf = <T extends number>(choices: readonly T[], raw: FormDataEntryValue | null, fallback: T): T => choices.find((choice) => String(choice) === raw) ?? fallback;

/**
 * Spreads the survey's players over the groups (`autoPlace`): in the order of the list, by the hours each player
 * can play, the best troops to the first groups, with reserves; then works the numbers of every group out that
 * has a ratio and a capacity. The ticked players are stored as left out (they lead a rally themselves).
 */
export async function autoPlaceGroups(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  let survey: Awaited<ReturnType<typeof surveyPlayers>>;
  try {
    survey = await surveyPlayers(battle);
  } catch (error) {
    return failed(await actionLogger(), "Reading the survey's answers", problem(error));
  }
  const { players } = survey;
  if (players.length === 0) return { status: "error", message: "No survey answer of a player who can play yet." };
  const skipped = formData.getAll("skip").filter((value): value is string => typeof value === "string");
  const options = {
    perPlayer: oneOf(AUTO_PER_PLAYER, formData.get("perPlayer"), AUTO_DEFAULTS.perPlayer),
    reservePlaces: oneOf(AUTO_RESERVE_PLACES, formData.get("reservePlaces"), AUTO_DEFAULTS.reservePlaces),
    perGroup: oneOf(AUTO_PER_GROUP, formData.get("perGroup"), AUTO_DEFAULTS.perGroup),
    reserves: oneOf(AUTO_RESERVES, formData.get("reserves"), AUTO_DEFAULTS.reserves),
    fresh: formData.get("fresh") === "yes",
    slots: battleHours(battle.battleAt, battle.battleEndAt).slots.map((slot) => slot.start),
  };
  let outcome: AutoResult = { placed: 0, reserves: 0, unsized: 0, short: 0 };
  return apply(
    formData,
    "players_auto",
    () =>
      [
        `Placed ${outcome.placed} player${outcome.placed === 1 ? "" : "s"} and ${outcome.reserves} reserve${outcome.reserves === 1 ? "" : "s"}, and worked the numbers out.`,
        outcome.short > 0 ? `${outcome.short} group${outcome.short === 1 ? " is" : "s are"} not full in every hour: see the hours on the cards.` : "",
        outcome.unsized > 0 ? `${outcome.unsized} group${outcome.unsized === 1 ? " was" : "s were"} left alone: say how many troops ${outcome.unsized === 1 ? "it holds" : "they hold"} first.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    (plan) => {
      const listed = setSkip(plan, skipped, new Set(players.map((player) => player.id)));
      if (!listed.ok) return listed;
      const placed = autoPlaceAndShare(listed.value, players, options, randomUUID, survey.asked);
      if (!placed.ok) return placed;
      outcome = placed.result;
      return { ok: true, value: placed.value };
    },
  );
}

/** Shows the groups to players (behind the battle plan's password), or hides them again. */
export async function publishBattleGroups(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const published = formData.get("published") === "yes";
  return apply(formData, published ? "publish" : "unpublish", published ? "Published. Players with the battle plan unlocked see the groups now, and every later change at once." : "Hidden. Players no longer see the groups.", (plan) => ({
    ok: true,
    value: { ...plan, published },
  }));
}
