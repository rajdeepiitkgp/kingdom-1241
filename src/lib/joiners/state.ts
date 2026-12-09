// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { cookies } from "next/headers";
import { getActiveKvkPlan, getHeroes } from "@/lib/data";
import type { Hero, KvkEventType } from "@/lib/data/types";
import type { Localized } from "@/lib/i18n/localized";
import { isValidKvkToken, KVK_COOKIE } from "@/lib/kvk/access";
import { battleMinutes } from "@/lib/kvk/battle-window";
import { createLogger } from "@/lib/log";
import { MINUTE } from "@/lib/time";
import { type JoinerStore, joinerStore } from "./store";
import { beforeDeadline, type BattleHours, battleHours, CLOSED_SURVEY, type SurveySettings } from "./survey";

/**
 * What the joiner survey's pages and actions work on (server only): the
 * active battle plan, whether the visitor has it unlocked, and that plan's
 * survey as the council set it. Never throws: without a database, before
 * migration 0032 or on a failed read the survey is simply closed.
 */

const log = createLogger("joiners");

/** The battle a survey belongs to, without the plan's password. */
export interface SurveyBattle {
  planId: string;
  eventType: KvkEventType;
  title: Localized;
  battleAt: string | null;
  battleEndAt: string | null;
}

export interface Survey {
  battle: SurveyBattle;
  settings: SurveySettings;
  hours: BattleHours;
  /** The catalogue heroes the survey asks about, in the catalogue's order (one that left the catalogue is left out). */
  heroes: Hero[];
}

export interface JoinerAccess {
  /** The active plan's battle, or null when there is no active plan. */
  battle: SurveyBattle | null;
  /** The visitor has the battle plan unlocked (the cookie every player has). */
  unlocked: boolean;
}

/** Reads the request: behind Suspense or in an action. A page passes its language, so its cached plan holds that language only (see `forLocale`); an action passes none. */
export async function joinerAccess(locale?: string): Promise<JoinerAccess> {
  const [plan, store] = await Promise.all([getActiveKvkPlan(locale), cookies()]);
  if (!plan) return { battle: null, unlocked: false };
  return {
    battle: { planId: plan.id, eventType: plan.eventType, title: plan.title, battleAt: plan.battleAt, battleEndAt: plan.battleEndAt },
    unlocked: isValidKvkToken(store.get(KVK_COOKIE)?.value, plan.id, plan.password),
  };
}

/** A battle's survey as the council set it (closed, with no heroes, until they save it). `available` is false when the settings couldn't be read. */
export async function surveyOf(battle: SurveyBattle, store: JoinerStore | null = joinerStore()): Promise<{ survey: Survey; available: boolean }> {
  let settings = CLOSED_SURVEY;
  let available = store !== null;
  if (store) {
    try {
      settings = (await store.settings())[battle.planId] ?? CLOSED_SURVEY;
    } catch (error) {
      available = false;
      log.warn("Could not read the joiner survey's settings; it counts as closed", { error: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
    }
  }
  const catalogue = settings.heroes.length > 0 ? await getHeroes() : [];
  const heroes = catalogue.filter((hero) => settings.heroes.includes(hero.id));
  return { survey: { battle, settings, hours: battleHours(battle.battleAt, battle.battleEndAt), heroes }, available };
}

/** When the battle is over (ms), or null while the plan has no start. */
export function battleOver(battle: SurveyBattle): number | null {
  const start = battle.battleAt ? Date.parse(battle.battleAt) : Number.NaN;
  return Number.isNaN(start) ? null : start + battleMinutes(battle.battleAt, battle.battleEndAt) * MINUTE;
}

/** Players can answer: the council opened the survey, its deadline (if it has one) hasn't passed and the battle isn't over. */
export function takesAnswers(survey: Survey, now: Date): boolean {
  const over = battleOver(survey.battle);
  return survey.settings.open && beforeDeadline(survey.settings, now) && (over === null || now.getTime() < over);
}
