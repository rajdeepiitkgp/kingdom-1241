// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { TroopType } from "@/lib/data/types";
import { isLocaleCode } from "@/lib/i18n/languages";
import { GAME_NAME_MAX } from "@/lib/retro/config";
import { isGovernorId, NO_ALLIANCE, normalizeGovernorId } from "@/lib/retro/form";
import { type HeroAnswers, type HourSlot, isTgLevel, isTier, NO_TROOPS, NOTE_MAX, type TgLevel, type Tier, TROOP_TYPES, type Troops, type MarchBuff, parseMarchBuff, typedMarchCapacity, typedRallyCapacity } from "./survey";
import { typedPlayerName } from "@/lib/player-name";

/**
 * Parsing of a player's survey answer (pure, unit-tested). Errors are codes,
 * not sentences: the form shows them in the player's language.
 */

export type JoinerErrorCode = "required" | "invalid" | "tooLong";
export type JoinerErrors = Record<string, JoinerErrorCode>;

/** Field names of the player form. */
export const FIELD = {
  planId: "planId",
  governorId: "governorId",
  gameName: "gameName",
  alliance: "alliance",
  locale: "locale",
  token: "token",
  deviceKey: "deviceKey",
  /** Honeypot: hidden from people, filled by bots. */
  honeypot: "website",
  /** One value per hour ticked: the hour's start in minutes after 00:00 UTC of the battle's day. */
  hours: "hours",
  /** Ticked: "I can't play in this battle". No hours, troops or heroes are asked then. */
  away: "away",
  tier: (type: TroopType) => `tier.${type}`,
  tg: (type: TroopType) => `tg.${type}`,
  /** One value per hero ticked: the id of a listed hero the player has with the top-right skill at level 5. */
  heroes: "heroes",
  /** Ticked: "None of these". With heroes listed, the player ticks a hero or this, so "none" is an answer and not a gap. */
  noHeroes: "noHeroes",
  /** "yes" or "no": Alliance Auto-Help (the game's Ultra Value Monthly Card). */
  autoHelp: "autoHelp",
  /** How many troops the player can send in one rally, typed with or without separators. */
  march: "march",
  /** "0" or "20": the 12-hour deployment capacity buff the player plans to use; nothing posted counts as none. */
  marchBuff: "marchBuff",
  /** "I can also lead a rally", and the troops that rally holds. */
  lead: "lead",
  rally: "rally",
  note: "note",
} as const;

/** The error key of a troop type's two picks. */
export const troopError = (type: TroopType) => `troops.${type}`;

export interface JoinerSubmission {
  governorId: string;
  gameName: string;
  /** `null` = other / no alliance. */
  allianceTag: string | null;
  hours: number[];
  troops: Troops;
  heroes: HeroAnswers;
  /** false with "I can't play": not asked then. */
  autoHelp: boolean;
  /** null with "I can't play": not asked then. */
  marchCapacity: number | null;
  /** 0 with "I can't play". */
  marchBuff: MarchBuff;
  /** Null unless the player ticked that they can lead a rally. */
  rallyCapacity: number | null;
  note: string;
  locale: string;
}

function text(fd: FormData, name: string): string {
  const value = fd.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export interface ParseJoinerOptions {
  /** The battle's hours as they stand. */
  slots: readonly HourSlot[];
  /** The heroes this survey asks about. */
  heroIds: readonly string[];
  allianceTags: readonly string[];
  /** Name and alliance confirmed through MightPulse: the form's own values are ignored. */
  verified?: { name: string; allianceTag: string | null } | null;
}

export type JoinerFormResult = { ok: true; value: JoinerSubmission } | { ok: false; errors: JoinerErrors };

export function parseJoinerForm(fd: FormData, options: ParseJoinerOptions): JoinerFormResult {
  const errors: JoinerErrors = {};

  const governorId = normalizeGovernorId(text(fd, FIELD.governorId));
  if (!governorId) errors[FIELD.governorId] = "required";
  else if (!isGovernorId(governorId)) errors[FIELD.governorId] = "invalid";

  let gameName: string;
  let allianceTag: string | null;
  const { allianceTags } = options;
  if (options.verified) {
    gameName = options.verified.name.slice(0, GAME_NAME_MAX);
    // Tags are case-sensitive: matched exactly, never upper- or lower-cased.
    const known = options.verified.allianceTag && allianceTags.includes(options.verified.allianceTag) ? options.verified.allianceTag : null;
    const chosen = text(fd, FIELD.alliance);
    allianceTag = known ?? (chosen && chosen !== NO_ALLIANCE && allianceTags.includes(chosen) ? chosen : null);
  } else {
    gameName = typedPlayerName(fd.get(FIELD.gameName));
    if (!gameName) errors[FIELD.gameName] = "required";
    else if (gameName.length > GAME_NAME_MAX) errors[FIELD.gameName] = "tooLong";
    const alliance = text(fd, FIELD.alliance);
    if (!alliance) errors[FIELD.alliance] = "required";
    else if (alliance !== NO_ALLIANCE && !allianceTags.includes(alliance)) errors[FIELD.alliance] = "invalid";
    allianceTag = alliance === NO_ALLIANCE ? null : alliance;
  }

  // Only hours of the battle as it stands count; anything else posted is dropped.
  // "I can't play": stored as an answer without hours; troops and heroes aren't asked and whatever was posted is dropped.
  const away = fd.get(FIELD.away) === "on";
  const posted = new Set(fd.getAll(FIELD.hours).map((value) => Number(value)));
  const hours = away ? [] : options.slots.map((slot) => slot.start).filter((start) => posted.has(start));
  if (!away && hours.length === 0) errors[FIELD.hours] = "required";

  const troops = (away ? { ...NO_TROOPS } : {}) as Troops;
  for (const type of away ? [] : TROOP_TYPES) {
    const tier = text(fd, FIELD.tier(type));
    const tgRaw = text(fd, FIELD.tg(type));
    const tg = tgRaw === "" ? Number.NaN : Number(tgRaw);
    if (!tier || tgRaw === "") errors[troopError(type)] = "required";
    else if (!isTier(tier) || !isTgLevel(tg)) errors[troopError(type)] = "invalid";
    else troops[type] = { tier: tier as Tier, tg: tg as TgLevel };
  }

  // Only heroes this survey asks about count.
  const ticked = new Set(fd.getAll(FIELD.heroes));
  const heroes: HeroAnswers = away ? [] : options.heroIds.filter((id) => ticked.has(id));
  if (!away && options.heroIds.length > 0 && heroes.length === 0 && fd.get(FIELD.noHeroes) !== "on") errors[FIELD.heroes] = "required";

  const helpRaw = text(fd, FIELD.autoHelp);
  const autoHelp = !away && helpRaw === "yes";
  if (!away && helpRaw !== "yes" && helpRaw !== "no") errors[FIELD.autoHelp] = helpRaw ? "invalid" : "required";

  // Asked of everyone who can play: the council's battle groups never ask a player for more troops than this.
  const march = away ? null : typedMarchCapacity(text(fd, FIELD.march));
  if (!away && march === null) errors[FIELD.march] = "required";
  else if (march === "invalid") errors[FIELD.march] = "invalid";
  const marchCapacity = typeof march === "number" ? march : null;
  const marchBuff = away ? 0 : parseMarchBuff(text(fd, FIELD.marchBuff));
  // A rally leader types the troops their rally holds; without the tick nothing is asked or stored.
  const rally = !away && fd.get(FIELD.lead) === "on" ? typedRallyCapacity(text(fd, FIELD.rally)) : "none";
  if (rally === null) errors[FIELD.rally] = "required";
  else if (rally === "invalid") errors[FIELD.rally] = "invalid";
  const rallyCapacity = typeof rally === "number" ? rally : null;

  const note = text(fd, FIELD.note).replace(/\r\n/g, "\n");
  if (note.length > NOTE_MAX) errors[FIELD.note] = "tooLong";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const locale = text(fd, FIELD.locale);
  return { ok: true, value: { governorId, gameName, allianceTag, hours, troops, heroes, autoHelp, marchCapacity, marchBuff, rallyCapacity, note, locale: isLocaleCode(locale) ? locale : "en" } };
}
