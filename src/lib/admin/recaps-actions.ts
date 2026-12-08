"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminPath } from "@/lib/auth/paths";
import { checkAccess } from "@/lib/auth/server";
import { CACHE_TAGS, routesForTag } from "@/lib/data/cache-tags";
import type { Localized } from "@/lib/i18n/localized";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { actionLogger, denied, failed, invalid } from "./action-helpers";
import type { ActionState } from "./action-state";
import { audit } from "./audit";
import { bodyColumns, GONE, NO_DATABASE, uniqueViolation } from "./content-write";
import { localeField, localizedUpdate, uuidField } from "./forms";
import { parseRecapForm } from "./recap-forms";

/**
 * Server Actions of the season recaps (moderators and up): one recap per KvK,
 * written in English and translated by the pipeline. Every write is audited
 * and expires the KvK status pages.
 */

function recapsChanged(locale: string) {
  updateTag(CACHE_TAGS.kvkRecord);
  for (const route of routesForTag(CACHE_TAGS.kvkRecord)) revalidatePath(route, "page");
  revalidatePath(adminPath(locale, "/kvk-recaps"));
}

type ExistingRecap = { title: Localized; body: Localized; body_source?: Localized | null };

export async function saveRecap(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const access = await checkAccess("moderator");
  if ("denied" in access) return denied(access.denied);
  const log = await actionLogger();
  const locale = localeField(formData);
  const id = uuidField(formData, "id");
  const parsed = parseRecapForm(formData);
  if (!parsed.ok) return invalid(parsed.errors);
  if (!isSupabaseAdminConfigured()) return NO_DATABASE;
  const input = parsed.value;
  const admin = createAdminClient();

  let existing: ExistingRecap | null = null;
  if (id) {
    const { data, error } = await admin.from("kvk_recaps").select("*").eq("id", id).maybeSingle();
    if (error) return failed(log, "Reading the recap", error);
    if (!data) return GONE;
    existing = data as ExistingRecap;
  }

  const row = {
    kvk_number: input.number,
    title: localizedUpdate(existing?.title, input.title),
    ...bodyColumns(existing, input.bodySource),
    source_url: input.sourceUrl,
    published: input.published,
  };
  const result = id
    ? await admin.from("kvk_recaps").update(row).eq("id", id).select("id").single()
    : await admin.from("kvk_recaps").insert(row).select("id").single();
  if (result.error) {
    if (uniqueViolation(result.error)) return invalid({ number: `KvK #${input.number} already has a recap. Open that one from the list instead.` });
    return failed(log, "Saving the recap", result.error);
  }

  const savedId = String(result.data.id);
  await audit(access.user, id ? "kvk_recap.edit" : "kvk_recap.add", "kvk_recaps", savedId, { number: input.number, title: input.title, published: input.published });
  recapsChanged(locale);
  if (!id) redirect(adminPath(locale, `/kvk-recaps/${savedId}?created=${input.published ? "live" : "draft"}`));
  return {
    status: "saved",
    message: input.published ? "Saved. Players see it on the KvK status page within seconds; other languages follow within a minute." : "Saved as a draft: players don't see it.",
  };
}

export async function deleteRecap(formData: FormData): Promise<void> {
  const locale = localeField(formData);
  const access = await checkAccess("moderator");
  if ("denied" in access) redirect(adminPath(locale, "/kvk-recaps?error=forbidden"));
  const id = uuidField(formData, "id");
  if (!id) redirect(adminPath(locale, "/kvk-recaps"));
  const log = await actionLogger();
  const { data, error } = await createAdminClient().from("kvk_recaps").delete().eq("id", id).select("kvk_number");
  if (error) {
    log.error("Deleting the recap failed", { error: error.message, code: error.code });
    redirect(adminPath(locale, "/kvk-recaps?error=delete"));
  }
  if (data?.length) await audit(access.user, "kvk_recap.delete", "kvk_recaps", id, { number: data[0].kvk_number });
  recapsChanged(locale);
  redirect(adminPath(locale, "/kvk-recaps?deleted=1"));
}
