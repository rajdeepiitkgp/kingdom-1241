import type { Buff } from "@/lib/kvk/prep";
import { type ResourceField, type Section, slotLabel } from "@/lib/ministry/ministry";

/** The buffs' names on the admin ministry page (English, like the rest of the admin area); shared by its server page and client forms. */
export const BUFF_NAME: Record<Buff, string> = { construction: "Construction", research: "Research", training: "Training" };

/** "Construction + Research" for a day both buffs share. */
export const sectionName = (section: Section): string => section.buffs.map((buff) => BUFF_NAME[buff]).join(" + ");

export const RESOURCE_NAME: Record<ResourceField, string> = { truegold: "Truegold", temperedTruegold: "Tempered Truegold", tgDust: "Truegold Dust" };

/** How many of a player's times the list names before "and N more". */
const WANTS_SHOWN = 6;
/** "Wants most: 20:00, then 22:00, 15:00 UTC" (start times, in the player's order); null when they picked one time or their order is the clock's. */
export function wantsLine(order: readonly number[]): string | null {
  if (order.length < 2 || order.every((slot, index) => index === 0 || slot > order[index - 1])) return null;
  const [first, ...rest] = order.slice(0, WANTS_SHOWN).map((slot) => slotLabel(slot).split("–")[0]);
  const more = order.length - WANTS_SHOWN;
  return `Wants most: ${first}, then ${rest.join(", ")}${more > 0 ? ` and ${more} more` : ""} UTC`;
}
