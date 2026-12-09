// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { UiKey } from "@/content/seed/ui-strings";
import { type Tour, uiStep } from "@/lib/tour/tour";
import { lock } from "./shared";

/** The battle groups (/kvk/groups), behind the battle plan's password: locked, the tour is the password step; unlocked, "Where do I go?", the groups and their filter, or that none are published. */
export const KVK_GROUPS_TOUR: Tour<UiKey> = {
  id: "kvk-groups",
  version: 2,
  steps: [
    uiStep("kvk-unlock", "kvk.unlock"),
    uiStep("joiners-groups-mine", "groups.mine", "joiners.groups.mine.title"),
    uiStep("joiners-groups", "groups.list", "joiners.groups.all"),
    uiStep("joiners-groups-find", "groups.find", "joiners.groups.group"),
    uiStep("groups-none", "groups.none"),
    lock,
  ],
};
