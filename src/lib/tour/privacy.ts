import type { UiKey } from "@/content/seed/ui-strings";
import { type Tour, uiStep } from "./tour";

/** The privacy page's guided tour: the summary, what the forms ask for, how long things are kept and whom to ask. */
export const PRIVACY_TOUR: Tour<UiKey> = {
  id: "privacy",
  version: 1,
  steps: [
    uiStep("privacy-short", "privacy.short", "privacy.short.title"),
    uiStep("privacy-forms", "privacy.forms", "privacy.forms.title"),
    uiStep("privacy-keep", "privacy.keep", "privacy.keep.title"),
    uiStep("privacy-contact", "privacy.contact", "privacy.contact.title"),
  ],
};
