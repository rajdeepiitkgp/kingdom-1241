// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { UiKey } from "@/content/seed/ui-strings";
import { type Tour, uiStep } from "@/lib/tour/tour";
import { lock } from "./shared";

/** The joiner survey (/kvk/joiners), behind the battle plan's password: locked, the tour is the password step; unlocked, it walks through the battle and the questions. */
export const KVK_JOINERS_TOUR: Tour<UiKey> = {
  id: "kvk-joiners",
  version: 4,
  steps: [
    uiStep("kvk-unlock", "kvk.unlock"),
    uiStep("joiners-battle", "joiners.battle"),
    uiStep("joiners-deadline", "joiners.deadline"),
    lock,
    uiStep("joiners-groups-link", "joiners.groupsLink", "joiners.groups.open"),
    uiStep("joiners-mine", "joiners.mine", "joiners.mine.title"),
    uiStep("joiners-you", "joiners.you", "joiners.you"),
    uiStep("joiners-hours", "joiners.hours", "joiners.hours.title"),
    uiStep("joiners-troops", "joiners.troops", "joiners.troops.title"),
    uiStep("joiners-heroes", "joiners.heroes", "joiners.heroes.title"),
    uiStep("joiners-auto-help", "joiners.autoHelp", "joiners.autoHelp.title"),
    uiStep("joiners-march", "joiners.march", "joiners.march.title"),
    uiStep("joiners-lead", "joiners.lead", "joiners.lead.title"),
    uiStep("joiners-note", "joiners.note", "joiners.note.title"),
    uiStep("joiners-send", "joiners.send", "joiners.submit"),
  ],
};
