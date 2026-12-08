import { checkAccess } from "@/lib/auth/server";
import { missingTable } from "@/lib/content/image-store";
import type { Localized } from "@/lib/i18n/localized";
import { createLogger } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { pendingColumns } from "./translation";

/**
 * The season recaps as the admin area reads them (server only, uncached,
 * service role): every recap, drafts included. Every loader checks the role
 * itself, since a page renders in parallel with its layouts.
 */

const log = createLogger("admin");

export interface AdminRecap {
  id: string;
  number: number;
  title: Localized;
  body: Localized;
  /** The Markdown per language. */
  bodySource: Localized;
  sourceUrl: string;
  published: boolean;
  updatedAt: string;
  /** Columns the pipeline still has to translate. */
  pending: string[];
}

function mapRecap(row: Record<string, unknown>): AdminRecap {
  return {
    id: String(row.id),
    number: Number(row.kvk_number),
    title: (row.title ?? {}) as Localized,
    body: (row.body ?? {}) as Localized,
    bodySource: (row.body_source ?? {}) as Localized,
    sourceUrl: typeof row.source_url === "string" ? row.source_url : "",
    published: row.published !== false,
    updatedAt: String(row.updated_at ?? ""),
    pending: pendingColumns("kvk_recaps", row),
  };
}

async function allowed(what: string): Promise<boolean> {
  const access = await checkAccess("moderator");
  if ("denied" in access) {
    log.warn("Admin data requested without access", { what, reason: access.denied });
    return false;
  }
  return true;
}

/** Every recap, newest KvK first; null when the database can't be read, "missing" before migration 0037. */
export async function listRecaps(): Promise<AdminRecap[] | "missing" | null> {
  if (!(await allowed("listRecaps"))) return null;
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await createAdminClient().from("kvk_recaps").select("*").order("kvk_number", { ascending: false });
  if (error) {
    if (missingTable(error)) return "missing";
    log.error("Reading the KvK recaps failed", { error: error.message, code: error.code });
    return null;
  }
  return (data ?? []).map(mapRecap);
}

export async function getRecapForEditing(id: string): Promise<AdminRecap | null> {
  if (!(await allowed("getRecapForEditing"))) return null;
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await createAdminClient().from("kvk_recaps").select("*").eq("id", id).maybeSingle();
  if (error) {
    log.error("Reading a KvK recap failed", { error: error.message, code: error.code });
    return null;
  }
  return data ? mapRecap(data) : null;
}
