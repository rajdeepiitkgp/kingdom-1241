// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { SupabaseClient } from "@supabase/supabase-js";
import { KEEP_ANSWERS } from "./survey";

/**
 * Deletes the joiner-survey answers of battles that started more than 30 days
 * ago. Run by `npm run prune` (the Maintenance task `prune`, daily).
 * Framework-free so the script can import it. A database without the table
 * yet (the deploy runs ahead of migration 0032) counts as nothing to delete.
 */
export async function pruneOldAnswers(admin: SupabaseClient, now: Date, options: { dryRun?: boolean } = {}): Promise<number> {
  const before = new Date(now.getTime() - KEEP_ANSWERS).toISOString();
  const plans = await admin.from("kvk_plans").select("id").lt("battle_at", before).limit(1000);
  if (plans.error) fail(plans.error);
  const ids = (plans.data ?? []).map((plan) => plan.id as string);
  if (ids.length === 0) return 0;
  if (options.dryRun) {
    const { count, error } = await admin.from("kvk_joiner_responses").select("id", { count: "exact", head: true }).in("plan_id", ids);
    if (error) return missingTable(error) ? 0 : fail(error);
    return count ?? 0;
  }
  const { data, error } = await admin.from("kvk_joiner_responses").delete().in("plan_id", ids).select("id");
  if (error) return missingTable(error) ? 0 : fail(error);
  return data?.length ?? 0;
}

const missingTable = (error: { code?: string }): boolean => error.code === "42P01" || error.code === "PGRST205";

function fail(error: { message: string }): never {
  throw new Error(`kvk_joiner_responses: ${error.message}`);
}
