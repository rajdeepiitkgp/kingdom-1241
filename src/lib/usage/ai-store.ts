// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createLogger } from "@/lib/log";
import { readAll } from "@/lib/supabase/read-all";
import { type AiRun, KEEP_RUNS, parseAiRun, SUMMARY_WINDOW, type TokenMeter } from "./ai-runs";

/**
 * The rows behind the Usage tab's AI tokens (table `ai_runs`, migration 0040;
 * service role only). Framework-free, so the scripts can import it. Noting a
 * run never fails the run, and a database without the table yet (the deploy
 * runs ahead of its migration) counts as nothing noted.
 */

const log = createLogger("usage");

const missingTable = (error: { code?: string }): boolean => error.code === "42P01" || error.code === "PGRST205";

export interface AiRunNote extends TokenMeter {
  job: string;
  model: string;
  target?: string | null;
}

/** Notes a run that called the model. One that made no request (everything was up to date) leaves no row. Never throws. */
export async function recordAiRun(admin: SupabaseClient, run: AiRunNote): Promise<void> {
  if (run.requests <= 0) return;
  try {
    const { error } = await admin.from("ai_runs").insert({
      job: run.job,
      model: run.model.slice(0, 100),
      target: run.target ? run.target.slice(0, 80) : null,
      requests: run.requests,
      input_tokens: run.inputTokens,
      output_tokens: run.outputTokens,
    });
    if (error && !missingTable(error)) log.warn("Could not note an AI run", { job: run.job, code: error.code, error: error.message });
  } catch (error) {
    log.warn("Could not note an AI run", { job: run.job, error: error instanceof Error ? error.message : String(error) });
  }
}

/** The runs of the last 30 days, or null when they can't be read (the table is still on its way, or the database didn't answer). */
export async function readAiRuns(admin: SupabaseClient, now: number): Promise<AiRun[] | null> {
  const since = new Date(now - SUMMARY_WINDOW).toISOString();
  try {
    const rows = await readAll<unknown>((from, to) =>
      admin.from("ai_runs").select("id, at, job, model, target, requests, input_tokens, output_tokens").gte("at", since).order("id").range(from, to),
    );
    return rows.flatMap((row) => parseAiRun(row) ?? []);
  } catch (error) {
    log.warn("Could not read the AI runs", { error: error instanceof Error ? error.message : String(error) });
    return null;
  }
}

/** Deletes the runs older than 90 days (`npm run prune`). Returns how many went. */
export async function pruneAiRuns(admin: SupabaseClient, now: Date, options: { dryRun?: boolean } = {}): Promise<number> {
  const before = new Date(now.getTime() - KEEP_RUNS).toISOString();
  if (options.dryRun) {
    const { count, error } = await admin.from("ai_runs").select("id", { count: "exact", head: true }).lt("at", before);
    if (error) return missingTable(error) ? 0 : fail(error);
    return count ?? 0;
  }
  const { data, error } = await admin.from("ai_runs").delete().lt("at", before).select("id");
  if (error) return missingTable(error) ? 0 : fail(error);
  return data?.length ?? 0;
}

function fail(error: { message: string }): never {
  throw new Error(`ai_runs: ${error.message}`);
}
