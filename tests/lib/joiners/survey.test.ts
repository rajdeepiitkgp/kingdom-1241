// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { beforeDeadline } from "@/lib/joiners/survey";
import {
  battleHours,
  bestTg,
  bestTier,
  hourRuns,
  hoursIn,
  KEEP_PLANS,
  matchesFilter,
  parseAutoHelp,
  MAX_SLOTS,
  MAX_SURVEY_HEROES,
  CANT_PLAY,
  cantPlay,
  NO_ALLIANCE_FILTER,
  NO_FILTER,
  NOTICE_MAX,
  parseHeroAnswers,
  parseHours,
  parseSurveyForm,
  parseSurveySettings,
  parseTroops,
  responseRows,
  slotLabel,
  summarise,
  type JoinerResponse,
  type Troops,
  withPlanSettings,
} from "@/lib/joiners/survey";

const troops = (infantry: [string, number], cavalry: [string, number], archers: [string, number]): Troops =>
  parseTroops({ infantry: { tier: infantry[0], tg: infantry[1] }, cavalry: { tier: cavalry[0], tg: cavalry[1] }, archers: { tier: archers[0], tg: archers[1] } });

const STANDARD = battleHours("2026-12-05T12:00:00Z", "2026-12-05T17:00:00Z");

describe("the battle's hours", () => {
  it("cuts the battle into one-hour steps from its start to its end", () => {
    expect(STANDARD.day).toBe(Date.UTC(2026, 11, 5));
    expect(STANDARD.slots.map(slotLabel)).toEqual(["12:00–13:00", "13:00–14:00", "14:00–15:00", "15:00–16:00", "16:00–17:00"]);
    expect(STANDARD.slots.map((slot) => slot.start)).toEqual([720, 780, 840, 900, 960]);
  });

  it("asks the usual 12:00–17:00 UTC while the plan has no start, without a date", () => {
    const hours = battleHours(null, null);
    expect(hours.day).toBeNull();
    expect(hours.slots.map(slotLabel)).toEqual(STANDARD.slots.map(slotLabel));
  });

  it("assumes the standard length while the plan has no end", () => {
    expect(battleHours("2026-12-05T13:00:00Z", null).slots.map(slotLabel)).toEqual(["13:00–14:00", "14:00–15:00", "15:00–16:00", "16:00–17:00", "17:00–18:00"]);
  });

  it("makes the last hour shorter when the battle doesn't end on the hour", () => {
    expect(battleHours("2026-12-05T12:30:00Z", "2026-12-05T14:00:00Z").slots.map(slotLabel)).toEqual(["12:30–13:30", "13:30–14:00"]);
  });

  it("keeps counting past midnight, and never draws more than the cap", () => {
    const late = battleHours("2026-12-05T22:00:00Z", "2026-12-06T01:00:00Z");
    expect(late.slots.map(slotLabel)).toEqual(["22:00–23:00", "23:00–00:00", "00:00–01:00"]);
    expect(late.slots.map((slot) => slot.start)).toEqual([1320, 1380, 1440]);
    expect(battleHours("2026-12-05T00:00:00Z", "2026-12-09T00:00:00Z").slots).toHaveLength(MAX_SLOTS);
  });

  it("an answer keeps meaning the same clock time when the battle's start moves", () => {
    const moved = battleHours("2026-12-05T13:00:00Z", "2026-12-05T18:00:00Z");
    // Picked 12–13 and 13–14 for the old window: only 13–14 is part of the new one.
    expect(hoursIn([720, 780], moved.slots)).toEqual([780]);
  });

  it("writes picked hours as runs of the clock", () => {
    expect(hourRuns([720, 780, 960], STANDARD.slots)).toEqual({ whole: false, runs: ["12:00–14:00", "16:00–17:00"] });
    expect(hourRuns([720, 780, 840, 900, 960], STANDARD.slots)).toEqual({ whole: true, runs: ["12:00–17:00"] });
    expect(hourRuns([], STANDARD.slots)).toEqual({ whole: false, runs: [] });
  });
});

describe("stored values are read tolerantly", () => {
  it("troops: an unknown tier or level counts as the lowest", () => {
    expect(parseTroops(null)).toEqual(troops(["below", 0], ["below", 0], ["below", 0]));
    expect(parseTroops({ infantry: { tier: "t12", tg: 9 }, cavalry: { tier: "t11", tg: 8 } })).toEqual(troops(["below", 0], ["t11", 8], ["below", 0]));
  });

  it("hours: whole numbers once, in order", () => {
    expect(parseHours([780, 720, 720, "840", 1.5, -1])).toEqual([720, 780]);
    expect(parseHours({})).toEqual([]);
  });

  it("heroes: a list of ids, each once", () => {
    expect(parseHeroAnswers(["a", "b", "a", 3, ""])).toEqual(["a", "b"]);
    expect(parseHeroAnswers({ a: "skill5" })).toEqual([]);
  });

  it("settings: per plan, closed unless open is true, heroes capped", () => {
    const many = Array.from({ length: MAX_SURVEY_HEROES + 5 }, (_, index) => `h${index}`);
    expect(parseSurveySettings({ plans: { p1: { open: true, heroes: ["a", "a", 1], notice: "Hi", deadline: "2026-12-18T20:00:00Z" }, p2: { open: "yes", heroes: many, notice: 5, deadline: "soon" }, p3: null } })).toEqual({
      p1: { open: true, heroes: ["a"], notice: "Hi", deadline: "2026-12-18T20:00:00.000Z" },
      p2: { open: false, heroes: many.slice(0, MAX_SURVEY_HEROES), notice: "", deadline: null },
    });
    expect(parseSurveySettings(null)).toEqual({});
    expect(parseSurveySettings({ plans: [] })).toEqual({});
  });

  it("saving one plan's settings keeps the newest plans only", () => {
    let stored = {};
    for (let index = 0; index < KEEP_PLANS + 3; index++) stored = withPlanSettings(stored, `p${index}`, { open: false, heroes: [], notice: "", deadline: null }).plans;
    expect(Object.keys(stored)).toHaveLength(KEEP_PLANS);
    expect(Object.keys(stored)).toContain(`p${KEEP_PLANS + 2}`);
    expect(Object.keys(stored)).not.toContain("p0");
    // Saving a plan again replaces its entry.
    const again = withPlanSettings(stored, `p${KEEP_PLANS + 2}`, { open: true, heroes: ["a"], notice: "Teams at 00:00", deadline: null }).plans;
    expect(Object.keys(again)).toHaveLength(KEEP_PLANS);
    expect(again[`p${KEEP_PLANS + 2}`]).toEqual({ open: true, heroes: ["a"], notice: "Teams at 00:00", deadline: null });
  });
});

describe("the council's settings form", () => {
  it("takes the open switch and only heroes of the catalogue, in its order", () => {
    const fd = new FormData();
    fd.set("open", "on");
    for (const id of ["c", "a", "zzz"]) fd.append("hero", id);
    fd.set("notice", "  Teams on Saturday.\r\nShield up if you can't play. ");
    expect(parseSurveyForm(fd, ["a", "b", "c"])).toEqual({ ok: true, value: { open: true, heroes: ["a", "c"], notice: "Teams on Saturday.\nShield up if you can't play.", deadline: null } });
    // The deadline is typed as UTC; anything that isn't a date and time is refused.
    fd.set("deadline", "2026-12-18T20:00");
    expect(parseSurveyForm(fd, ["a", "b", "c"])).toMatchObject({ ok: true, value: { deadline: "2026-12-18T20:00:00.000Z" } });
    fd.set("deadline", "Friday evening");
    expect(parseSurveyForm(fd, ["a", "b", "c"])).toMatchObject({ ok: false, errors: { deadline: expect.any(String) } });
    fd.delete("deadline");
    expect(beforeDeadline({ deadline: null }, new Date("2030-01-01T00:00:00Z"))).toBe(true);
    expect(beforeDeadline({ deadline: "2026-12-18T20:00:00.000Z" }, new Date("2026-12-18T19:59:59Z"))).toBe(true);
    expect(beforeDeadline({ deadline: "2026-12-18T20:00:00.000Z" }, new Date("2026-12-18T20:00:00Z"))).toBe(false);
    fd.set("notice", "x".repeat(NOTICE_MAX + 1));
    expect(parseSurveyForm(fd, ["a", "b", "c"]).ok).toBe(false);
    expect(parseSurveyForm(new FormData(), ["a"])).toEqual({ ok: true, value: { open: false, heroes: [], notice: "", deadline: null } });
  });

  it("refuses more heroes than a survey asks about", () => {
    const ids = Array.from({ length: MAX_SURVEY_HEROES + 1 }, (_, index) => `h${index}`);
    const fd = new FormData();
    for (const id of ids) fd.append("hero", id);
    expect(parseSurveyForm(fd, ids).ok).toBe(false);
  });
});

const PLAYERS = [
  { hours: [720, 780, 840, 900, 960], troops: troops(["t11", 8], ["t11", 7], ["t10", 6]), heroes: ["a", "b"], allianceTag: null, autoHelp: true },
  { hours: [720, 780], troops: troops(["t10", 6], ["t10", 5], ["t10", 5]), heroes: ["b"], allianceTag: null, autoHelp: false },
  { hours: [900, 960], troops: troops(["t11", 5], ["below", 0], ["t10", 8]), heroes: [], allianceTag: null, autoHelp: true },
  { hours: [780], troops: troops(["below", 0], ["below", 0], ["below", 0]), heroes: ["gone"], allianceTag: null, autoHelp: false },
];

describe("the overview", () => {
  const summary = summarise(PLAYERS, STANDARD.slots, ["a", "b"]);

  it("counts every player once per troop type, by tier and by Truegold level", () => {
    expect(summary.total).toBe(4);
    expect(summary.tiers.infantry).toEqual({ below: 1, t10: 1, t11: 2 });
    expect(summary.tiers.cavalry).toEqual({ below: 2, t10: 1, t11: 1 });
    expect(summary.tg.archers).toEqual({ 0: 1, 5: 1, 6: 1, 7: 0, 8: 1 });
  });

  it("counts each player once by the best they have in any type", () => {
    expect(summary.best.tiers).toEqual({ below: 1, t10: 1, t11: 2 });
    expect(summary.best.tg).toEqual({ 0: 1, 5: 0, 6: 1, 7: 0, 8: 2 });
    expect(bestTier(PLAYERS[2].troops)).toBe("t11");
    expect(bestTg(PLAYERS[2].troops)).toBe(8);
  });

  it("counts the players of each hour, of the whole battle, and of each listed hero", () => {
    expect(summary.hours).toEqual([2, 3, 1, 2, 2]);
    expect(summary.wholeBattle).toBe(1);
    // A hero no longer on the list isn't counted.
    expect(summary.heroes).toEqual({ a: 1, b: 2 });
  });

  it("counts who has Alliance Auto-Help, and the filter narrows to either side", () => {
    expect(summary.autoHelp).toEqual({ yes: 2, no: 2 });
    const having = (autoHelp: boolean) => PLAYERS.map((row, index) => (matchesFilter(row, { ...NO_FILTER, autoHelp }) ? index : -1)).filter((index) => index >= 0);
    expect(having(true)).toEqual([0, 2]);
    expect(having(false)).toEqual([1, 3]);
  });

  it("reads a row from before the question as no", () => {
    expect(parseAutoHelp(undefined)).toBe(false);
    expect(parseAutoHelp(null)).toBe(false);
    expect(parseAutoHelp(true)).toBe(true);
  });
});

describe("alliances in the overview and the filter", () => {
  const answer = (allianceTag: string | null, name: string) => ({ ...PLAYERS[0], allianceTag, name });
  const answers = [answer("NAM", "[NAM] Mina"), answer("Nam", "[Nam] Rook"), answer("NAM", "[NAM] Otto"), answer(null, "Solo")];

  it("counts players per alliance, most first, tags kept case-sensitive", () => {
    expect(summarise(answers, STANDARD.slots, []).alliances).toEqual([
      { tag: "NAM", count: 2 },
      { tag: "Nam", count: 1 },
      { tag: null, count: 1 },
    ]);
  });

  it("narrows by the exact tag, by no alliance, and by part of the name in any case", () => {
    const names = (filter: Partial<typeof NO_FILTER>) => answers.filter((row) => matchesFilter(row, { ...NO_FILTER, ...filter })).map((row) => row.name);
    expect(names({ alliance: "NAM" })).toEqual(["[NAM] Mina", "[NAM] Otto"]);
    expect(names({ alliance: "Nam" })).toEqual(["[Nam] Rook"]);
    expect(names({ alliance: NO_ALLIANCE_FILTER })).toEqual(["Solo"]);
    expect(names({ name: " mIn " })).toEqual(["[NAM] Mina"]);
    expect(names({ name: "o", alliance: "NAM" })).toEqual(["[NAM] Otto"]);
  });
});

describe("players who can't play", () => {
  const away = { hours: [], troops: troops(["below", 0], ["below", 0], ["below", 0]), heroes: [], allianceTag: "NAM", autoHelp: false };
  const all = [...PLAYERS, away];

  it("are counted apart and left out of every other count", () => {
    const summary = summarise(all, STANDARD.slots, ["a", "b"]);
    expect(summary.total).toBe(4);
    expect(summary.away).toBe(1);
    expect(summary.tiers.infantry).toEqual({ below: 1, t10: 1, t11: 2 });
    expect(summary.best.tg[0]).toBe(1);
    expect(summary.alliances).toEqual([{ tag: null, count: 4 }]);
  });

  it("show without a filter, alone under Can't play, and never under a troop or hero limit", () => {
    const shown = (filter: Partial<typeof NO_FILTER>) => all.filter((row) => matchesFilter(row, { ...NO_FILTER, ...filter })).length;
    expect(shown({})).toBe(5);
    expect(shown({ hour: CANT_PLAY })).toBe(1);
    expect(shown({ alliance: "NAM" })).toBe(1);
    expect(shown({ hour: 780 })).toBe(3);
    expect(shown({ troop: "infantry" })).toBe(4);
    expect(shown({ minTier: "t10" })).toBe(3);
  });

  it("an answer whose hours fell out of a moved battle is not one of them", () => {
    expect(cantPlay({ hours: [] })).toBe(true);
    expect(cantPlay({ hours: [600] })).toBe(false);
  });
});

describe("the council's filter", () => {
  const matching = (filter: Partial<typeof NO_FILTER>) => PLAYERS.map((player, index) => (matchesFilter(player, { ...NO_FILTER, ...filter }) ? index : -1)).filter((index) => index >= 0);

  it("shows everyone without a filter", () => {
    expect(matching({})).toEqual([0, 1, 2, 3]);
  });

  it("narrows by hour and by hero", () => {
    expect(matching({ hour: 780 })).toEqual([0, 1, 3]);
    expect(matching({ hero: "b" })).toEqual([0, 1]);
    expect(matching({ hour: 960, hero: "b" })).toEqual([0]);
  });

  it("wants one troop type to meet both the tier and the Truegold level", () => {
    // Player 2 has T11 infantry at TG5 and T10 archers at TG8: no type is T11 at TG8.
    expect(matching({ minTier: "t11", minTg: 8 })).toEqual([0]);
    expect(matching({ minTier: "t11" })).toEqual([0, 2]);
    expect(matching({ minTg: 8 })).toEqual([0, 2]);
    expect(matching({ troop: "cavalry", minTier: "t11" })).toEqual([0]);
    expect(matching({ troop: "archers", minTier: "t10", minTg: 6 })).toEqual([0, 2]);
  });
});

describe("the sheet", () => {
  it("has one row per player with a column per hour and per hero", () => {
    const response: JoinerResponse = {
      id: "1",
      planId: "p",
      governorId: "40000001",
      gameName: "Aurelia",
      verified: true,
      power: 182_400_000,
      note: "late",
      locale: "en",
      createdAt: "2026-12-01T08:00:00.000Z",
      updatedAt: "2026-12-01T09:00:00.000Z",
      marchCapacity: 120000,
      marchBuff: 20,
      rallyCapacity: 1_400_000,
      ...PLAYERS[1],
      allianceTag: "NAM",
    };
    const [header, row] = responseRows([response], STANDARD.slots, [{ id: "a", name: "Amadeus" }, { id: "b", name: "Chenko" }]);
    expect(header).toEqual(["governor_id", "name", "alliance", "verified", "power", "can_play", "12:00–13:00 UTC", "13:00–14:00 UTC", "14:00–15:00 UTC", "15:00–16:00 UTC", "16:00–17:00 UTC", "infantry_tier", "infantry_truegold", "cavalry_tier", "cavalry_truegold", "archers_tier", "archers_truegold", "Amadeus (skill 5)", "Chenko (skill 5)", "auto_help", "march_capacity", "march_buff_percent", "march_with_buff", "rally_capacity", "note", "answered_utc"]);
    expect(row).toEqual(["40000001", "Aurelia", "NAM", "yes", 182_400_000, "yes", "yes", "yes", "", "", "", "T10", "TG6", "T10", "TG5", "T10", "TG5", "", "yes", "no", 120000, 20, 144000, 1_400_000, "late", "2026-12-01T09:00:00.000Z"]);
  });
});

describe("the council's printout", () => {
  it("reads the view from the address and writes it back without the defaults", async () => {
    const { parsePrintView, printViewQuery } = await import("@/lib/joiners/survey");
    expect(parsePrintView({})).toEqual({ ids: false, darkPaper: false });
    expect(parsePrintView({ ids: "show", paper: "dark" })).toEqual({ ids: true, darkPaper: true });
    expect(parsePrintView({ ids: ["show"], paper: "blue" })).toEqual({ ids: false, darkPaper: false });
    expect(printViewQuery({ ids: false, darkPaper: false })).toBe("");
    expect(printViewQuery({ ids: true, darkPaper: false })).toBe("?ids=show");
    expect(printViewQuery({ ids: true, darkPaper: true })).toBe("?ids=show&paper=dark");
  });

  it("lists players alliance by alliance, then by name, with players without an alliance last", async () => {
    const { printOrder } = await import("@/lib/joiners/survey");
    const players = [
      { allianceTag: null, gameName: "Zed" },
      { allianceTag: "ULU", gameName: "mina" },
      { allianceTag: "NAM", gameName: "Bo" },
      { allianceTag: "ULU", gameName: "Ada" },
      { allianceTag: null, gameName: "Abe" },
      { allianceTag: "Nam", gameName: "Cy" },
    ];
    expect(printOrder(players).map((player) => `${player.allianceTag ?? "-"} ${player.gameName}`)).toEqual(["NAM Bo", "Nam Cy", "ULU Ada", "ULU mina", "- Abe", "- Zed"]);
    // The list handed in is left as it was.
    expect(players[0].gameName).toBe("Zed");
  });
});
