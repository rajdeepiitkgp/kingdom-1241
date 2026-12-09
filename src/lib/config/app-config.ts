import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The owner's settings (table `app_config`, migration 0016): one JSON value
 * per key, read and written with the service role from server code only;
 * visitors can't read the table. Each feature parses its own value
 * tolerantly, so a missing row or table means "the defaults".
 */

export type ConfigKey =
  | "rally_sync_capacity"
  | "translation"
  | "password_rules"
  | "feedback_defaults"
  | "alliance_sync"
  | "gift_code_sync"
  | "last_backup"
  | "last_prune"
  | "last_expiry_check"
  /** The council's KvK prep buff days per round (set by moderators on /admin/prep). */
  | "prep_schedule"
  /** The ministry sign-ups: which rounds are open and the deadline of each buff day (set by moderators on /admin/ministry). */
  | "ministry"
  /** The joiner survey: per battle plan, whether it is open and which heroes it asks about (set by moderators on /admin/joiners). */
  | "joiner_survey"
  /** The battle groups: per battle plan, who joins whose rally or garrison (set by moderators on /admin/joiners/groups). */
  | "joiner_groups"
  /** The KvK status page: the kingdom's pairings from kingshot.net and both kingdoms' numbers from MightPulse (src/lib/kvk/record). */
  | "kvk_record";

/** The stored value, or null when there is none. Errors (a missing table included) are thrown for the caller to judge. */
export async function readConfig(supabase: SupabaseClient, key: ConfigKey): Promise<unknown> {
  const { data, error } = await supabase.from("app_config").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
}

export async function writeConfig(supabase: SupabaseClient, key: ConfigKey, value: unknown): Promise<void> {
  const { error } = await supabase.from("app_config").upsert({ key, value });
  if (error) throw error;
}

/** A setting as it was read, with the stamp of its last write (null: no row yet). */
export interface ConfigRead {
  value: unknown;
  updatedAt: string | null;
}

/** Like `readConfig`, with what `writeConfigIf` needs to tell whether someone wrote in between. */
export async function readConfigRow(supabase: SupabaseClient, key: ConfigKey): Promise<ConfigRead> {
  const { data, error } = await supabase.from("app_config").select("value, updated_at").eq("key", key).maybeSingle();
  if (error) throw error;
  return { value: data?.value ?? null, updatedAt: (data?.updated_at as string | undefined) ?? null };
}

/**
 * Writes a setting only while it is still as `read` found it (a compare-and-swap
 * on `updated_at`; a row that didn't exist is only inserted). False: someone
 * else saved since, and nothing was written. For settings that are read,
 * changed in part and written back whole, where a plain write would undo the
 * other save without a word.
 */
export async function writeConfigIf(supabase: SupabaseClient, key: ConfigKey, value: unknown, read: ConfigRead): Promise<boolean> {
  const table = supabase.from("app_config");
  const write = read.updatedAt
    ? table.update({ value }).eq("key", key).eq("updated_at", read.updatedAt).select("key")
    : table.upsert({ key, value }, { onConflict: "key", ignoreDuplicates: true }).select("key");
  const { data, error } = await write;
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}
