// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { randomUUID } from "node:crypto";
import { checkAccess } from "@/lib/auth/server";
import { getActiveLeaderPlan, getHeroes } from "@/lib/data";
import { pick } from "@/lib/i18n/localized";
import { type AutoPlayer, deadlineRun, memberCount, NO_GROUPS, type PlanGroups } from "@/lib/joiners/groups";
import { changeGroups, groupsAvailable, readGroups } from "@/lib/joiners/groups-store";
import { type Survey, surveyOf } from "@/lib/joiners/state";
import { joinerMemory, joinerStore } from "@/lib/joiners/store";
import { cantPlay, type JoinerResponse, marchWithBuff } from "@/lib/joiners/survey";
import { createLogger } from "@/lib/log";
import type { LeaderRow } from "@/components/admin/JoinerGroupsAdmin";
import { systemAudit } from "./audit";
import { activeBattle } from "./joiners-data";

/**
 * What the admin battle-groups page shows (moderators and up, uncached): the
 * active battle's groups, the joiner survey's answers to place, and how many
 * rallies the plan's leader page lists. Returns nothing without access, like
 * every admin loader. The first look after the survey's deadline also places
 * the players once (`deadlineRun`), as a draft: nothing is published by it.
 */

const log = createLogger("admin");

export interface JoinerGroupsAdminData {
  /** False without a database. */
  available: boolean;
  /** Null when no battle plan is active. */
  survey: Survey | null;
  groups: PlanGroups;
  responses: Array<Pick<JoinerResponse, "id" | "gameName" | "allianceTag" | "hours" | "troops" | "heroes" | "autoHelp" | "marchCapacity" | "marchBuff">>;
  leaders: number;
  /** The hero catalogue, for the joiner heroes of a rally and a garrison. */
  heroes: Array<{ id: string; name: string }>;
  /** Players who said in the survey that they can lead a rally, biggest rally first. */
  surveyLeaders: LeaderRow[];
}

export async function getJoinerGroupsAdmin(): Promise<JoinerGroupsAdminData | null> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return null;
  const battle = await activeBattle();
  if (!battle) return { available: groupsAvailable(), survey: null, groups: NO_GROUPS, responses: [], leaders: 0, heroes: [], surveyLeaders: [] };
  const store = joinerStore();
  const [{ survey }, stored, leaderPlan, catalogue] = await Promise.all([surveyOf(battle, store), readGroups(battle.planId), getActiveLeaderPlan(), getHeroes()]);
  let groups = stored;
  let rows: JoinerResponse[] = [];
  let read = false;
  try {
    rows = (await store?.list(battle.planId)) ?? [];
    read = true;
  } catch (error) {
    log.warn("Could not read the joiner survey's answers for the groups", { plan: battle.planId, error: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
  }
  // Once the deadline has passed the list no longer changes: the players are placed once, for the council to correct and publish.
  if (read && survey.settings.deadline && !groups.autoAt) {
    try {
      const players: AutoPlayer[] = rows.filter((row) => !cantPlay(row)).map((row) => ({ id: row.id, name: row.gameName, tag: row.allianceTag, hours: row.hours, troops: row.troops, march: marchWithBuff(row.marchCapacity, row.marchBuff), heroes: row.heroes }));
      const slots = survey.hours.slots.map((slot) => slot.start);
      let placed: number | null = null;
      const result = await changeGroups(battle.planId, (plan) => {
        const run = deadlineRun(plan, players, slots, survey.settings.deadline, new Date(), randomUUID, new Set(survey.settings.heroes));
        if (!run) return { ok: false, error: "nothing to do" };
        placed = run.result ? run.result.placed + run.result.reserves : null;
        return { ok: true, value: run.value };
      });
      if (result.status === "saved") {
        groups = result.after;
        if (!joinerMemory()) await systemAudit("joiners.groups", "app_config", "joiner_groups", { plan: battle.planId, op: "deadline_run", placed, groups: groups.groups.length, players: memberCount(groups) });
        log.info("Battle groups placed at the survey's deadline", { plan: battle.planId, placed });
      } else if (result.status === "clash") groups = await readGroups(battle.planId);
    } catch (error) {
      log.warn("Could not place the players at the survey's deadline", { plan: battle.planId, error: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
    }
  }
  const responses = rows.map(({ id, gameName, allianceTag, hours, troops, heroes, autoHelp, marchCapacity, marchBuff }) => ({ id, gameName, allianceTag, hours, troops, heroes, autoHelp, marchCapacity, marchBuff }));
  const groupOf = new Map(groups.groups.filter((group) => group.leaderId).map((group) => [group.leaderId, group.name]));
  const surveyLeaders: LeaderRow[] = rows
    .filter((row) => !cantPlay(row) && row.rallyCapacity)
    .map((row) => ({ id: row.id, name: row.gameName, allianceTag: row.allianceTag, rally: row.rallyCapacity ?? 0, march: marchWithBuff(row.marchCapacity, row.marchBuff), group: groupOf.get(row.id) ?? null, declined: (groups.declined ?? []).includes(row.id) }))
    .sort((a, b) => b.rally - a.rally);
  return { available: groupsAvailable(), survey, groups, responses, leaders: leaderPlan?.rallies.length ?? 0, heroes: catalogue.map((hero) => ({ id: hero.id, name: pick(hero.name, "en") })), surveyLeaders };
}
