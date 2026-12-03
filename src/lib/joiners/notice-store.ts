// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { introSourceUnchanged, localizedUpdate } from "@/lib/admin/forms";
import { markdownToHtml } from "@/lib/html";
import type { Localized } from "@/lib/i18n/localized";
import { createLogger } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import type { StoredNotice } from "./notice";
import { joinerMemory } from "./store";

/**
 * The translated copy of the council's note (server only): table
 * kvk_joiner_notices, service role. Never throws: without the table (a deploy
 * ahead of migration 0033), a database or with the memory store there is no
 * row, and the survey shows the note as it was written.
 */

const TABLE = "kvk_joiner_notices";
const log = createLogger("joiners");
const usable = (): boolean => !joinerMemory() && isSupabaseAdminConfigured();
const message = (error: unknown): string => (error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error));

/** The row as the pipeline's helpers want it (pendingColumns reads `intro` and `source_hash`). */
export type NoticeRow = StoredNotice & { raw: Record<string, unknown> };

export async function readNotice(planId: string): Promise<NoticeRow | null> {
  if (!usable()) return null;
  try {
    const { data, error } = await createAdminClient().from(TABLE).select("id, intro, intro_source, source_hash").eq("plan_id", planId).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return { id: String(data.id), intro: (data.intro ?? {}) as Localized, introSource: (data.intro_source ?? {}) as Localized, raw: data as Record<string, unknown> };
  } catch (error) {
    log.warn("Could not read the survey note's translations", { plan: planId, error: message(error) });
    return null;
  }
}

/**
 * Keeps the row in step with the note just saved: an unchanged English text
 * keeps its translations, a changed one drops them (the pipeline refills them
 * through the table's webhook), an empty note removes the row. False when the
 * row couldn't be written: the note then shows untranslated.
 */
export async function saveNotice(planId: string, markdown: string): Promise<boolean> {
  if (!usable()) return false;
  try {
    const admin = createAdminClient();
    if (!markdown) {
      const { error } = await admin.from(TABLE).delete().eq("plan_id", planId);
      if (error) throw error;
      return true;
    }
    const existing = await readNotice(planId);
    if (existing && introSourceUnchanged(markdown, existing.introSource.en ?? "")) return true;
    const row = { intro: localizedUpdate(existing?.intro, markdownToHtml(markdown)), intro_source: { en: markdown } };
    const { error } = existing ? await admin.from(TABLE).update(row).eq("id", existing.id) : await admin.from(TABLE).insert({ ...row, plan_id: planId });
    if (error) throw error;
    return true;
  } catch (error) {
    log.warn("Could not store the survey note for translation", { plan: planId, error: message(error) });
    return false;
  }
}
