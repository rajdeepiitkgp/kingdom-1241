// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { FIELD, parseJoinerForm, troopError } from "@/lib/joiners/form";
import { battleHours, NOTE_MAX, TROOP_TYPES } from "@/lib/joiners/survey";

const { slots } = battleHours("2026-12-05T12:00:00Z", "2026-12-05T17:00:00Z");
const options = { slots, heroIds: ["a", "b"], allianceTags: ["NAM", "Nam"] };

function form(overrides: Record<string, string | string[] | null> = {}): FormData {
  const values: Record<string, string | string[] | null> = {
    [FIELD.governorId]: "12 345 678",
    [FIELD.gameName]: "Mina",
    [FIELD.alliance]: "NAM",
    [FIELD.locale]: "de",
    [FIELD.hours]: ["720", "780"],
    [FIELD.heroes]: ["b"],
    [FIELD.autoHelp]: "yes",
    [FIELD.march]: "150,000",
    [FIELD.note]: "",
    ...Object.fromEntries(TROOP_TYPES.flatMap((type) => [[FIELD.tier(type), "t10"], [FIELD.tg(type), "6"]])),
    ...overrides,
  };
  const fd = new FormData();
  for (const [name, value] of Object.entries(values)) {
    if (value === null) continue;
    for (const entry of Array.isArray(value) ? value : [value]) fd.append(name, entry);
  }
  return fd;
}

describe("parseJoinerForm", () => {
  it("reads a whole answer", () => {
    const parsed = parseJoinerForm(form({ [FIELD.tier("infantry")]: "t11", [FIELD.tg("infantry")]: "8", [FIELD.tg("archers")]: "0", [FIELD.note]: " line one\r\nline two " }), options);
    expect(parsed).toEqual({
      ok: true,
      value: {
        governorId: "12345678",
        gameName: "Mina",
        allianceTag: "NAM",
        hours: [720, 780],
        troops: { infantry: { tier: "t11", tg: 8 }, cavalry: { tier: "t10", tg: 6 }, archers: { tier: "t10", tg: 0 } },
        heroes: ["b"],
        autoHelp: true,
        marchCapacity: 150000,
        marchBuff: 0,
        rallyCapacity: null,
        note: "line one\nline two",
        locale: "de",
      },
    });
  });

  it("needs a Governor ID, a name, an alliance and at least one hour", () => {
    const parsed = parseJoinerForm(form({ [FIELD.governorId]: "", [FIELD.gameName]: "", [FIELD.alliance]: "", [FIELD.hours]: null }), options);
    expect(parsed).toEqual({ ok: false, errors: { [FIELD.governorId]: "required", [FIELD.gameName]: "required", [FIELD.alliance]: "required", [FIELD.hours]: "required" } });
    expect(parseJoinerForm(form({ [FIELD.governorId]: "12ab" }), options)).toEqual({ ok: false, errors: { [FIELD.governorId]: "invalid" } });
  });

  it("I can't play: no hours, troops or heroes are asked, and whatever was posted for them is dropped", () => {
    const empty = Object.fromEntries(TROOP_TYPES.flatMap((type) => [[FIELD.tier(type), null], [FIELD.tg(type), null]]));
    const parsed = parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.hours]: null, [FIELD.heroes]: null, [FIELD.note]: "travelling", ...empty }), options);
    expect(parsed.ok && parsed.value).toMatchObject({ hours: [], heroes: [], note: "travelling", troops: { infantry: { tier: "below", tg: 0 }, cavalry: { tier: "below", tg: 0 }, archers: { tier: "below", tg: 0 } } });
    const ticked = parseJoinerForm(form({ [FIELD.away]: "on" }), options);
    expect(ticked.ok && ticked.value).toMatchObject({ hours: [], heroes: [], troops: { infantry: { tier: "below", tg: 0 } } });
    // The player still has to say who they are.
    expect(parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.governorId]: "" }), options)).toMatchObject({ ok: false, errors: { [FIELD.governorId]: "required" } });
  });

  it("only counts hours of the battle as it stands", () => {
    const parsed = parseJoinerForm(form({ [FIELD.hours]: ["600", "960", "720", "abc"] }), options);
    expect(parsed.ok && parsed.value.hours).toEqual([720, 960]);
    expect(parseJoinerForm(form({ [FIELD.hours]: ["600"] }), options)).toEqual({ ok: false, errors: { [FIELD.hours]: "required" } });
  });

  it("wants both picks for every troop type: the tier and the Truegold level", () => {
    expect(parseJoinerForm(form({ [FIELD.tg("cavalry")]: null }), options)).toEqual({ ok: false, errors: { [troopError("cavalry")]: "required" } });
    expect(parseJoinerForm(form({ [FIELD.tier("archers")]: "t12" }), options)).toEqual({ ok: false, errors: { [troopError("archers")]: "invalid" } });
    expect(parseJoinerForm(form({ [FIELD.tg("infantry")]: "4" }), options)).toEqual({ ok: false, errors: { [troopError("infantry")]: "invalid" } });
  });

  it("wants yes or no for Alliance Auto-Help, and doesn't ask a player who can't play", () => {
    expect(parseJoinerForm(form({ [FIELD.autoHelp]: null }), options)).toMatchObject({ ok: false, errors: { [FIELD.autoHelp]: "required" } });
    expect(parseJoinerForm(form({ [FIELD.autoHelp]: "maybe" }), options)).toMatchObject({ ok: false, errors: { [FIELD.autoHelp]: "invalid" } });
    const no = parseJoinerForm(form({ [FIELD.autoHelp]: "no" }), options);
    expect(no.ok && no.value.autoHelp).toBe(false);
    const away = parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.autoHelp]: "yes" }), options);
    expect(away.ok && away.value.autoHelp).toBe(false);
  });

  it("wants the troops a player can send in one rally, typed with or without separators", () => {
    expect(parseJoinerForm(form({ [FIELD.march]: null }), options)).toMatchObject({ ok: false, errors: { [FIELD.march]: "required" } });
    expect(parseJoinerForm(form({ [FIELD.march]: " " }), options)).toMatchObject({ ok: false, errors: { [FIELD.march]: "required" } });
    for (const typed of ["150k", "-5", "999", "2000001", "1.5e5"]) expect(parseJoinerForm(form({ [FIELD.march]: typed }), options), typed).toMatchObject({ ok: false, errors: { [FIELD.march]: "invalid" } });
    for (const typed of ["150000", "150 000", "150.000", "150,000"]) expect(parseJoinerForm(form({ [FIELD.march]: typed }), options), typed).toMatchObject({ ok: true, value: { marchCapacity: 150000 } });
    // The buff the player plans to use: the 12-hour +20 %; the 2-hour +10 % and anything else is none.
    expect(parseJoinerForm(form({ [FIELD.marchBuff]: "20" }), options)).toMatchObject({ ok: true, value: { marchBuff: 20 } });
    expect(parseJoinerForm(form({ [FIELD.marchBuff]: "10" }), options)).toMatchObject({ ok: true, value: { marchBuff: 0 } });
    expect(parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.marchBuff]: "20" }), options)).toMatchObject({ ok: true, value: { marchBuff: 0 } });
    // "I can't play" isn't asked.
    expect(parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.march]: "150000" }), options)).toMatchObject({ ok: true, value: { marchCapacity: null } });
    expect(parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.march]: null }), options)).toMatchObject({ ok: true, value: { marchCapacity: null } });
    // A rally leader types what their rally holds; without the tick nothing is read, and "I can't play" asks nothing.
    expect(parseJoinerForm(form({}), options)).toMatchObject({ ok: true, value: { rallyCapacity: null } });
    expect(parseJoinerForm(form({ [FIELD.rally]: "1,400,000" }), options)).toMatchObject({ ok: true, value: { rallyCapacity: null } });
    expect(parseJoinerForm(form({ [FIELD.lead]: "on", [FIELD.rally]: "1,400,000" }), options)).toMatchObject({ ok: true, value: { rallyCapacity: 1400000 } });
    expect(parseJoinerForm(form({ [FIELD.lead]: "on" }), options)).toMatchObject({ ok: false, errors: { [FIELD.rally]: "required" } });
    for (const typed of ["1.4m", "999", "10000000"]) expect(parseJoinerForm(form({ [FIELD.lead]: "on", [FIELD.rally]: typed }), options), typed).toMatchObject({ ok: false, errors: { [FIELD.rally]: "invalid" } });
    expect(parseJoinerForm(form({ [FIELD.away]: "on", [FIELD.lead]: "on", [FIELD.rally]: "1400000" }), options)).toMatchObject({ ok: true, value: { rallyCapacity: null } });
  });

  it("with heroes listed, wants a hero or None of these; without a list it asks nothing", () => {
    expect(parseJoinerForm(form({ [FIELD.heroes]: null }), options)).toMatchObject({ ok: false, errors: { [FIELD.heroes]: "required" } });
    const none = parseJoinerForm(form({ [FIELD.heroes]: null, [FIELD.noHeroes]: "on" }), options);
    expect(none.ok && none.value.heroes).toEqual([]);
    // A hero the survey doesn't ask about is no answer.
    expect(parseJoinerForm(form({ [FIELD.heroes]: ["zzz"] }), options).ok).toBe(false);
    expect(parseJoinerForm(form({ [FIELD.heroes]: null }), { ...options, heroIds: [] }).ok).toBe(true);
  });

  it("only counts heroes the survey asks about, in the survey's order", () => {
    const parsed = parseJoinerForm(form({ [FIELD.heroes]: ["b", "zzz", "a"] }), options);
    expect(parsed.ok && parsed.value.heroes).toEqual(["a", "b"]);
  });

  it("limits the note", () => {
    expect(parseJoinerForm(form({ [FIELD.note]: "x".repeat(NOTE_MAX) }), options).ok).toBe(true);
    expect(parseJoinerForm(form({ [FIELD.note]: "x".repeat(NOTE_MAX + 1) }), options)).toEqual({ ok: false, errors: { [FIELD.note]: "tooLong" } });
  });

  it("a name and alliance confirmed by MightPulse replace what was typed, tags case-sensitive", () => {
    const parsed = parseJoinerForm(form({ [FIELD.gameName]: "Someone else", [FIELD.alliance]: "NAM" }), { ...options, verified: { name: "Real Name", allianceTag: "Nam" } });
    expect(parsed.ok && [parsed.value.gameName, parsed.value.allianceTag]).toEqual(["Real Name", "Nam"]);
    // An alliance the site doesn't list: the player's own listed pick counts, "nam" is not "Nam".
    const unlisted = parseJoinerForm(form({ [FIELD.alliance]: "NAM" }), { ...options, verified: { name: "Real Name", allianceTag: "nam" } });
    expect(unlisted.ok && unlisted.value.allianceTag).toBe("NAM");
  });

  it("other / no alliance is stored as none, and an unknown language as English", () => {
    const parsed = parseJoinerForm(form({ [FIELD.alliance]: "-", [FIELD.locale]: "not a language" }), options);
    expect(parsed.ok && [parsed.value.allianceTag, parsed.value.locale]).toEqual([null, "en"]);
  });
});
