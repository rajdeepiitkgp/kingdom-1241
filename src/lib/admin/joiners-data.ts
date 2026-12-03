// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { checkAccess } from "@/lib/auth/server";
import { getActiveKvkPlan, getHeroes } from "@/lib/data";
import type { Hero } from "@/lib/data/types";
import { createLogger } from "@/lib/log";
import { type Survey, type SurveyBattle, surveyOf } from "@/lib/joiners/state";
import { joinerStore, type StoredResponse } from "@/lib/joiners/store";
import type { JoinerResponse } from "@/lib/joiners/survey";

/**
 * What the admin joiner-survey page shows (moderators and up, uncached): the
 * active battle plan's survey with its answers, and the hero catalogue to pick
 * the joiner heroes from. Returns nothing without access, like every admin
 * loader.
 */

const log = createLogger("admin");

export interface JoinersAdminData {
  /** False without a database or before migration 0032. */
  available: boolean;
  /** Null when no battle plan is active: there is nothing to ask about. */
  survey: Survey | null;
  responses: JoinerResponse[];
  catalogue: Hero[];
}

/** The answer without the hash of its browser's key: the page has no use for it. */
function withoutDevice(row: StoredResponse): JoinerResponse {
  const response: Partial<StoredResponse> = { ...row };
  delete response.deviceHash;
  return response as JoinerResponse;
}

export async function activeBattle(): Promise<SurveyBattle | null> {
  const plan = await getActiveKvkPlan();
  return plan ? { planId: plan.id, eventType: plan.eventType, title: plan.title, battleAt: plan.battleAt, battleEndAt: plan.battleEndAt } : null;
}

export async function getJoinersAdmin(): Promise<JoinersAdminData | null> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return null;
  const [battle, catalogue] = await Promise.all([activeBattle(), getHeroes()]);
  if (!battle) return { available: joinerStore() !== null, survey: null, responses: [], catalogue };
  const store = joinerStore();
  const { survey, available } = await surveyOf(battle, store);
  if (!store || !available) return { available: false, survey, responses: [], catalogue };
  try {
    const rows = await store.list(battle.planId);
    return { available: true, survey, catalogue, responses: rows.map(withoutDevice) };
  } catch (error) {
    log.warn("Could not read the joiner survey's answers", { plan: battle.planId, error: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
    return { available: false, survey, responses: [], catalogue };
  }
}
