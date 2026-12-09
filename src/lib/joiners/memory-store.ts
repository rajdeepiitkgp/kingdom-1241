// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { randomUUID } from "node:crypto";
import { SEED_HEROES } from "@/content/seed/heroes";
import { SEED_KVK_PLAN } from "@/content/seed/kvk";
import type { JoinerStore, StoredResponse } from "./store-types";
import type { MarchBuff, SurveySettingsMap, TgLevel, Tier } from "./survey";

/**
 * The joiner survey without a database, for reviewing the pages locally and
 * for the browser tests (JOINER_STORE=memory; ignored on Vercel). Everything
 * lives in this server process and vanishes on restart.
 *
 * The survey of the seed battle plan is open, asks about four heroes of the
 * catalogue (a demo pick, not the council's) and holds a handful of demo
 * players, so the council's overview has something to count.
 */

interface Memory {
  settings: SurveySettingsMap;
  responses: Map<string, StoredResponse>;
}

// Server Actions and pages are separate bundles: one copy on globalThis.
const holder = globalThis as typeof globalThis & { __joinerMemory?: Memory };

const heroId = (slug: string): string => SEED_HEROES.find((hero) => hero.slug === slug)?.id ?? slug;
/** The demo survey's heroes. */
export const DEMO_HEROES = ["amadeus", "chenko", "amane", "yeonwoo"].map(heroId);

type Demo = { name: string; tag: string | null; power: number; hours: number[]; troops: Array<[Tier, TgLevel]>; heroes: string[]; autoHelp: boolean; march: number; buff?: MarchBuff; rally?: number; note?: string };

const ALL = [720, 780, 840, 900, 960];
const DEMO: Demo[] = [
  { name: "Aurelia", tag: "NAM", power: 182_400_000, hours: ALL, troops: [["t11", 8], ["t11", 7], ["t10", 6]], heroes: ["amadeus", "chenko"], autoHelp: true, march: 180_000, rally: 1_400_000 },
  { name: "Borin", tag: "NAM", power: 96_300_000, hours: [720, 780, 840], troops: [["t10", 6], ["t10", 5], ["t10", 5]], heroes: ["chenko"], autoHelp: false, march: 120_000, note: "Demo note: I have to leave after the third hour." },
  { name: "Cyra", tag: "Nam", power: 61_750_000, hours: [840, 900, 960], troops: [["t10", 5], ["below", 0], ["t10", 5]], heroes: ["amane"], autoHelp: false, march: 95_000 },
  { name: "Dmitri", tag: "NAM", power: 143_900_000, hours: ALL, troops: [["t11", 7], ["t11", 8], ["t11", 7]], heroes: ["chenko", "amane", "yeonwoo"], autoHelp: true, march: 165_000, buff: 20 },
  { name: "Eun-ji", tag: null, power: 38_200_000, hours: [780, 840], troops: [["below", 0], ["t10", 0], ["below", 0]], heroes: [], autoHelp: false, march: 60_000 },
  { name: "Farid", tag: "Nam", power: 77_000_000, hours: [720, 960], troops: [["t10", 6], ["t10", 6], ["t11", 5]], heroes: ["yeonwoo"], autoHelp: true, march: 110_000 },
];

function demoResponses(): StoredResponse[] {
  return DEMO.map((player, index) => {
    const at = new Date(Date.UTC(2026, 11, 1, 8, index * 7)).toISOString();
    const [infantry, cavalry, archers] = player.troops.map(([tier, tg]) => ({ tier, tg }));
    return {
      id: randomUUID(),
      planId: SEED_KVK_PLAN.id,
      governorId: String(40_000_001 + index),
      gameName: player.name,
      allianceTag: player.tag,
      verified: true,
      power: player.power,
      hours: player.hours,
      troops: { infantry, cavalry, archers },
      heroes: player.heroes.map(heroId),
      autoHelp: player.autoHelp,
      marchCapacity: player.march,
      marchBuff: player.buff ?? 0,
      rallyCapacity: player.rally ?? null,
      note: player.note ?? "",
      deviceHash: null,
      locale: "en",
      createdAt: at,
      updatedAt: at,
    };
  });
}

/** A placeholder note of the council for the local review and the browser tests. */
export const DEMO_NOTICE = "**Demo note:** the teams are announced the evening before the battle.\n\nBattle day: {{date}}\n\n> Can't play? Say so below and put up a shield.";

function memory(): Memory {
  if (!holder.__joinerMemory) {
    holder.__joinerMemory = {
      settings: { [SEED_KVK_PLAN.id]: { open: true, heroes: DEMO_HEROES, notice: DEMO_NOTICE, deadline: null } },
      responses: new Map(demoResponses().map((response) => [response.id, response])),
    };
  }
  return holder.__joinerMemory;
}

export function memoryJoinerStore(): JoinerStore {
  const state = memory();
  const ofPlan = (planId: string) => [...state.responses.values()].filter((row) => row.planId === planId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return {
    async settings() {
      return state.settings;
    },
    async saveSettings(value) {
      state.settings = value.plans;
    },
    async list(planId) {
      return ofPlan(planId);
    },
    async count(planId) {
      return ofPlan(planId).length;
    },
    async get(id) {
      return state.responses.get(id) ?? null;
    },
    async byGovernor(planId, governorId) {
      return ofPlan(planId).find((row) => row.governorId === governorId) ?? null;
    },
    async byDevice(planId, deviceHash) {
      return ofPlan(planId).filter((row) => row.deviceHash === deviceHash);
    },
    async insert(row) {
      if (ofPlan(row.planId).some((existing) => existing.governorId === row.governorId)) return "duplicate";
      const now = new Date().toISOString();
      const stored: StoredResponse = { ...row, id: randomUUID(), createdAt: now, updatedAt: now };
      state.responses.set(stored.id, stored);
      return stored;
    },
    async remove(id) {
      return state.responses.delete(id);
    },
    async removeAll(planId) {
      const rows = ofPlan(planId);
      for (const row of rows) state.responses.delete(row.id);
      return rows.length;
    },
  };
}
