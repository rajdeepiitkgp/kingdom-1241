// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { randomUUID } from "node:crypto";
import { SEED_KVK_PLAN } from "@/content/seed/kvk";
import { type ConfigRead, readConfigRow, writeConfigIf } from "@/lib/config/app-config";
import { createLogger } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { type Change, type GroupMember, type GroupsMap, NO_GROUPS, parseGroupsState, type PlanGroups, withPlanGroups } from "./groups";
import { DEMO_HEROES, memoryJoinerStore } from "./memory-store";
import { joinerMemory } from "./store";

/**
 * Storage of the battle groups (server only): one app_config value,
 * `joiner_groups`, through the service role, or this server process's memory
 * for local review and the browser tests (JOINER_STORE=memory, never on
 * Vercel). A change reads the value, applies a pure function of groups.ts and
 * writes it back only while nobody else wrote in between.
 */

const log = createLogger("joiners");

const holder = globalThis as typeof globalThis & { __joinerGroups?: GroupsMap };

/** The demo groups of the seed plan: published, with players of the demo survey and two typed by hand. */
async function memoryGroups(): Promise<GroupsMap> {
  if (!holder.__joinerGroups) {
    const players = await memoryJoinerStore().list(SEED_KVK_PLAN.id);
    const none = { send: null, troops: null, only: null, reserve: false };
    const member = (index: number, extra: Partial<Pick<GroupMember, "send" | "troops" | "only" | "reserve" | "hold" | "hero" | "holdHero">> = {}) => {
      const row = players[index];
      return row ? [{ id: randomUUID(), name: row.gameName, tag: row.allianceTag, responseId: row.id, ...none, ...extra }] : [];
    };
    const byHand = (name: string, tag: string | null, extra: Partial<Pick<GroupMember, "send" | "troops" | "only" | "reserve" | "hold" | "hero" | "holdHero">> = {}) => ({ id: randomUUID(), name, tag, responseId: null, ...none, ...extra });
    holder.__joinerGroups = {
      [SEED_KVK_PLAN.id]: {
        published: true,
        skip: [],
        // Two Chenko in an attack, an Amane in a defence: the players below are told who brings which.
        heroes: { rally: [DEMO_HEROES[1], DEMO_HEROES[1], DEMO_HEROES[2], DEMO_HEROES[2]], garrison: [DEMO_HEROES[2]] },
        groups: [
          {
            id: randomUUID(),
            kind: "rally",
            place: "castle",
            team: "kvk",
            name: "Demo rally one",
            note: "Demo: first rally on the castle",
            ratio: { infantry: 50, cavalry: 20, archers: 30 },
            // When the rally takes the castle the same players defend it, with more infantry.
            holdRatio: { infantry: 60, cavalry: 20, archers: 20 },
            // Numbers for every player: 300,000 troops at 50/20/30.
            capacity: 300_000,
            leader: null,
            leaderMarch: null,
            leaderBuff: false,
            maxEach: 150_000,
            minTier: "below",
            minTg: 0,
            members: [
              ...member(0, { troops: { infantry: 100_000, cavalry: 0, archers: 0 }, hold: { infantry: 100_000, cavalry: 0, archers: 0 }, hero: DEMO_HEROES[1] }),
              ...member(1, { troops: { infantry: 0, cavalry: 10_000, archers: 90_000 }, hold: { infantry: 30_000, cavalry: 10_000, archers: 60_000 }, hero: DEMO_HEROES[1], holdHero: DEMO_HEROES[2] }),
              // Everyone carries a hero of the line-up, in its proportion, so the mix holds when one of the first players is absent.
              byHand("Greta", "NAM", { troops: { infantry: 50_000, cavalry: 50_000, archers: 0 }, hold: { infantry: 50_000, cavalry: 30_000, archers: 20_000 }, hero: DEMO_HEROES[2] }),
              // A reserve steps in when someone is missing, and knows what to bring then.
              byHand("Ingrid", "NAM", { reserve: true, troops: { infantry: 50_000, cavalry: 20_000, archers: 30_000 }, hold: { infantry: 60_000, cavalry: 20_000, archers: 20_000 }, hero: DEMO_HEROES[2] }),
            ],
          },
          // Percentages only: one player sends nothing but archers.
          { id: randomUUID(), kind: "rally", place: "turret", team: "tmp", name: "Demo rally two", note: "", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below", minTg: 0, members: [...member(3, { send: { infantry: 0, cavalry: 0, archers: 100 } }), ...member(0), byHand("Hakon", null)] },
          { id: randomUUID(), kind: "garrison", place: "castle", team: "kvk", name: "Demo garrison", note: "Demo: holds the castle", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below", minTg: 0, members: [...member(2)] },
        ],
      },
    };
  }
  return holder.__joinerGroups;
}

export const groupsAvailable = (): boolean => joinerMemory() || isSupabaseAdminConfigured();

/** A plan's groups; none when there are none, there is no database or the read failed (logged). */
export async function readGroups(planId: string): Promise<PlanGroups> {
  try {
    if (joinerMemory()) return (await memoryGroups())[planId] ?? NO_GROUPS;
    if (!isSupabaseAdminConfigured()) return NO_GROUPS;
    const { value } = await readConfigRow(createAdminClient(), "joiner_groups");
    return parseGroupsState(value)[planId] ?? NO_GROUPS;
  } catch (error) {
    const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
    // A render Next gave up on (a visitor who navigated away, the development server's trial prerender) aborts its
    // requests: nothing is wrong and nobody sees the answer, and the logger's clock would count as an unstable
    // value in that prerender (the development overlay's "new Date() while prerendering").
    if (!/abort/iu.test(message)) log.warn("Could not read the battle groups", { plan: planId, error: message });
    return NO_GROUPS;
  }
}

export type ChangeResult = { status: "saved"; before: PlanGroups; after: PlanGroups } | { status: "refused"; error: string } | { status: "clash" } | { status: "unavailable" };

/** Applies one change to a plan's groups. Throws on a database problem; `clash` when someone else saved in the same moment. */
export async function changeGroups(planId: string, change: (plan: PlanGroups) => Change): Promise<ChangeResult> {
  if (joinerMemory()) {
    const stored = await memoryGroups();
    const before = stored[planId] ?? NO_GROUPS;
    const next = change(before);
    if (!next.ok) return { status: "refused", error: next.error };
    holder.__joinerGroups = withPlanGroups(stored, planId, next.value).plans;
    return { status: "saved", before, after: next.value };
  }
  if (!isSupabaseAdminConfigured()) return { status: "unavailable" };
  const supabase = createAdminClient();
  const read: ConfigRead = await readConfigRow(supabase, "joiner_groups");
  const stored = parseGroupsState(read.value);
  const before = stored[planId] ?? NO_GROUPS;
  const next = change(before);
  if (!next.ok) return { status: "refused", error: next.error };
  const written = await writeConfigIf(supabase, "joiner_groups", withPlanGroups(stored, planId, next.value), read);
  return written ? { status: "saved", before, after: next.value } : { status: "clash" };
}
