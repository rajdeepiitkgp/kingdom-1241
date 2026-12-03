// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { audit } from "@/lib/admin/audit";
import { getJoinersAdmin } from "@/lib/admin/joiners-data";
import { checkAccess } from "@/lib/auth/server";
import { pick } from "@/lib/i18n/localized";
import { joinerMemory } from "@/lib/joiners/store";
import { responseRows } from "@/lib/joiners/survey";
import { createLogger, requestId } from "@/lib/log";
import { toCsv } from "@/lib/retro/csv";

/**
 * CSV download of the active battle's joiner survey for moderators and up:
 * the council plans the rallies from it, so it carries names and Governor IDs.
 * Under the admin path so the proxy refreshes the session for it.
 */
export async function GET(request: Request) {
  const reqId = requestId(request);
  const log = createLogger("admin").child({ reqId });
  const headers: Record<string, string> = { "x-request-id": reqId, "cache-control": "no-store" };
  const access = await checkAccess("moderator");
  if ("denied" in access) return new Response(access.denied === "signed_out" ? "Sign in first." : "No permission.", { status: access.denied === "signed_out" ? 401 : 403, headers });

  const data = await getJoinersAdmin();
  if (!data?.survey || !data.available) return new Response("Not found.", { status: 404, headers });
  const { survey, responses } = data;
  const csv = toCsv(responseRows(responses, survey.hours.slots, survey.heroes.map((hero) => ({ id: hero.id, name: pick(hero.name, "en") }))));
  if (!joinerMemory()) await audit(access.user, "joiners.export", "kvk_joiner_responses", survey.battle.planId, { rows: responses.length });
  log.info("Joiner survey exported", { plan: survey.battle.planId, rows: responses.length });
  const day = survey.battle.battleAt?.slice(0, 10) ?? "battle";
  return new Response(csv, {
    headers: { ...headers, "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="joiner-survey-${day}.csv"` },
  });
}
