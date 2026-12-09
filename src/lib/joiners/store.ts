// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { SupabaseClient } from "@supabase/supabase-js";
import { readConfig, writeConfig } from "@/lib/config/app-config";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { memoryJoinerStore } from "./memory-store";
import type { JoinerStore, NewResponse, ResponsePatch, StoredResponse } from "./store-types";
import { MAX_RESPONSES_PER_PLAN, parseAutoHelp, parseMarchBuff, parseMarchCapacity, parseRallyCapacity, parseHeroAnswers, parseHours, parseSurveySettings, parseTroops } from "./survey";

export * from "./store-types";

/**
 * Storage of the joiner survey (server only): table kvk_joiner_responses
 * (migration 0032) and the app_config value `joiner_survey` through the
 * service role, or an in-memory store for local review and the browser tests
 * (JOINER_STORE=memory, never on Vercel).
 */

/** The store this deployment uses, or null when there is no database (the page then says no survey is open). */
export function joinerStore(): JoinerStore | null {
  if (joinerMemory()) return memoryJoinerStore();
  return isSupabaseAdminConfigured() ? supabaseStore(createAdminClient()) : null;
}

export const joinerMemory = (): boolean => process.env.JOINER_STORE === "memory" && !process.env.VERCEL;

/** Every column: a deploy may run ahead of migration 0034 or 0039, and a list that names `auto_help` or `march_capacity` would fail until it lands. Server only; nothing of a row leaves it unmapped. */
const COLUMNS = "*";
/** PostgREST and Postgres for "no such column". */
const columnMissing = (error: { code?: string }): boolean => error.code === "PGRST204" || error.code === "42703";
const TABLE = "kvk_joiner_responses";

type Row = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v : "");

export function mapResponseRow(row: Row): StoredResponse {
  const power = typeof row.power === "number" ? row.power : typeof row.power === "string" ? Number(row.power) : Number.NaN;
  return {
    id: text(row.id),
    planId: text(row.plan_id),
    governorId: text(row.governor_id),
    gameName: text(row.game_name),
    allianceTag: typeof row.alliance_tag === "string" && row.alliance_tag ? row.alliance_tag : null,
    verified: row.verified === true,
    power: Number.isFinite(power) && power > 0 ? power : null,
    hours: parseHours(row.hours),
    troops: parseTroops(row.troops),
    heroes: parseHeroAnswers(row.heroes),
    autoHelp: parseAutoHelp(row.auto_help),
    marchCapacity: parseMarchCapacity(row.march_capacity),
    marchBuff: parseMarchBuff(row.march_buff),
    rallyCapacity: parseRallyCapacity(row.rally_capacity),
    note: text(row.note),
    deviceHash: typeof row.device_hash === "string" && row.device_hash ? row.device_hash : null,
    locale: text(row.locale) || "en",
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
  };
}

function columnsOf(patch: ResponsePatch | NewResponse): Row {
  const columns: Row = {};
  if ("planId" in patch) columns.plan_id = patch.planId;
  if ("governorId" in patch) columns.governor_id = patch.governorId;
  if (patch.gameName !== undefined) columns.game_name = patch.gameName;
  if (patch.allianceTag !== undefined) columns.alliance_tag = patch.allianceTag;
  if (patch.verified !== undefined) columns.verified = patch.verified;
  if (patch.power !== undefined) columns.power = patch.power;
  if (patch.hours !== undefined) columns.hours = patch.hours;
  if (patch.troops !== undefined) columns.troops = patch.troops;
  if (patch.heroes !== undefined) columns.heroes = patch.heroes;
  if (patch.autoHelp !== undefined) columns.auto_help = patch.autoHelp;
  if (patch.marchCapacity !== undefined) columns.march_capacity = patch.marchCapacity;
  if (patch.marchBuff !== undefined) columns.march_buff = patch.marchBuff;
  if (patch.rallyCapacity !== undefined) columns.rally_capacity = patch.rallyCapacity;
  if (patch.note !== undefined) columns.note = patch.note;
  if (patch.locale !== undefined) columns.locale = patch.locale;
  if (patch.deviceHash !== undefined) columns.device_hash = patch.deviceHash;
  return columns;
}

function supabaseStore(supabase: SupabaseClient): JoinerStore {
  return {
    async settings() {
      return parseSurveySettings(await readConfig(supabase, "joiner_survey"));
    },
    async saveSettings(value) {
      await writeConfig(supabase, "joiner_survey", value);
    },
    async list(planId) {
      // Above the cap, so a full survey is read whole.
      const { data, error } = await supabase.from(TABLE).select(COLUMNS).eq("plan_id", planId).order("created_at").order("id").limit(MAX_RESPONSES_PER_PLAN + 100);
      if (error) throw error;
      return (data ?? []).map((row) => mapResponseRow(row as unknown as Row));
    },
    async count(planId) {
      const { count, error } = await supabase.from(TABLE).select("id", { count: "exact", head: true }).eq("plan_id", planId);
      if (error) throw error;
      return count ?? 0;
    },
    async get(id) {
      const { data, error } = await supabase.from(TABLE).select(COLUMNS).eq("id", id).maybeSingle();
      if (error) throw error;
      return data ? mapResponseRow(data as unknown as Row) : null;
    },
    async byGovernor(planId, governorId) {
      const { data, error } = await supabase.from(TABLE).select(COLUMNS).eq("plan_id", planId).eq("governor_id", governorId).maybeSingle();
      if (error) throw error;
      return data ? mapResponseRow(data as unknown as Row) : null;
    },
    async byDevice(planId, deviceHash) {
      const { data, error } = await supabase.from(TABLE).select(COLUMNS).eq("plan_id", planId).eq("device_hash", deviceHash).order("created_at").limit(50);
      if (error) throw error;
      return (data ?? []).map((row) => mapResponseRow(row as unknown as Row));
    },
    async insert(row) {
      const columns = columnsOf(row);
      let { data, error } = await supabase.from(TABLE).insert(columns).select(COLUMNS).single();
      if (error && columnMissing(error)) {
        // Before migration 0039 (or 0034): the answer is stored without the newer questions' columns rather than refused, the newest left out first.
        for (const missing of [["march_capacity", "march_buff", "rally_capacity"], ["march_capacity", "march_buff", "rally_capacity", "auto_help"]]) {
          const rest = Object.fromEntries(Object.entries(columns).filter(([name]) => !missing.includes(name)));
          ({ data, error } = await supabase.from(TABLE).insert(rest).select(COLUMNS).single());
          if (!error || !columnMissing(error)) break;
        }
      }
      if (error) {
        if (error.code === "23505") return "duplicate";
        throw error;
      }
      return mapResponseRow(data as unknown as Row);
    },
    async remove(id) {
      const { data, error } = await supabase.from(TABLE).delete().eq("id", id).select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    async removeAll(planId) {
      const { data, error } = await supabase.from(TABLE).delete().eq("plan_id", planId).select("id");
      if (error) throw error;
      return data?.length ?? 0;
    },
  };
}
