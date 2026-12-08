// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { UiKey } from "@/content/seed/ui-strings";
import { type Tour, uiStep } from "./tour";

/**
 * The Tools page's guided tour: the way to Rally Sync (which has its own
 * guides in its rooms) and the two calculators, each as what you type and
 * what it tells you.
 */
export const TOOLS_TOUR: Tour<UiKey> = {
  id: "tools",
  version: 1,
  steps: [
    uiStep("tools-sync", "tools.sync", "sync.title"),
    uiStep("tools-refill", "tools.refill", "tools.refill.title"),
    uiStep("tools-refill-inputs", "tools.refillInputs"),
    uiStep("tools-refill-result", "tools.refillResult", "tools.refill.toSend"),
    uiStep("tools-pack", "tools.pack", "tools.pack.title"),
    uiStep("tools-pack-inputs", "tools.packContents", "tools.pack.contents"),
    uiStep("tools-pack-result", "tools.packResult", "tools.pack.valuePercent"),
  ],
};
