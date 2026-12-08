// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { UiKey } from "@/content/seed/ui-strings";
import { type Tour, uiStep } from "@/lib/tour/tour";

/**
 * KvK status (/kvk/status and one KvK's page, /kvk/status/[number]): public.
 * One tour for both: the overview has the history, a KvK's page the way back,
 * and the prep points show only while the site has them.
 */
export const KVK_STATUS_TOUR: Tour<UiKey> = {
  id: "kvk-status",
  version: 1,
  steps: [
    uiStep("record-back", "record.back", "record.back"),
    uiStep("record-tabs", "record.tabs"),
    uiStep("record-match", "record.match"),
    uiStep("record-points", "record.points", "record.points.title"),
    uiStep("record-compare", "record.compare", "record.compare.title"),
    uiStep("record-radar", "record.radar", "record.radar.title"),
    uiStep("record-strongest", "record.strongest", "record.players"),
    uiStep("record-ranking", "record.ranking", "record.tab.ranking"),
    uiStep("record-recap", "record.recap", "record.tab.recap"),
    uiStep("record-history", "record.history", "record.history.title"),
    uiStep("record-row", "record.row", "record.details"),
    uiStep("record-rivals", "record.rivals", "record.rivals.title"),
    uiStep("record-empty", "record.empty", "record.empty.title"),
  ],
};
