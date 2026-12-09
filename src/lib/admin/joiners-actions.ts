// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use server";

import { revalidatePath } from "next/cache";
import { adminPath } from "@/lib/auth/paths";
import { checkAccess, type CurrentUser } from "@/lib/auth/server";
import { getHeroes } from "@/lib/data";
import { detachResponses } from "@/lib/joiners/groups";
import { changeGroups } from "@/lib/joiners/groups-store";
import { saveNotice } from "@/lib/joiners/notice-store";
import { joinerMemory, joinerStore } from "@/lib/joiners/store";
import { CLOSED_SURVEY, parseSurveyForm, withPlanSettings } from "@/lib/joiners/survey";
import { actionLogger, denied, failed, invalid } from "./action-helpers";
import type { ActionState } from "./action-state";
import { lockedPageImageProblem } from "./content-forms";
import { audit } from "./audit";
import { localeField, uuidField } from "./forms";
import { activeBattle } from "./joiners-data";

/**
 * Server Actions of the admin joiner-survey page (moderators and up): open or
 * close the active battle's survey and pick the heroes it asks about, remove
 * one answer; administrators empty the survey. Every one is audited (never
 * with a Governor ID, a name or a note).
 */

const NO_STORE: ActionState = { status: "error", message: "The joiner survey needs the database (migration 0032)." };
const NO_PLAN: ActionState = { status: "error", message: "No battle plan is active. Activate a plan first: the survey belongs to it." };
const OTHER_PLAN: ActionState = { status: "error", message: "Another battle plan became active meanwhile. Reload the page." };

/** The local review store keeps nothing in the database, so it writes no audit entry either. */
async function record(actor: CurrentUser, action: string, rowId: string | null, details: Record<string, unknown>): Promise<void> {
  if (joinerMemory()) return;
  await audit(actor, action, rowId ? "kvk_joiner_responses" : "app_config", rowId ?? "joiner_survey", details);
}

const problem = (error: unknown): { message: string } => ({ message: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });

/** A removed answer's player stays in their battle group as a name added by hand. Never fails the removal. */
async function keepInGroups(planId: string, ids: ReadonlySet<string> | null, log: Awaited<ReturnType<typeof actionLogger>>): Promise<void> {
  try {
    await changeGroups(planId, (plan) => detachResponses(plan, ids));
  } catch (error) {
    log.warn("Could not update the battle groups after removing answers", { plan: planId, error: problem(error).message });
  }
}

function changed(formData: FormData) {
  revalidatePath(adminPath(localeField(formData), "/joiners"));
}

export async function saveJoinerSurvey(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const log = await actionLogger();
  const store = joinerStore();
  if (!store) return NO_STORE;
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  if (formData.get("plan") !== battle.planId) return OTHER_PLAN;
  const parsed = parseSurveyForm(formData, (await getHeroes()).map((hero) => hero.id));
  if (!parsed.ok) return invalid(parsed.errors);
  // The survey is a password-locked page: no images in its note (the image bucket is public).
  const imageProblem = lockedPageImageProblem(parsed.value.notice);
  if (imageProblem) return invalid({ notice: imageProblem });
  try {
    const stored = await store.settings();
    const before = stored[battle.planId] ?? CLOSED_SURVEY;
    await store.saveSettings(withPlanSettings(stored, battle.planId, parsed.value));
    // The translated copy follows the note (kvk_joiner_notices): a changed English text is translated anew.
    await saveNotice(battle.planId, parsed.value.notice);
    await record(access.user, "joiners.survey", null, { plan: battle.planId, before, after: parsed.value });
    log.info("Joiner survey saved", { plan: battle.planId, open: parsed.value.open, heroes: parsed.value.heroes.length });
    changed(formData);
    return {
      status: "saved",
      message: parsed.value.open ? "Saved. Players with the battle plan unlocked can answer now: tell them in Discord." : "Saved. The survey is closed; the answers are kept.",
    };
  } catch (error) {
    return failed(log, "Saving the joiner survey", problem(error));
  }
}

export async function removeJoinerAnswer(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const log = await actionLogger();
  const store = joinerStore();
  if (!store) return NO_STORE;
  const id = uuidField(formData, "id");
  if (!id) return { status: "error", message: "That answer is no longer on the list. Reload the page." };
  try {
    const existing = await store.get(id);
    if (existing) {
      await store.remove(id);
      await keepInGroups(existing.planId, new Set([id]), log);
      await record(access.user, "joiners.answer_remove", id, { plan: existing.planId });
      log.info("Joiner survey answer removed", { plan: existing.planId });
    }
    changed(formData);
    return { status: "saved", message: "Removed. The player can answer again while the survey is open." };
  } catch (error) {
    return failed(log, "Removing a survey answer", problem(error));
  }
}

/** Administrators: every answer of the active battle's survey goes (after a test). */
export async function removeAllJoinerAnswers(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("admin");
  if ("denied" in access) return denied(access.denied, "Only administrators can remove every answer.");
  const log = await actionLogger();
  const store = joinerStore();
  if (!store) return NO_STORE;
  const battle = await activeBattle();
  if (!battle) return NO_PLAN;
  if (formData.get("plan") !== battle.planId) return OTHER_PLAN;
  try {
    const removed = await store.removeAll(battle.planId);
    await keepInGroups(battle.planId, null, log);
    await record(access.user, "joiners.answer_remove_all", null, { plan: battle.planId, removed });
    log.info("Joiner survey emptied", { plan: battle.planId, removed });
    changed(formData);
    return { status: "saved", message: `Removed ${removed} answer${removed === 1 ? "" : "s"}.` };
  } catch (error) {
    return failed(log, "Emptying the joiner survey", problem(error));
  }
}
