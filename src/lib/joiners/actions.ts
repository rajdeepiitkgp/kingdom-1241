// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getAlliances, getSettings } from "@/lib/data";
import { kvkSessionSecret } from "@/lib/kvk/access";
import { type LockoutPolicy, NEW_ENTRY_POLICY } from "@/lib/kvk/throttle";
import { addressHash, clearThrottle, takeTry } from "@/lib/kvk/throttle-store";
import { createLogger, requestId } from "@/lib/log";
import { isDeviceKey } from "@/lib/ministry/form";
import { isGovernorId, isHoneypotFilled, normalizeGovernorId } from "@/lib/retro/form";
import { type GovernorProfile, signGovernor, verifyGovernor } from "@/lib/retro/governor";
import { lookupGovernor as fetchGovernor, mightPulseConfigured } from "@/lib/retro/mightpulse";
import { HOUR } from "@/lib/time";
import { FIELD, type JoinerErrors, parseJoinerForm } from "./form";
import { readGroups } from "./groups-store";
import { joinerAccess, type Survey, surveyOf, takesAnswers } from "./state";
import { type JoinerStore, joinerStore, type StoredResponse } from "./store";
import { cantPlay, type HeroAnswers, hoursIn, type MarchBuff, MAX_RESPONSES_PER_PLAN, type Troops } from "./survey";

/**
 * Server Actions of the joiner survey page. All are reachable by a direct
 * POST, so every check happens here: the battle-plan cookie, the open survey,
 * the per-address budget, the Governor ID and the key of the browser that
 * gave an answer (it sees its answers again; nobody changes one here). Names, ids and notes are never logged.
 */

export interface LookupState {
  /** `skipped`: no key, API down, over budget or not unlocked: the player types name and alliance (no message shown). */
  status: "idle" | "found" | "unknown" | "skipped";
  /** `skipped` because MightPulse didn't answer in time: worth another try in a few seconds. */
  retry?: boolean;
  name?: string;
  allianceTag?: string | null;
  /** Signed proof of the lookup, posted back with the form. */
  token?: string;
}

/** An answer as the browser that gave it gets it back: no id of the row, no device hash. */
export interface MyAnswer {
  governorId: string;
  gameName: string;
  allianceTag: string | null;
  verified: boolean;
  /** The player answered that they can't play in this battle. */
  away: boolean;
  hours: number[];
  troops: Troops;
  heroes: HeroAnswers;
  autoHelp: boolean;
  marchCapacity: number | null;
  marchBuff: MarchBuff;
  rallyCapacity: number | null;
  note: string;
}

export interface SubmitState {
  status: "idle" | "ok" | "invalid" | "taken" | "closed" | "full" | "unknownGovernor" | "throttled" | "unavailable";
  errors?: JoinerErrors;
  /** `throttled`: when (ms since epoch) this address may try again. */
  retryAt?: number;
  /** `ok`: every answer of this browser for the battle, the saved one included. */
  mine?: MyAnswer[];
}

/** Lookups per address and hour; past it the form just stops checking (nobody is told). */
const LOOKUP_POLICY: LockoutPolicy = { window: HOUR, maxFailures: 30, firstLock: HOUR, maxLock: HOUR };
/** Failed submissions per address (a stored answer clears the count), so players behind one carrier address can all answer. */
const SUBMIT_POLICY: LockoutPolicy = { window: HOUR, maxFailures: 12, firstLock: HOUR, maxLock: 6 * HOUR };

const baseLog = createLogger("joiners");

const deviceHash = (key: string): string => createHash("sha256").update(key).digest("hex");
const tokenScope = (planId: string): string => `joiners:${planId}`;
const problem = (error: unknown): string => (error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error));

/** The open survey of the active plan for a visitor who has the plan unlocked, with its store; else why not. */
async function openSurvey(now: Date): Promise<{ survey: Survey; store: JoinerStore } | "locked" | "closed"> {
  const access = await joinerAccess();
  if (!access.battle) return "closed";
  if (!access.unlocked) return "locked";
  const store = joinerStore();
  if (!store) return "closed";
  const { survey } = await surveyOf(access.battle, store);
  return takesAnswers(survey, now) ? { survey, store } : "closed";
}

function mineOf(rows: readonly StoredResponse[], survey: Survey): MyAnswer[] {
  const asked = survey.heroes.map((hero) => hero.id);
  return rows.map((row) => ({
    governorId: row.governorId,
    gameName: row.gameName,
    allianceTag: row.allianceTag,
    verified: row.verified,
    away: cantPlay(row),
    hours: hoursIn(row.hours, survey.hours.slots),
    troops: row.troops,
    heroes: row.heroes.filter((id) => asked.includes(id)),
    autoHelp: row.autoHelp,
    marchCapacity: row.marchCapacity,
    marchBuff: row.marchBuff,
    rallyCapacity: row.rallyCapacity,
    note: row.note,
  }));
}

/** A profile only counts when MightPulse places the player in this kingdom (or doesn't say). */
async function inThisKingdom(profile: GovernorProfile): Promise<boolean> {
  if (profile.kingdom === null) return true;
  const settings = await getSettings();
  return profile.kingdom === settings.kingdomNumber;
}

/** Called while the player types their Governor ID. */
export async function lookupJoinerGovernor(rawId: string): Promise<LookupState> {
  const governorId = normalizeGovernorId(String(rawId ?? ""));
  if (!isGovernorId(governorId) || !mightPulseConfigured()) return { status: "skipped" };
  const requestHeaders = await headers();
  const log = baseLog.child({ reqId: requestId(requestHeaders) });
  const now = Date.now();
  const open = await openSurvey(new Date(now));
  if (typeof open === "string") return { status: "skipped" };
  const planId = open.survey.battle.planId;

  const budget = await takeTry(`mp:joiners:${planId}:${addressHash(requestHeaders)}`, now, LOOKUP_POLICY);
  if (!budget.allowed) {
    log.info("Governor lookup skipped: address over its hourly budget");
    return { status: "skipped" };
  }
  const result = await fetchGovernor(governorId);
  if (result.status === "unavailable") return { status: "skipped", retry: true };
  if (result.status === "unknown") return { status: "unknown" };
  if (!(await inThisKingdom(result.profile))) {
    log.info("Governor lookup: player belongs to another kingdom", { kingdom: result.profile.kingdom });
    return { status: "unknown" };
  }
  return { status: "found", name: result.profile.name, allianceTag: result.profile.allianceTag, token: signGovernor(result.profile, tokenScope(planId), now, kvkSessionSecret()) };
}

/**
 * Where this browser's survey answers sit in the published groups, as `<group id>:<position>`, so the page can mark
 * them without the list carrying an id of an answer. Never throws: on any problem nothing is marked.
 */
export async function myGroupPlaces(deviceKey: string): Promise<string[]> {
  if (!isDeviceKey(deviceKey)) return [];
  try {
    const access = await joinerAccess();
    const store = joinerStore();
    if (!access.battle || !access.unlocked || !store) return [];
    const groups = await readGroups(access.battle.planId);
    if (!groups.published) return [];
    const own = new Set((await store.byDevice(access.battle.planId, deviceHash(deviceKey))).map((row) => row.id));
    return groups.groups.flatMap((group) => group.members.flatMap((member, index) => (member.responseId && own.has(member.responseId) ? [`${group.id}:${index}`] : [])));
  } catch (error) {
    baseLog.warn("Could not read a browser's places in the battle groups", { error: problem(error) });
    return [];
  }
}

/** This browser's answers for the active battle. Never throws: on any problem the page shows the empty form. */
export async function myJoinerAnswers(deviceKey: string): Promise<MyAnswer[]> {
  if (!isDeviceKey(deviceKey)) return [];
  const open = await openSurvey(new Date());
  if (typeof open === "string") return [];
  try {
    return mineOf(await open.store.byDevice(open.survey.battle.planId, deviceHash(deviceKey)), open.survey);
  } catch (error) {
    baseLog.warn("Could not read a browser's survey answers", { error: problem(error) });
    return [];
  }
}

export async function submitJoinerAnswer(_previous: SubmitState, formData: FormData): Promise<SubmitState> {
  const requestHeaders = await headers();
  const log = baseLog.child({ reqId: requestId(requestHeaders) });
  const now = Date.now();
  const open = await openSurvey(new Date(now));
  if (open === "locked") {
    log.info("Survey answer posted without the battle-plan cookie");
    return { status: "unavailable" };
  }
  if (open === "closed") return { status: "closed" };
  const { survey, store } = open;
  const planId = survey.battle.planId;
  // A form left open across two battles answers "closed": its hours and heroes belong to the other plan.
  if (formData.get(FIELD.planId) !== planId) return { status: "closed" };
  if (isHoneypotFilled(formData)) {
    log.info("Survey answer dropped: honeypot filled", { plan: planId });
    return { status: "ok", mine: [] }; // a bot learns nothing from a success message
  }
  const deviceKey = formData.get(FIELD.deviceKey);
  if (!isDeviceKey(deviceKey)) return { status: "unavailable" };
  const device = deviceHash(deviceKey);

  const submitScope = `joiners:${planId}:${addressHash(requestHeaders)}`;
  const budget = await takeTry(submitScope, now, SUBMIT_POLICY);
  if (!budget.allowed) {
    log.info("Survey answer refused: address locked", { plan: planId, waitMs: budget.retryAt - now });
    return { status: "throttled", retryAt: budget.retryAt };
  }

  try {
    const governorId = normalizeGovernorId(String(formData.get(FIELD.governorId) ?? ""));
    // An answer is final once sent (the owner's rule, Dec 2026): whoever asks, this browser included, is told to ask a moderator, who removes it so the player can answer again.
    if (isGovernorId(governorId) && (await store.byGovernor(planId, governorId))) {
      log.info("Survey answer refused: the Governor ID has answered", { plan: planId });
      return { status: "taken" };
    }

    // Governor ID: the lookup token from the form, else one fresh lookup (fail-open).
    let verified: GovernorProfile | null = null;
    const token = formData.get(FIELD.token);
    if (typeof token === "string" && token) {
      const proof = verifyGovernor(token, tokenScope(planId), now, kvkSessionSecret());
      if (proof && proof.governorId === governorId) verified = proof;
    }
    if (!verified && isGovernorId(governorId) && mightPulseConfigured()) {
      // Bounded: the player is waiting on the button; by now MightPulse usually has the player from the earlier lookup.
      const result = await fetchGovernor(governorId, { timeoutMs: 15_000 });
      if (result.status === "unknown") return { status: "unknownGovernor" };
      if (result.status === "found") {
        if (!(await inThisKingdom(result.profile))) return { status: "unknownGovernor" };
        verified = result.profile;
      }
    }

    const alliances = await getAlliances();
    const parsed = parseJoinerForm(formData, {
      slots: survey.hours.slots,
      heroIds: survey.heroes.map((hero) => hero.id),
      allianceTags: alliances.map((alliance) => alliance.tag),
      verified: verified ? { name: verified.name, allianceTag: verified.allianceTag } : null,
    });
    if (!parsed.ok) return { status: "invalid", errors: parsed.errors };
    const answer = parsed.value;
    const values = {
      gameName: answer.gameName,
      allianceTag: answer.allianceTag,
      verified: verified !== null,
      power: verified?.power ?? null,
      hours: answer.hours,
      troops: answer.troops,
      heroes: answer.heroes,
      autoHelp: answer.autoHelp,
      marchCapacity: answer.marchCapacity,
      marchBuff: answer.marchBuff,
      rallyCapacity: answer.rallyCapacity,
      note: answer.note,
      locale: answer.locale,
    };

    if ((await store.count(planId)) >= MAX_RESPONSES_PER_PLAN) {
      log.warn("Survey answer refused: the survey is full", { plan: planId, max: MAX_RESPONSES_PER_PLAN });
      return { status: "full" };
    }
    // New answers one address may store in a day: a Governor ID nobody can check is accepted.
    const fresh = await takeTry(`joiners:new:${planId}:${addressHash(requestHeaders)}`, now, NEW_ENTRY_POLICY);
    if (!fresh.allowed) {
      log.warn("Survey answer refused: too many answers from one address", { plan: planId, waitMs: fresh.retryAt - now });
      return { status: "throttled", retryAt: fresh.retryAt };
    }
    const stored = await store.insert({ planId, governorId: answer.governorId, ...values, deviceHash: device });
    // Two browsers at the same instant: the other one's answer stands.
    if (stored === "duplicate") return { status: "taken" };
    await clearThrottle(submitScope);
    log.info("Survey answer saved", { plan: planId, verified: verified !== null, hours: answer.hours.length, heroes: answer.heroes.length, noteChars: answer.note.length });
    return { status: "ok", mine: mineOf(await store.byDevice(planId, device), survey) };
  } catch (error) {
    log.error("Saving a survey answer failed", { plan: planId, error: problem(error) });
    return { status: "unavailable" };
  }
}
