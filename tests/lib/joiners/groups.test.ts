// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import {
  setExact,
  playerPlaces,
  addGroup,
  allianceCounts,
  type AutoPlayer,
  autoPlace,
  hourCover,
  hourTroops,
  hasMinimum,
  meetingTypes,
  GROUP_JOINERS,
  RATIO_TOLERANCE,
  suggestedLeader,
  parseOnly,
  parseOnlyField,
  setMemberOnly,
  setMemberReserve,
  setSkip,
  ALREADY_THERE,
  detachResponses,
  editGroup,
  GROUP_GONE,
  groupKindText,
  groupCounts,
  groupsChat,
  groupsFromLeaders,
  groupsFromSurvey,
  assignHeroes,
  heroGaps,
  heroChoices,
  heroesWanted,
  setHeroNeeds,
  setMemberHero,
  confirmLeaders,
  linkLeader,
  deadlineRun,
  AUTO_DEFAULTS,
  LEADS_IT,
  matchesGroupFilter,
  MAX_GROUPS,
  MAX_HAND_NAMES,
  MEMBER_GONE,
  memberCount,
  moveGroup,
  moveMember,
  NO_GROUPS,
  parseGroupForm,
  parseGroupsState,
  parseHandName,
  parseHandNames,
  parseRatio,
  parseRatioFields,
  RATIO_PROBLEM,
  ratioText,
  setMemberSend,
  setMemberTroops,
  SHARE_NEEDS,
  shareTroops,
  teamCounts,
  countText,
  parseAmountField,
  parseTroopFields,
  parseTroops,
  troopQuality,
  troopsText,
  troopTotals,
  TROOPS_PROBLEM,
  marchText,
  neededTroops,
  placeMembers,
  type PlanGroups,
  publicGroups,
  removeGroup,
  removeMember,
  unplaced,
  withoutPlans,
  withPlanGroups,
} from "@/lib/joiners/groups";
import { marchWithBuff, parseMarchBuff, type Troops } from "@/lib/joiners/survey";
import type { KnownPlayer } from "@/lib/joiners/groups";

/** Ids in order: g1, g2, … */
function ids(prefix = "m") {
  let n = 0;
  return () => `${prefix}${++n}`;
}

function value(change: ReturnType<typeof addGroup>): PlanGroups {
  if (!change.ok) throw new Error(change.error);
  return change.value;
}

const rally = { kind: "rally" as const, place: null, team: null, name: "Rally of Aurelia", note: "", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const };
const garrison = { kind: "garrison" as const, place: null, team: null, name: "Castle", note: "Holds the castle", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const };

function two(): PlanGroups {
  return value(addGroup(value(addGroup(NO_GROUPS, rally, "g1")), garrison, "g2"));
}

const ARCHERS = { infantry: 0, cavalry: 0, archers: 100 };
const fromSurvey = (id: string, name: string, tag: string | null = "NAM", send: typeof ARCHERS | null = null) => ({ name, tag, responseId: id, send, troops: null, only: null, reserve: false });
const byHand = (name: string, tag: string | null = null) => ({ name, tag, responseId: null, send: null, troops: null, only: null, reserve: false });

describe("the stored value", () => {
  it("reads what was written", () => {
    const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia"), byHand("Greta")], ids()));
    const stored = JSON.parse(JSON.stringify(withPlanGroups({}, "p1", { ...plan, published: true })));
    expect(parseGroupsState(stored)).toEqual({ p1: { ...plan, published: true } });
  });

  it("reads anything else as no groups, and leaves broken entries out", () => {
    expect(parseGroupsState(null)).toEqual({});
    expect(parseGroupsState("x")).toEqual({});
    expect(parseGroupsState({ plans: [] })).toEqual({});
    const read = parseGroupsState({ plans: { p1: { published: "yes", groups: [{ id: "g1", name: "A", kind: "other", members: [{ id: "m1" }, { id: "m2", name: "B", tag: 5 }, null] }, { name: "no id" }, 7] } } });
    expect(read.p1).toEqual({ published: false, groups: [{ id: "g1", kind: "rally", place: null, team: null, name: "A", note: "", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const, members: [{ id: "m2", name: "B", tag: null, responseId: null, send: null, troops: null, only: null, reserve: false }] }], skip: [] });
  });

  it("keeps the newest plans only", () => {
    let stored = {};
    for (let n = 1; n <= 10; n++) stored = withPlanGroups(stored, `p${n}`, NO_GROUPS).plans;
    expect(Object.keys(stored)).toHaveLength(8);
    expect(Object.keys(stored)).toContain("p10");
    expect(Object.keys(stored)).not.toContain("p1");
    // Saving a kept plan again doesn't push another out.
    expect(Object.keys(withPlanGroups(stored, "p5", NO_GROUPS).plans)).toHaveLength(8);
  });
});

describe("pruning", () => {
  it("drops the groups of past battles and deleted plans, and says how many", () => {
    const stored = { p1: NO_GROUPS, p2: NO_GROUPS, p3: NO_GROUPS };
    expect(withoutPlans(stored, new Set(["p1", "p3", "other"]))).toEqual({ plans: { p2: NO_GROUPS }, removed: 2 });
    expect(withoutPlans(stored, new Set(["other"]))).toBeNull();
    expect(withoutPlans({}, new Set(["p1"]))).toBeNull();
  });
});

describe("groups", () => {
  it("adds at the end, up to the limit", () => {
    expect(two().groups.map((group) => group.name)).toEqual(["Rally of Aurelia", "Castle"]);
    let plan = NO_GROUPS;
    for (let n = 0; n < MAX_GROUPS; n++) plan = value(addGroup(plan, rally, `g${n}`));
    expect(addGroup(plan, rally, "more").ok).toBe(false);
  });

  it("edits one group and keeps its players", () => {
    const plan = value(placeMembers(two(), "g1", [byHand("Greta")], ids()));
    const edited = value(editGroup(plan, "g1", { kind: "garrison", place: "turret", team: "tmp", name: "North tower", note: "x", ratio: { infantry: 50, cavalry: 20, archers: 30 }, capacity: 300000, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const }));
    expect(edited.groups[0]).toMatchObject({ kind: "garrison", place: "turret", team: "tmp", name: "North tower", note: "x", ratio: { infantry: 50, cavalry: 20, archers: 30 } });
    expect(edited.groups[0].members).toHaveLength(1);
    expect(editGroup(plan, "nope", rally)).toEqual({ ok: false, error: GROUP_GONE });
  });

  it("removes a group with its players", () => {
    const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia")], ids()));
    const removed = value(removeGroup(plan, "g1"));
    expect(removed.groups.map((group) => group.id)).toEqual(["g2"]);
    expect(memberCount(removed)).toBe(0);
    expect(removeGroup(plan, "nope")).toEqual({ ok: false, error: GROUP_GONE });
  });

  it("moves a group one place, and not past the ends", () => {
    expect(value(moveGroup(two(), "g2", "up")).groups.map((group) => group.id)).toEqual(["g2", "g1"]);
    expect(value(moveGroup(two(), "g1", "up")).groups.map((group) => group.id)).toEqual(["g1", "g2"]);
    expect(value(moveGroup(two(), "g2", "down")).groups.map((group) => group.id)).toEqual(["g1", "g2"]);
    expect(moveGroup(two(), "nope", "up").ok).toBe(false);
  });

  it("makes a group per rally leader that has none yet", () => {
    const leaders = [
      { name: "Aurelia", side: "attack" as const, allianceTag: "NAM", team: "kvk" as const },
      { name: "Borin", side: "defense" as const, allianceTag: null },
      { name: "Aurelia", side: "any" as const, allianceTag: "NAM" },
    ];
    const made = value(groupsFromLeaders(NO_GROUPS, leaders, ids("g")));
    expect(made.groups.map(({ kind, name, team }) => [kind, name, team])).toEqual([["rally", "[NAM] Aurelia", "kvk"], ["garrison", "Borin", null]]);
    // A second press adds nothing and says so.
    expect(groupsFromLeaders(made, leaders, ids("h")).ok).toBe(false);
  });
});

describe("players", () => {
  it("puts survey players and typed names into a group", () => {
    const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia"), byHand("Greta", "Nam")], ids()));
    expect(plan.groups[0].members).toEqual([
      { id: "m1", name: "Aurelia", tag: "NAM", responseId: "r1", send: null, troops: null, only: null, reserve: false },
      { id: "m2", name: "Greta", tag: "Nam", responseId: null, send: null, troops: null, only: null, reserve: false },
    ]);
    expect(placeMembers(two(), "nope", [byHand("Greta")], ids()).ok).toBe(false);
    expect(placeMembers(two(), "g1", [], ids()).ok).toBe(false);
  });

  it("lets a player be in several groups, once in each", () => {
    const first = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia"), byHand("Greta")], ids("a")));
    const second = value(placeMembers(first, "g2", [fromSurvey("r1", "Aurelia"), fromSurvey("r1", "Aurelia")], ids("b")));
    expect(second.groups[0].members.map((member) => member.name)).toEqual(["Aurelia", "Greta"]);
    expect(second.groups[1].members.map((member) => member.name)).toEqual(["Aurelia"]);
    expect([...groupCounts(second)]).toEqual([["r1", 2]]);
    // Placed into the same group again: still once, in the same place, with the new troops to send.
    const again = value(placeMembers(second, "g1", [fromSurvey("r1", "Aurelia", "NAM", ARCHERS)], ids("c")));
    expect(again.groups[0].members.map((member) => [member.id, member.send])).toEqual([["a1", ARCHERS], ["a2", null]]);
    // A move onto a group the player is in already is refused.
    expect(moveMember(second, "a1", "g2")).toEqual({ ok: false, error: ALREADY_THERE });
  });

  it("gives one place of a player its own troops to send, and takes them away again", () => {
    const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia"), byHand("Greta")], ids()));
    const set = value(setMemberSend(plan, "m2", ARCHERS));
    expect(set.groups[0].members.map((member) => member.send)).toEqual([null, ARCHERS]);
    expect(value(setMemberSend(set, "m2", null)).groups[0].members[1].send).toBeNull();
    expect(setMemberSend(plan, "nope", ARCHERS)).toEqual({ ok: false, error: MEMBER_GONE });
  });

  it("takes two typed players of the same name", () => {
    const plan = value(placeMembers(two(), "g1", [byHand("Greta"), byHand("Greta")], ids()));
    expect(plan.groups[0].members).toHaveLength(2);
  });

  it("moves a player to the end of another group, or out", () => {
    const plan = value(placeMembers(value(placeMembers(two(), "g1", [byHand("A"), byHand("B")], ids("a"))), "g2", [byHand("C")], ids("b")));
    const moved = value(moveMember(plan, "a1", "g2"));
    expect(moved.groups.map((group) => group.members.map((member) => member.name))).toEqual([["B"], ["C", "A"]]);
    expect(value(removeMember(moved, "a1")).groups[1].members.map((member) => member.name)).toEqual(["C"]);
    expect(moveMember(plan, "nope", "g2")).toEqual({ ok: false, error: MEMBER_GONE });
    expect(moveMember(plan, "a1", "nope")).toEqual({ ok: false, error: GROUP_GONE });
    expect(removeMember(plan, "nope")).toEqual({ ok: false, error: MEMBER_GONE });
  });

  it("lists the survey answers still to place: can play, in no group", () => {
    const responses = [
      { id: "r1", hours: [720] },
      { id: "r2", hours: [720, 780] },
      { id: "r3", hours: [] },
    ];
    const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia")], ids()));
    expect(unplaced(responses, plan).map((response) => response.id)).toEqual(["r2"]);
    expect(unplaced(responses, NO_GROUPS).map((response) => response.id)).toEqual(["r1", "r2"]);
  });

  it("keeps the player of a removed answer as a name added by hand", () => {
    const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia"), fromSurvey("r2", "Borin")], ids()));
    expect(value(detachResponses(plan, new Set(["r1"]))).groups[0].members.map((member) => member.responseId)).toEqual([null, "r2"]);
    expect(value(detachResponses(plan, null)).groups[0].members.map((member) => member.responseId)).toEqual([null, null]);
  });
});

describe("names typed by hand", () => {
  it("splits a tag in front off, case kept", () => {
    expect(parseHandName("[Nam] Greta")).toEqual(byHand("Greta", "Nam"));
    expect(parseHandName("  Hakon the Bold ")).toEqual(byHand("Hakon the Bold"));
    expect(parseHandName("[NAM]")).toEqual(byHand("[NAM]"));
    expect(parseHandName("   ")).toBeNull();
    expect(parseHandName("Gre​ta")?.name).toBe("Greta");
  });

  it("reads one name per line", () => {
    expect(parseHandNames("[NAM] A\r\n\n B \n")).toEqual({ ok: true, value: [byHand("A", "NAM"), byHand("B")] });
    expect(parseHandNames("")).toEqual({ ok: true, value: [] });
    expect(parseHandNames(Array.from({ length: MAX_HAND_NAMES + 1 }, (_, n) => `P${n}`).join("\n")).ok).toBe(false);
  });
});

describe("the group form", () => {
  const form = (fields: Record<string, string>) => {
    const fd = new FormData();
    for (const [name, text] of Object.entries(fields)) fd.set(name, text);
    return fd;
  };

  it("takes a kind, a name and an optional note", () => {
    expect(parseGroupForm(form({ kind: "garrison", name: " Castle ", note: "" }))).toEqual({ ok: true, value: { kind: "garrison", place: null, team: null, name: "Castle", note: "", ratio: null, capacity: null, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const, holdRatio: null, heroNeeds: null } });
    // Where it happens and the battle alliance are a second and third setting next to rally or garrison; anything else is "not said".
    expect(parseGroupForm(form({ kind: "garrison", place: "turret", team: "tmp", name: "North" }))).toMatchObject({ ok: true, value: { kind: "garrison", place: "turret", team: "tmp" } });
    expect(parseGroupForm(form({ kind: "rally", place: "moon", team: "NAM", name: "A" }))).toMatchObject({ ok: true, value: { place: null, team: null } });
    expect(parseGroupForm(form({ kind: "rally", name: "A", ratioInfantry: "50", ratioCavalry: "20", ratioArchers: "30" }))).toMatchObject({ ok: true, value: { ratio: { infantry: 50, cavalry: 20, archers: 30 } } });
    expect(parseGroupForm(form({ kind: "rally", name: "A", ratioInfantry: "50", ratioCavalry: "20" })).ok).toBe(false);
  });

  it("names what is missing or too long", () => {
    const bad = parseGroupForm(form({ kind: "x", name: " ", note: "n".repeat(200) }));
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(["kind", "name", "note"]);
    expect(parseGroupForm(form({ kind: "rally", name: "n".repeat(61) })).ok).toBe(false);
  });
});

describe("troop ratios", () => {
  const fields = (infantry: string, cavalry: string, archers: string) => {
    const fd = new FormData();
    fd.set("sendInfantry", infantry);
    fd.set("sendCavalry", cavalry);
    fd.set("sendArchers", archers);
    return fd;
  };

  it("reads three whole percentages that add up to 100; all empty is no ratio", () => {
    expect(parseRatioFields(fields("", "", ""), "send")).toEqual({ ok: true, value: null });
    expect(parseRatioFields(new FormData(), "send")).toEqual({ ok: true, value: null });
    expect(parseRatioFields(fields("50", "40", "10"), "send")).toEqual({ ok: true, value: { infantry: 50, cavalry: 40, archers: 10 } });
    // An empty field next to a number is 0: "archers only" is one number.
    expect(parseRatioFields(fields("", "", "100"), "send")).toEqual({ ok: true, value: ARCHERS });
  });

  it("refuses anything else", () => {
    for (const bad of [["50", "40", "5"], ["60", "60", ""], ["-10", "60", "50"], ["33.4", "33.3", "33.3"], ["x", "", ""], ["1000", "", ""]]) {
      expect(parseRatioFields(fields(bad[0], bad[1], bad[2]), "send")).toEqual({ ok: false, error: RATIO_PROBLEM });
    }
  });

  it("reads a stored ratio tolerantly", () => {
    expect(parseRatio({ infantry: 50, cavalry: 40, archers: 10 })).toEqual({ infantry: 50, cavalry: 40, archers: 10 });
    for (const bad of [null, "50/40/10", { infantry: 50, cavalry: 40 }, { infantry: 50, cavalry: 40, archers: 20 }, { infantry: 50.5, cavalry: 39.5, archers: 10 }, { infantry: "50", cavalry: 40, archers: 10 }]) expect(parseRatio(bad)).toBeNull();
    expect(ratioText({ infantry: 50, cavalry: 40, archers: 10 })).toBe("50/40/10");
  });
});

describe("what players get", () => {
  const plan = value(placeMembers(two(), "g1", [fromSurvey("r1", "Aurelia"), byHand("Greta", "Nam")], ids()));

  it("carries names and tags, never an id of a player or an answer", () => {
    const shown = publicGroups(plan, new Set(["r1"]));
    expect(shown[0].members).toEqual([
      { name: "Aurelia", tag: "NAM", send: null, troops: null, reserve: false, mine: true, hold: null, hero: null, holdHero: null },
      { name: "Greta", tag: "Nam", send: null, troops: null, reserve: false, mine: false, hold: null, hero: null, holdHero: null },
    ]);
    const sent = JSON.stringify(publicGroups(plan));
    expect(sent).not.toContain("r1");
    expect(sent).not.toContain("m1");
    expect(sent).not.toContain("responseId");
  });

  it("filters by name, tag or group, case ignored", () => {
    const group = { name: "Rally of Aurelia" };
    const greta = { name: "Greta", tag: "Nam" };
    expect(matchesGroupFilter(group, greta, "")).toBe(true);
    expect(matchesGroupFilter(group, greta, "gre")).toBe(true);
    expect(matchesGroupFilter(group, greta, "[nam]")).toBe(true);
    expect(matchesGroupFilter(group, greta, "aurelia")).toBe(true);
    expect(matchesGroupFilter(group, greta, "borin")).toBe(false);
  });

  it("counts the players per alliance, tags case-sensitive, most first", () => {
    const more = value(placeMembers(plan, "g2", [byHand("Hakon"), byHand("Ida", "NAM"), byHand("Jon", "NAM")], ids("y")));
    expect(allianceCounts(publicGroups(more))).toEqual([{ tag: "NAM", count: 3 }, { tag: "Nam", count: 1 }]);
    expect(allianceCounts([])).toEqual([]);
  });

  it("writes the groups for the game chat, empty ones left out", () => {
    expect(groupsChat(plan)).toBe("Rally Rally of Aurelia: [NAM] Aurelia, [Nam] Greta");
    const noted = value(placeMembers(plan, "g2", [byHand("Hakon")], ids("x")));
    expect(groupsChat(noted).split("\n")[1]).toBe("Garrison Castle (Holds the castle): Hakon");
    expect(groupsChat(NO_GROUPS)).toBe("");
    // Ratios are written infantry/cavalry/archers: the group's after its name, a player's own after theirs.
    const withRatios = value(setMemberSend(value(editGroup(plan, "g1", { ...rally, ratio: { infantry: 50, cavalry: 20, archers: 30 } })), "m2", ARCHERS));
    const placed = value(editGroup(noted, "g2", { ...garrison, place: "turret", team: "tmp" }));
    expect(groupsChat(placed).split("\n")[1]).toBe("[TMP] Turret garrison Castle (Holds the castle): Hakon");
    expect(groupKindText({ kind: "rally", place: "castle", team: "kvk" })).toBe("[KvK] Castle rally");
    expect(groupKindText({ kind: "garrison", place: null, team: null })).toBe("Garrison");
    // Places per battle alliance: a player in two groups counts in both.
    expect(teamCounts(value(editGroup(placed, "g1", { ...rally, team: "kvk" })))).toEqual({ kvk: 2, tmp: 1, none: 0 });
    expect(teamCounts(plan)).toEqual({ kvk: 0, tmp: 0, none: 2 });
    expect(groupsChat(withRatios)).toBe("Rally Rally of Aurelia (50/20/30): [NAM] Aurelia, [Nam] Greta (0/0/100)");
  });
});

describe("troop numbers", () => {
  const form = (fields: Record<string, string>) => {
    const fd = new FormData();
    for (const [name, text] of Object.entries(fields)) fd.set(name, text);
    return fd;
  };
  const troops = (infantry: [Troops["infantry"]["tier"], Troops["infantry"]["tg"]], cavalry: typeof infantry, archers: typeof infantry): Troops => ({
    infantry: { tier: infantry[0], tg: infantry[1] },
    cavalry: { tier: cavalry[0], tg: cavalry[1] },
    archers: { tier: archers[0], tg: archers[1] },
  });
  const RATIO = { infantry: 50, cavalry: 20, archers: 30 };

  it("reads stored numbers tolerantly", () => {
    expect(parseTroops({ infantry: 100000, cavalry: 0, archers: 20000 })).toEqual({ infantry: 100000, cavalry: 0, archers: 20000 });
    expect(parseTroops({ infantry: 0, cavalry: 0, archers: 0 })).toBeNull();
    expect(parseTroops({ infantry: 1.5, cavalry: 0, archers: 0 })).toBeNull();
    expect(parseTroops({ infantry: -1, cavalry: 0, archers: 0 })).toBeNull();
    expect(parseTroops("120000")).toBeNull();
    const read = parseGroupsState({ plans: { p: { groups: [{ id: "g", name: "A", capacity: 300000, maxEach: "x", members: [{ id: "m", name: "B", troops: { infantry: 5, cavalry: 0, archers: 0 } }] }] } } });
    expect(read.p.groups[0]).toMatchObject({ capacity: 300000, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const });
    expect(read.p.groups[0].members[0].troops).toEqual({ infantry: 5, cavalry: 0, archers: 0 });
  });

  it("reads typed numbers with or without separators", () => {
    expect(parseAmountField(form({ capacity: "300,000" }), "capacity")).toEqual({ ok: true, value: 300000 });
    expect(parseAmountField(form({ capacity: "300.000" }), "capacity")).toEqual({ ok: true, value: 300000 });
    expect(parseAmountField(form({ capacity: " 300 000 " }), "capacity")).toEqual({ ok: true, value: 300000 });
    expect(parseAmountField(form({}), "capacity")).toEqual({ ok: true, value: null });
    expect(parseAmountField(form({ capacity: "0" }), "capacity")).toEqual({ ok: true, value: null });
    expect(parseAmountField(form({ capacity: "150k" }), "capacity").ok).toBe(false);
    expect(parseAmountField(form({ capacity: "12345678" }), "capacity").ok).toBe(false);
    expect(parseTroopFields(form({}), "troops")).toEqual({ ok: true, value: null });
    expect(parseTroopFields(form({ troopsInfantry: "120,000", troopsArchers: "30000" }), "troops")).toEqual({ ok: true, value: { infantry: 120000, cavalry: 0, archers: 30000 } });
    expect(parseTroopFields(form({ troopsInfantry: "many" }), "troops")).toEqual({ ok: false, error: TROOPS_PROBLEM });
    expect(parseGroupForm(form({ kind: "rally", name: "A", capacity: "300,000", maxEach: "150000" }))).toMatchObject({ ok: true, value: { capacity: 300000, maxEach: 150000 } });
    expect(parseGroupForm(form({ kind: "rally", name: "A", capacity: "lots" }))).toMatchObject({ ok: false, errors: { capacity: expect.any(String) } });
  });

  it("writes numbers the same everywhere", () => {
    expect(troopsText(0)).toBe("0");
    expect(troopsText(999)).toBe("999");
    expect(troopsText(120000)).toBe("120,000");
    expect(troopsText(1234567)).toBe("1,234,567");
    expect(countText({ infantry: 120000, cavalry: 0, archers: 30000 })).toBe("120,000/0/30,000");
  });

  it("ranks troops by Truegold level first, then tier, and knows nothing of a name added by hand", () => {
    // TG8 T11, then TG8 T10, then TG7 T11, then TG7 T10.
    const order = [troops(["t11", 8], ["t10", 8], ["t11", 7]), troops(["t10", 7], ["t11", 6], ["below", 0])].flatMap((entry) => (["infantry", "cavalry", "archers"] as const).map((type) => troopQuality(entry, type)));
    expect(order).toEqual([...order].sort((a, b) => b - a));
    expect(new Set(order).size).toBe(order.length);
    const mine = troops(["t10", 8], ["t11", 5], ["below", 0]);
    expect(troopQuality(mine, "infantry")).toBeGreaterThan(troopQuality(mine, "cavalry"));
    expect(troopQuality(mine, "cavalry")).toBeGreaterThan(troopQuality(mine, "archers"));
    expect(troopQuality(mine, "archers")).toBeGreaterThan(troopQuality(undefined, "archers"));
  });

  function group(members: number, capacity: number | null, maxEach: number | null, ratio: typeof RATIO | null = RATIO, leader: { infantry: number; cavalry: number; archers: number } | null = null): PlanGroups {
    const made = value(addGroup(NO_GROUPS, { kind: "rally", place: null, team: null, name: "R", note: "", ratio, capacity, leader, leaderMarch: null, leaderBuff: false, maxEach, minTier: "below", minTg: 0 }, "g1"));
    if (members === 0) return made;
    return value(placeMembers(made, "g1", Array.from({ length: members }, (_, n) => fromSurvey(`r${n + 1}`, `P${n + 1}`)), ids()));
  }

  it("needs a ratio, a total and players", () => {
    expect(shareTroops(group(3, null, null), "g1", new Map())).toEqual({ ok: false, error: SHARE_NEEDS });
    expect(shareTroops(group(3, 300000, null, null), "g1", new Map())).toEqual({ ok: false, error: SHARE_NEEDS });
    expect(shareTroops(group(0, 300000, null), "g1", new Map()).ok).toBe(false);
    expect(shareTroops(group(3, 300000, null), "nope", new Map())).toEqual({ ok: false, error: GROUP_GONE });
  });

  it("rounds a march down to whole thousands, or uses it to the troop when the battle is set to exact numbers", () => {
    const flat = troops(["t10", 5], ["t10", 5], ["t10", 5]);
    const marches = new Map<string, KnownPlayer>([
      ["r1", { troops: flat, march: 163450 }],
      ["r2", { troops: flat, march: 141999 }],
      ["r3", { troops: flat, march: 120500 }],
    ]);
    const plan = group(3, 900000, null);
    const total = (made: PlanGroups) => made.groups[0].members.map((member) => (member.troops ? member.troops.infantry + member.troops.cavalry + member.troops.archers : 0));
    expect(total(value(shareTroops(plan, "g1", marches)))).toEqual([163000, 141000, 120000]);
    const exact = value(setExact(plan, true));
    expect(exact.exact).toBe(true);
    expect(total(value(shareTroops(exact, "g1", marches)))).toEqual([163450, 141999, 120500]);
    // The setting is stored with the groups, and switching it off removes it again.
    expect(parseGroupsState({ plans: { p: JSON.parse(JSON.stringify(exact)) } }).p.exact).toBe(true);
    expect(setExact(exact, true)).toMatchObject({ ok: false });
    expect(value(setExact(exact, false)).exact).toBeUndefined();
  });

  it("gives everyone the same number and each type to the players with the best troops of it", () => {
    const quality = new Map<string, KnownPlayer>([
      ["r1", { troops: troops(["t11", 8], ["t10", 5], ["t10", 5]), march: null }], // the best infantry
      ["r2", { troops: troops(["t10", 5], ["t10", 5], ["t11", 8]), march: null }], // the best archers
      ["r3", { troops: troops(["t10", 6], ["t10", 6], ["t10", 5]), march: null }],
    ]);
    const shared = value(shareTroops(group(3, 300000, 100000), "g1", quality));
    expect(shared.groups[0].members.map((member) => member.troops)).toEqual([
      { infantry: 100000, cavalry: 0, archers: 0 },
      { infantry: 0, cavalry: 10000, archers: 90000 },
      { infantry: 50000, cavalry: 50000, archers: 0 },
    ]);
    const totals = troopTotals(shared.groups[0]);
    expect(totals).toMatchObject({ sent: { infantry: 150000, cavalry: 60000, archers: 90000 }, total: 300000, share: RATIO, target: { infantry: 150000, cavalry: 60000, archers: 90000 }, missing: 0, over: 0, full: false });
  });

  it("keeps to the most one player sends, in whole thousands, and still meets the ratio", () => {
    // 7 players, 1,000,000 asked for, but at most 120,500 each: 120,000 each, 840,000 in all.
    const shared = value(shareTroops(group(7, 1000000, 120500), "g1", new Map()));
    const totals = troopTotals(shared.groups[0]);
    for (const member of shared.groups[0].members) expect(member.troops!.infantry + member.troops!.cavalry + member.troops!.archers).toBe(120000);
    expect(totals.total).toBe(840000);
    expect(totals.sent).toEqual({ infantry: 420000, cavalry: 168000, archers: 252000 });
    expect(totals.sent).toEqual(totals.target);
  });

  it("asks nobody for more than they can send, and fills the rally with the biggest marches first", () => {
    const any = troops(["t10", 5], ["t10", 5], ["t10", 5]);
    const known = new Map<string, KnownPlayer>([
      ["r1", { troops: any, march: 60000 }],
      ["r2", { troops: any, march: 200000 }],
      ["r3", { troops: any, march: null }],
    ]);
    // The biggest march sends all of its 200,000, then the 60,000; the player whose capacity nobody knows gets what is left.
    const sums = (plan: PlanGroups) => plan.groups[0].members.map((member) => member.troops!.infantry + member.troops!.cavalry + member.troops!.archers);
    const shared = value(shareTroops(group(3, 300000, null), "g1", known));
    expect(sums(shared)).toEqual([60000, 200000, 40000]);
    // Once the rally is full, whoever comes after gets no numbers: free for another rally.
    const full = value(shareTroops(group(3, 250000, null), "g1", new Map([...known, ["r3", { troops: any, march: 50000 }]]))).groups[0];
    expect(full.members.map((member) => member.troops && member.troops.infantry + member.troops.cavalry + member.troops.archers)).toEqual([50000, 200000, null]);
    expect(troopTotals(full)).toMatchObject({ total: 250000, missing: 1 });
    expect(troopTotals(shared.groups[0]).sent).toEqual({ infantry: 150000, cavalry: 60000, archers: 90000 });
    // With "most one player sends" at 100,000 the rally stays short of its total: 260,000.
    expect(sums(value(shareTroops(group(3, 300000, 100000), "g1", known)))).toEqual([60000, 100000, 100000]);
  });

  it("fills the rally hour by hour: whoever covers an hour others are away for gets numbers too", () => {
    const any = troops(["t10", 5], ["t10", 5], ["t10", 5]);
    // A rally of 300,000 over two hours: r1 and r4 play both, r2 only the first, r3 only the second.
    const known = new Map<string, KnownPlayer>([
      ["r1", { troops: any, march: 150000, hours: [720, 780] }],
      ["r2", { troops: any, march: 150000, hours: [720] }],
      ["r3", { troops: any, march: 100000, hours: [780] }],
      ["r4", { troops: any, march: 140000, hours: [720, 780] }],
    ]);
    const sums = (plan: PlanGroups) => plan.groups[0].members.map((member) => (member.troops ? member.troops.infantry + member.troops.cavalry + member.troops.archers : null));
    const shared = value(shareTroops(group(4, 300000, null), "g1", known, [720, 780]));
    // The two biggest fill the first hour; in the second r2 is away, so r4 sends all and r3 the 10,000 still missing.
    expect(sums(shared)).toEqual([150000, 150000, 10000, 140000]);
    const hours = new Map([...known].map(([id, player]) => [id, player.hours!]));
    expect(hourTroops(shared.groups[0], hours, [720, 780])).toEqual([
      { start: 720, troops: 440000, reserves: 0, short: 0 },
      { start: 780, troops: 300000, reserves: 0, short: 0 },
    ]);
    // The hours the players named are used when the battle's aren't given, and an hour nobody can fill is said so.
    expect(sums(value(shareTroops(group(4, 300000, null), "g1", known)))).toEqual([150000, 150000, 10000, 140000]);
    const two = value(shareTroops(group(2, 300000, null), "g1", known, [720, 780])).groups[0];
    expect(hourTroops(two, hours, [720, 780])).toEqual([
      { start: 720, troops: 300000, reserves: 0, short: 0 },
      { start: 780, troops: 150000, reserves: 0, short: 150000 },
    ]);
    // A player all of whose hours are full gets no numbers; without numbers or a capacity there is nothing to show.
    expect(sums(value(shareTroops(group(3, 300000, null), "g1", new Map([...known, ["r3", { troops: any, march: 100000, hours: [720] }]]), [720, 780])))).toEqual([150000, 150000, null]);
    expect(hourTroops(group(2, 300000, null).groups[0], hours, [720, 780])).toEqual([]);
  });

  it("counts the leader's own troops: the joiners share the rest, and the whole rally meets the ratio", () => {
    // A rally of 500,000 at 50/20/30 whose leader brings 200,000 infantry: three joiners send 100,000 each,
    // 50,000 infantry, 100,000 cavalry and 150,000 archers between them.
    const leader = { infantry: 200000, cavalry: 0, archers: 0 };
    const shared = value(shareTroops(group(3, 500000, null, RATIO, leader), "g1", new Map()));
    const totals = troopTotals(shared.groups[0]);
    expect(shared.groups[0].members.map((member) => member.troops)).toEqual([
      { infantry: 50000, cavalry: 50000, archers: 0 },
      { infantry: 0, cavalry: 50000, archers: 50000 },
      { infantry: 0, cavalry: 0, archers: 100000 },
    ]);
    expect(totals).toMatchObject({ sent: { infantry: 250000, cavalry: 100000, archers: 150000 }, total: 500000, share: RATIO, full: false });
    expect(totals.sent).toEqual(totals.target);
    // A leader who alone overfills a type: the joiners send none of it and split the rest as the other types lack.
    expect(neededTroops(100000, RATIO, { infantry: 400000, cavalry: 0, archers: 0 })).toEqual({ infantry: 0, cavalry: 40000, archers: 60000 });
    expect(neededTroops(300000, RATIO)).toEqual({ infantry: 150000, cavalry: 60000, archers: 90000 });
    expect(neededTroops(7, { infantry: 34, cavalry: 33, archers: 33 })).toEqual({ infantry: 2, cavalry: 2, archers: 3 });
    // The leader's troops alone are no numbers yet, and they must leave room for joiners.
    expect(troopTotals(group(2, 500000, null, RATIO, leader).groups[0])).toMatchObject({ total: 0, missing: 2 });
    expect(parseGroupForm(form({ kind: "rally", name: "A", capacity: "500000", leaderInfantry: "200,000" }))).toMatchObject({ ok: true, value: { leader } });
    expect(parseGroupForm(form({ kind: "rally", name: "A", capacity: "200000", leaderInfantry: "200000" }))).toMatchObject({ ok: false, errors: { leader: expect.any(String) } });
  });

  it("writes what a player can send with the buff they plan to use", () => {
    expect(marchText(150000, 0)).toBe("150,000");
    expect(marchText(150000, 20)).toBe("150,000 +20% = 180,000");
    expect(marchWithBuff(150001, 20)).toBe(180001);
    expect(marchWithBuff(null, 20)).toBeNull();
    expect([parseMarchBuff("20"), parseMarchBuff(20), parseMarchBuff("10"), parseMarchBuff(undefined)]).toEqual([20, 20, 0, 0]);
  });

  it("comes out at the ratio for any group size, total and answers", () => {
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % below;
    };
    const tiers = ["below", "t10", "t11"] as const;
    const levels = [0, 5, 6, 7, 8] as const;
    const pick = (): [(typeof tiers)[number], (typeof levels)[number]] => [tiers[random(3)], levels[random(5)]];
    for (let run = 0; run < 200; run++) {
      const members = 1 + random(20);
      const infantry = random(101);
      const cavalry = random(101 - infantry);
      const ratio = { infantry, cavalry, archers: 100 - infantry - cavalry };
      const plan = group(members, 1 + random(3000000), random(2) ? 1 + random(200000) : null, ratio);
      const quality = new Map<string, KnownPlayer>();
      for (let n = 1; n <= members; n++) if (random(4)) quality.set(`r${n}`, { troops: troops(pick(), pick(), pick()), march: random(3) ? 1000 + random(250000) : null });
      const result = shareTroops(plan, "g1", quality);
      if (!result.ok) continue;
      const made = result.value.groups[0];
      const totals = troopTotals(made);
      const sums = made.members.map((member) => (member.troops ? member.troops.infantry + member.troops.cavalry + member.troops.archers : 0));
      // Within the group's total, the most one player sends and each player's own march, and the totals exactly the ratio's.
      expect(totals.total).toBeLessThanOrEqual(made.capacity!);
      made.members.forEach((member, at) => {
        if (made.maxEach) expect(sums[at]).toBeLessThanOrEqual(made.maxEach);
        const march = quality.get(member.responseId!)?.march;
        if (march) expect(sums[at]).toBeLessThanOrEqual(march);
      });
      expect(totals.sent).toEqual(totals.target);
      expect(totals.over).toBe(0);
      expect(totals.full).toBe(false);
    }
  });

  it("adds numbers typed by hand up and says what is off", () => {
    let plan = group(3, 300000, 150000);
    plan = value(setMemberTroops(plan, "m1", { infantry: 160000, cavalry: 0, archers: 0 }));
    plan = value(setMemberTroops(plan, "m2", { infantry: 0, cavalry: 60000, archers: 100000 }));
    const totals = troopTotals(plan.groups[0]);
    expect(totals).toMatchObject({ total: 320000, missing: 1, over: 2, full: true, share: { infantry: 50, cavalry: 18.8, archers: 31.3 }, target: { infantry: 160000, cavalry: 64000, archers: 96000 } });
    expect(setMemberTroops(plan, "nope", null)).toEqual({ ok: false, error: MEMBER_GONE });
    expect(troopTotals(group(2, null, null, null).groups[0])).toMatchObject({ total: 0, share: null, target: null, missing: 2 });
    // Players and the chat get the numbers; they come before a player's percentages.
    expect(publicGroups(plan)[0].members[0].troops).toEqual({ infantry: 160000, cavalry: 0, archers: 0 });
    expect(groupsChat(value(setMemberSend(plan, "m1", ARCHERS)))).toContain("[NAM] P1 (160,000/0/0)");
  });

  it("keeps a player to the troop types the council allows", () => {
    expect(parseOnly(["archers", "infantry"])).toEqual(["infantry", "archers"]);
    expect(parseOnly(["infantry", "cavalry", "archers"])).toBeNull();
    expect(parseOnly([])).toBeNull();
    expect(parseOnly("infantry")).toBeNull();
    expect(parseOnlyField("")).toEqual({ keep: true });
    expect(parseOnlyField("all")).toEqual({ keep: false, value: null });
    expect(parseOnlyField("cavalry,archers")).toEqual({ keep: false, value: ["cavalry", "archers"] });
    // P3 has the worst infantry of the three, but is held to infantry: the others send the rest.
    const quality = new Map<string, KnownPlayer>([
      ["r1", { troops: troops(["t11", 8], ["t10", 5], ["t10", 5]), march: null }],
      ["r2", { troops: troops(["t11", 7], ["t10", 5], ["t11", 8]), march: null }],
      ["r3", { troops: troops(["t10", 5], ["t11", 8], ["t11", 8]), march: null }],
    ]);
    const plan = value(setMemberOnly(group(3, 300000, null), "m3", ["infantry"]));
    const made = value(shareTroops(plan, "g1", quality)).groups[0];
    expect(made.members[2].troops).toEqual({ infantry: 100000, cavalry: 0, archers: 0 });
    expect(troopTotals(made).sent).toEqual({ infantry: 150000, cavalry: 60000, archers: 90000 });
    // Everyone held to infantry can't make 50/20/30: they send the infantry there is room for, and the gap shows.
    let all = group(3, 300000, null);
    for (const id of ["m1", "m2", "m3"]) all = value(setMemberOnly(all, id, ["infantry"]));
    const short = troopTotals(value(shareTroops(all, "g1", quality)).groups[0]);
    // Infantry's share is 150,000; it may go over by 2% of the 300,000 the rally holds.
    expect(short.sent).toEqual({ infantry: 156000, cavalry: 0, archers: 0 });
    expect(RATIO_TOLERANCE).toBe(2);
    expect(troopTotals(made).tolerance).toBe(6000);
    // The leader's troops from their capacity: with the buff and the ratio, unless typed.
    expect(suggestedLeader(250000, true, RATIO)).toEqual({ infantry: 150000, cavalry: 60000, archers: 90000 });
    const typed = { kind: "rally", name: "A", ratioInfantry: "50", ratioCavalry: "20", ratioArchers: "30", capacity: "1,400,000", leaderMarch: "250,000" };
    expect(parseGroupForm(form({ ...typed, leaderBuff: "yes" }))).toMatchObject({ ok: true, value: { leaderMarch: 250000, leaderBuff: true, leader: { infantry: 150000, cavalry: 60000, archers: 90000 } } });
    expect(parseGroupForm(form({ ...typed, leaderInfantry: "200,000" }))).toMatchObject({ ok: true, value: { leaderBuff: false, leader: { infantry: 200000, cavalry: 0, archers: 0 } } });
    expect(parseGroupForm(form({ kind: "rally", name: "A", leaderMarch: "250,000" }))).toMatchObject({ ok: true, value: { leader: null, leaderMarch: 250000 } });
    expect(parseGroupForm(form({ ...typed, leaderMarch: "lots" }))).toMatchObject({ ok: false, errors: { leaderMarch: expect.any(String) } });
    expect(setMemberOnly(plan, "nope", null)).toEqual({ ok: false, error: MEMBER_GONE });
  });

  it("tells reserves what to bring and counts them apart", () => {
    const plan = value(setMemberReserve(value(setMemberTroops(group(4, 300000, null), "m4", { infantry: 5, cavalry: 0, archers: 0 })), "m4", true));
    expect(plan.groups[0].members[3]).toMatchObject({ reserve: true, troops: null });
    const made = value(shareTroops(plan, "g1", new Map())).groups[0];
    // The rally is filled by the three regular players; the reserve brings what the biggest of them sends, at the group's ratio.
    expect(made.members.map((member) => (member.troops ? member.troops.infantry + member.troops.cavalry + member.troops.archers : null))).toEqual([100000, 100000, 100000, 100000]);
    expect(made.members[3].troops).toEqual({ infantry: 50000, cavalry: 20000, archers: 30000 });
    expect(troopTotals(made)).toMatchObject({ total: 300000, missing: 0 });
    // Never more than the reserve can send, and only the troop types they are held to.
    const small = value(shareTroops(plan, "g1", new Map([["r4", { troops: undefined, march: 45500 } as unknown as KnownPlayer]]))).groups[0];
    expect(small.members[3].troops).toEqual({ infantry: 23000, cavalry: 9000, archers: 13000 });
    const held = value(shareTroops(value(setMemberOnly(plan, "m4", ["archers"])), "g1", new Map())).groups[0];
    expect(held.members[3].troops).toEqual({ infantry: 0, cavalry: 0, archers: 100000 });
    expect(publicGroups(made ? { ...plan, groups: [made] } : plan)[0].members[3].reserve).toBe(true);
    expect(groupsChat({ ...plan, groups: [made] })).toMatch(/\| Reserve: \[NAM\] P4$/);
    expect(parseGroupsState({ plans: { p: { groups: [{ id: "g", name: "A", members: [{ id: "m", name: "B", reserve: true, only: ["cavalry"] }] }], skip: ["r1", "r1", 5, ""] } } }).p).toMatchObject({ skip: ["r1"], groups: [{ members: [{ reserve: true, only: ["cavalry"] }] }] });
  });
});

describe("a rally that becomes a defence, and the joiner heroes", () => {
  const ATTACK = { infantry: 50, cavalry: 20, archers: 30 };
  const DEFENCE = { infantry: 60, cavalry: 20, archers: 20 };
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [name, field] of Object.entries(fields)) data.set(name, field);
    return data;
  };
  const input = { kind: "rally" as const, place: null, team: null, name: "R", note: "", ratio: ATTACK, capacity: 400000, leader: null as { infantry: number; cavalry: number; archers: number } | null, leaderMarch: 100000, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const, holdRatio: DEFENCE };
  const member = (n: number, reserve = false) => ({ name: `P${n}`, tag: "NAM", responseId: `r${n}`, send: null, troops: null, only: null, reserve });
  const sum = (count: { infantry: number; cavalry: number; archers: number } | null | undefined) => (count ? count.infantry + count.cavalry + count.archers : null);
  function plan(extra: Partial<typeof input> = {}, members = [member(1), member(2), member(3)]): PlanGroups {
    return value(placeMembers(value(addGroup(NO_GROUPS, { ...input, ...extra }, "g1")), "g1", members, ids()));
  }

  it("gives everyone a second set of numbers at the defence ratio, for the same capacity", () => {
    const made = value(shareTroops(plan({ leader: { infantry: 50000, cavalry: 20000, archers: 30000 } }), "g1", new Map())).groups[0];
    // The attack: 300,000 from the joiners so that the whole rally is 50/20/30.
    expect(made.members.map((entry) => sum(entry.troops))).toEqual([100000, 100000, 100000]);
    // The defence: the leader's 100,000 at 60/20/20, the joiners fill the rest of 240,000/80,000/80,000.
    expect(made.members.map((entry) => sum(entry.hold))).toEqual([100000, 100000, 100000]);
    const held = made.members.reduce((total, entry) => ({ infantry: total.infantry + entry.hold!.infantry, cavalry: total.cavalry + entry.hold!.cavalry, archers: total.archers + entry.hold!.archers }), { infantry: 0, cavalry: 0, archers: 0 });
    expect(held).toEqual({ infantry: 180000, cavalry: 60000, archers: 60000 });
    // Without a defence ratio there is no second set, and one from before goes.
    const plain = value(shareTroops({ ...NO_GROUPS, groups: [{ ...made, holdRatio: null }] }, "g1", new Map())).groups[0];
    expect(plain.members.every((entry) => entry.hold === undefined)).toBe(true);
    // The form reads it, the stored value keeps it, and players get both.
    expect(parseGroupForm(form({ kind: "rally", name: "A", holdInfantry: "60", holdCavalry: "20", holdArchers: "20" }))).toMatchObject({ ok: true, value: { holdRatio: DEFENCE } });
    expect(parseGroupForm(form({ kind: "rally", name: "A", holdInfantry: "60" }))).toMatchObject({ ok: false, errors: { hold: expect.any(String) } });
    const read = parseGroupsState({ plans: { p: JSON.parse(JSON.stringify({ ...NO_GROUPS, groups: [made] })) } }).p.groups[0];
    expect(read).toMatchObject({ holdRatio: DEFENCE });
    expect(read.members[0].hold).toEqual(made.members[0].hold);
    const shown = publicGroups({ ...NO_GROUPS, groups: [made] })[0];
    expect(shown.holdRatio).toEqual(DEFENCE);
    expect(shown.members[0].hold).toEqual(made.members[0].hold);
    // Without the defence ratio nothing of a defence is shown, even while the numbers are still stored.
    const attackOnly = publicGroups({ ...NO_GROUPS, groups: [{ ...made, holdRatio: null }] })[0];
    expect(attackOnly.members.every((entry) => entry.hold === null && entry.holdHero === null)).toBe(true);
  });

  it("tells one player per wanted hero to put it first", () => {
    const needs = { rally: ["chenko", "chenko", "saul"], garrison: ["amane"] };
    const known = new Map<string, KnownPlayer>([
      ["r1", { troops: undefined as never, march: null, heroes: [], hours: [720] }],
      ["r2", { troops: undefined as never, march: null, heroes: ["saul"], hours: [720, 780] }],
      ["r3", { troops: undefined as never, march: null, heroes: [], hours: [720, 780] }],
    ]);
    const base = value(setHeroNeeds(plan({}, [member(1), member(2), member(3), member(4, true)]), needs, new Set(["chenko", "saul", "amane"])));
    // Chenko isn't asked in the survey, so anyone brings it: the players with more hours first. Saul is asked: only the player who ticked it.
    const made = assignHeroes(base, new Set(["saul"]), known).groups[0];
    // Whoever is left, the reserve too, carries the line-up's mix as far as they can: nobody else ticked Saul, so Chenko.
    expect(made.members.map((entry) => entry.hero)).toEqual(["chenko", "chenko", "chenko", "chenko"]);
    expect(heroGaps(made, needs)).toEqual({ hero: ["saul"], holdHero: [] });
    // The defence afterwards has its own hero; a reserve is never picked.
    expect(made.members.map((entry) => entry.holdHero)).toEqual(["amane", "amane", "amane", "amane"]);
    // When Saul's owner isn't taken by an earlier hero, every place is filled.
    const fits = assignHeroes({ ...base, heroes: { rally: ["saul", "chenko", "chenko"], garrison: [] } }, new Set(["saul"]), known).groups[0];
    expect(fits.members.map((entry) => entry.hero)).toEqual(["chenko", "saul", "chenko", "chenko"]);
    // The others share the line-up in its proportion: two and two of four stay half and half over ten players.
    const ten = Array.from({ length: 10 }, (_, at) => member(at + 1));
    const spread = assignHeroes(value(setHeroNeeds(plan({}, ten), { rally: ["chenko", "chenko", "amane", "amane"], garrison: [] }, new Set(["chenko", "amane"]))), new Set(), new Map()).groups[0];
    expect(spread.members.filter((entry) => entry.hero === "chenko")).toHaveLength(5);
    expect(spread.members.filter((entry) => entry.hero === "amane")).toHaveLength(5);
    expect(heroGaps(fits, { rally: ["saul", "chenko", "chenko"], garrison: [] })).toEqual({ hero: [], holdHero: [] });
    // A garrison takes the defence heroes; a rally without a defence ratio none for the defence.
    expect(heroesWanted({ kind: "garrison", holdRatio: null }, needs)).toEqual({ hero: ["amane"], holdHero: [] });
    expect(heroesWanted({ kind: "rally", holdRatio: null }, needs)).toEqual({ hero: needs.rally, holdHero: [] });
    expect(heroesWanted({ kind: "rally", holdRatio: DEFENCE }, undefined)).toEqual({ hero: [], holdHero: [] });
    // A group's own heroes go before the battle's, side by side: its own defence, the battle's attack.
    const own = { rally: [], garrison: ["saul", "saul"] };
    expect(heroesWanted({ kind: "rally", holdRatio: DEFENCE, heroNeeds: own }, needs)).toEqual({ hero: needs.rally, holdHero: ["saul", "saul"] });
    expect(heroesWanted({ kind: "garrison", holdRatio: null, heroNeeds: own }, undefined)).toEqual({ hero: ["saul", "saul"], holdHero: [] });
    const ownForm = new FormData();
    for (const [name, field] of [["kind", "rally"], ["name", "A"], ["ownRally", ""], ["ownGarrison", "saul"], ["ownGarrison", ""], ["ownGarrison", "saul"]]) ownForm.append(name, field);
    expect(parseGroupForm(ownForm)).toMatchObject({ ok: true, value: { heroNeeds: own } });
    expect(parseGroupsState({ plans: { p: { groups: [{ id: "g", name: "A", heroNeeds: own }] } } }).p.groups[0].heroNeeds).toEqual(own);
    expect(heroChoices({ ...base, groups: [{ ...base.groups[0], heroNeeds: own }] })).toEqual(["chenko", "saul", "amane"]);
    // Only heroes of the catalogue, four at most; none at all clears the setting.
    expect(value(setHeroNeeds(base, { rally: ["chenko", "x", "chenko", "chenko", "chenko", "chenko"], garrison: [] }, new Set(["chenko"]))).heroes).toEqual({ rally: ["chenko", "chenko", "chenko", "chenko"], garrison: [] });
    expect(value(setHeroNeeds(base, { rally: [], garrison: ["x"] }, new Set(["chenko"]))).heroes).toBeUndefined();
    // The council's own pick, and what players get: the hero's name, never an id of an answer.
    const first = made.members[0].id;
    const byHand = value(setMemberHero({ ...base, groups: [made] }, first, "hero", "saul"));
    expect(byHand.groups[0].members[0].hero).toBe("saul");
    expect(value(setMemberHero(byHand, first, "hero", null)).groups[0].members[0].hero).toBeUndefined();
    expect(setMemberHero(byHand, first, "hero", "yeonwoo")).toMatchObject({ ok: false });
    const HERO_NAMES: Record<string, string> = { chenko: "Chenko", saul: "Saul", amane: "Amane" };
    const shown = publicGroups(byHand, new Set(), (id) => (id in HERO_NAMES ? { name: HERO_NAMES[id], icon: `/heroes/${id}.png` } : null))[0];
    expect(shown.members.map((entry) => entry.hero?.name ?? null)).toEqual(["Saul", "Chenko", "Chenko", "Chenko"]);
    expect(shown.members[1].holdHero).toEqual({ name: "Amane", icon: "/heroes/amane.png" });
    // "Where do I go?": the browser's own accounts first, then whoever the typed letters name; one entry per player with every place.
    const twice = publicGroups({ ...byHand, groups: [byHand.groups[0], { ...byHand.groups[0], id: "g2", name: "Second" }] });
    const ownPlaces = playerPlaces(twice, new Set([`${twice[0].id}:1`]), "");
    expect(ownPlaces).toHaveLength(1);
    expect(ownPlaces[0]).toMatchObject({ name: twice[0].members[1].name, mine: true });
    expect(ownPlaces[0].places.map((place) => place.group.name)).toEqual([twice[0].name]);
    expect(playerPlaces(twice, new Set(), twice[0].members[0].name.slice(0, 1))).toEqual([]);
    const typed = playerPlaces(twice, new Set([`${twice[0].id}:1`]), twice[0].members[0].name.toUpperCase());
    expect(typed[0].mine).toBe(true);
    expect(typed.find((entry) => entry.name === twice[0].members[0].name)?.places.map((place) => place.group.id)).toEqual([twice[0].id, "g2"]);
    expect(playerPlaces(twice, new Set(), "second")).toEqual([]);
    expect(JSON.stringify(shown)).not.toMatch(/r[1234]"/u);
    expect(parseGroupsState({ plans: { p: JSON.parse(JSON.stringify(byHand)) } }).p).toMatchObject({ heroes: needs, groups: [{ members: [{ hero: "saul" }, { hero: "chenko", holdHero: "amane" }, { hero: "chenko" }, {}] }] });
  });
});

describe("automatic placing", () => {
  const T = (tier: "below" | "t10" | "t11", tg: 0 | 5 | 6 | 7 | 8) => ({ tier, tg });
  const SLOTS = [720, 780, 840];
  const player = (n: number, infantry: ReturnType<typeof T>, archers: ReturnType<typeof T>, hours = SLOTS, march: number | null = 100000): AutoPlayer => ({ id: `r${n}`, name: `P${n}`, tag: "NAM", hours, troops: { infantry, cavalry: T("below", 0), archers }, march });
  const sized = (name: string, capacity: number | null, ratio = { infantry: 100, cavalry: 0, archers: 0 }) => ({ kind: "rally" as const, place: null, team: null, name, note: "", ratio, capacity, leader: null, leaderMarch: null, leaderBuff: false, maxEach: null, minTier: "below" as const, minTg: 0 as const });
  const options = { perPlayer: 1, reservePlaces: 0, perGroup: 12, reserves: 0, fresh: false, slots: SLOTS };
  function placed(result: ReturnType<typeof autoPlace>) {
    if (!result.ok) throw new Error(result.error);
    return result;
  }
  const names = (plan: PlanGroups, at: number, reserve = false) => plan.groups[at].members.filter((member) => member.reserve === reserve).map((member) => member.name);

  it("fills the groups in the list's order, the best troops first", () => {
    const plan = value(addGroup(value(addGroup(NO_GROUPS, sized("Whale", 200000), "g1")), sized("Second", 200000), "g2"));
    const players = [player(1, T("t10", 5), T("t10", 5)), player(2, T("t11", 8), T("t10", 5)), player(3, T("t10", 6), T("t10", 5)), player(4, T("t11", 7), T("t10", 5))];
    const made = placed(autoPlace(plan, players, options, ids()));
    expect(names(made.value, 0)).toEqual(["P2", "P4"]);
    expect(names(made.value, 1)).toEqual(["P3", "P1"]);
    expect(made.result).toEqual({ placed: 4, reserves: 0, unsized: 0, short: 0 });
  });

  it("makes a rally for each survey leader, who never joins their own", () => {
    const leaders = [
      { id: "r2", name: "P2", tag: "NAM", rally: 200000, march: 100000, buff: true },
      { id: "r9", name: "P9", tag: null, rally: 300000, march: null, buff: false },
    ];
    const made = value(groupsFromSurvey(NO_GROUPS, leaders, ids()));
    expect(made.groups.map(({ name, kind, capacity, leaderMarch, leaderBuff, leaderId }) => ({ name, kind, capacity, leaderMarch, leaderBuff, leaderId }))).toEqual([
      { name: "[NAM] P2", kind: "rally", capacity: 200000, leaderMarch: 100000, leaderBuff: true, leaderId: "r2" },
      { name: "P9", kind: "rally", capacity: 300000, leaderMarch: null, leaderBuff: false, leaderId: "r9" },
    ]);
    // Nothing twice, and a group of the leader's name that the council made by hand becomes theirs with its own numbers.
    expect(groupsFromSurvey(made, leaders, ids())).toMatchObject({ ok: false });
    expect(groupsFromSurvey(NO_GROUPS, [], ids())).toMatchObject({ ok: false });
    const byHand = value(placeMembers(value(addGroup(NO_GROUPS, sized("[NAM] P2", 900000), "g1")), "g1", [{ name: "P2", tag: "NAM", responseId: "r2", send: null, troops: null, only: null, reserve: false }], ids()));
    const taken = value(groupsFromSurvey(byHand, leaders.slice(0, 1), ids()));
    expect(taken.groups).toHaveLength(1);
    expect(taken.groups[0]).toMatchObject({ id: "g1", capacity: 900000, leaderMarch: 100000, leaderBuff: true, leaderId: "r2", members: [] });
    // The best player of the battle leads the first rally: the placing passes over them there and takes them for the next one.
    const two = value(groupsFromSurvey(NO_GROUPS, [leaders[0]], ids()));
    const plan = value(addGroup(two, sized("Second", 200000), "g2"));
    const players = [player(1, T("t10", 5), T("t10", 5)), player(2, T("t11", 8), T("t10", 5)), player(3, T("t10", 6), T("t10", 5))];
    const auto = placed(autoPlace({ ...plan, groups: plan.groups.map((group) => ({ ...group, ratio: { infantry: 100, cavalry: 0, archers: 0 } })) }, players, { ...options, perPlayer: 2 }, ids()));
    expect(names(auto.value, 0)).not.toContain("P2");
    expect(names(auto.value, 1)).toContain("P2");
    // By hand it is refused too, and the link goes with the leader's answer. Players never get the id.
    const own = two.groups[0].id;
    expect(placeMembers(two, own, [{ name: "P2", tag: "NAM", responseId: "r2", send: null, troops: null, only: null, reserve: false }], ids())).toEqual({ ok: false, error: LEADS_IT });
    const elsewhere = value(placeMembers(plan, "g2", [{ name: "P2", tag: "NAM", responseId: "r2", send: null, troops: null, only: null, reserve: false }], ids()));
    expect(moveMember(elsewhere, elsewhere.groups[1].members[0].id, own)).toEqual({ ok: false, error: LEADS_IT });
    expect(JSON.stringify(publicGroups(elsewhere))).not.toContain("r2");
    expect(parseGroupsState({ plans: { p: JSON.parse(JSON.stringify(two)) } }).p.groups[0].leaderId).toBe("r2");
    expect(value(detachResponses(two, new Set(["r2"]))).groups[0].leaderId).toBeUndefined();
    expect(value(detachResponses(two, new Set(["r5"]))).groups[0].leaderId).toBe("r2");
    expect(value(detachResponses(two, null)).groups[0].leaderId).toBeUndefined();
  });

  it("picks for the troop type the ratio still lacks", () => {
    const plan = value(addGroup(NO_GROUPS, sized("Mixed", 200000, { infantry: 50, cavalry: 0, archers: 50 }), "g1"));
    const players = [player(1, T("t11", 8), T("below", 0)), player(2, T("t11", 7), T("below", 0)), player(3, T("t10", 5), T("t11", 8))];
    expect(names(placed(autoPlace(plan, players, options, ids())).value, 0)).toEqual(["P1", "P3"]);
  });

  it("covers every hour of the battle, and says when it can't", () => {
    const plan = value(addGroup(NO_GROUPS, sized("Whale", 100000), "g1"));
    // The best player is only there for the first hour: someone has to cover the rest.
    const players = [player(1, T("t11", 8), T("t10", 5), [720]), player(2, T("t10", 5), T("t10", 5), [780, 840]), player(3, T("t10", 5), T("t10", 5), [720])];
    const made = placed(autoPlace(plan, players, options, ids()));
    expect(names(made.value, 0)).toEqual(["P1", "P2"]);
    expect(made.result.short).toBe(0);
    expect(hourCover(made.value.groups[0], new Map(players.map((entry) => [entry.id, entry.hours])), SLOTS)).toEqual([
      { start: 720, players: 1, reserves: 0 },
      { start: 780, players: 1, reserves: 0 },
      { start: 840, players: 1, reserves: 0 },
    ]);
    const thin = placed(autoPlace(plan, [players[0], players[2]], options, ids()));
    expect(thin.result).toMatchObject({ placed: 1, short: 1 });
  });

  it("lets a player be in several groups up to the limit, never twice in one, and adds reserves", () => {
    const plan = value(addGroup(value(addGroup(NO_GROUPS, sized("A", 100000), "g1")), sized("B", 100000), "g2"));
    const players = [player(1, T("t11", 8), T("t10", 5)), player(2, T("t10", 5), T("t10", 5))];
    const made = placed(autoPlace(plan, players, { ...options, perPlayer: 2, reservePlaces: 2, reserves: 3 }, ids()));
    // Whoever has no place yet comes before a second place for the best player; the reserves are picked after every group's regulars.
    expect(names(made.value, 0)).toEqual(["P1"]);
    expect(names(made.value, 0, true)).toEqual(["P2"]);
    expect(names(made.value, 1)).toEqual(["P2"]);
    expect(names(made.value, 1, true)).toEqual(["P1"]);
    expect(made.result).toMatchObject({ placed: 2, reserves: 2 });
    // With nobody else left, the same player is planned for both groups.
    const alone = placed(autoPlace(plan, players.slice(0, 1), { ...options, perPlayer: 2 }, ids()));
    expect([names(alone.value, 0), names(alone.value, 1)]).toEqual([["P1"], ["P1"]]);
    // Reserves come from the players the regular places left over, not from the next group's regulars.
    const three = [...players, player(3, T("t10", 5), T("t10", 5), SLOTS, 50000)];
    const spare = placed(autoPlace(plan, three, { ...options, reservePlaces: 2, reserves: 1 }, ids()));
    expect([names(spare.value, 0), names(spare.value, 1)]).toEqual([["P1"], ["P2"]]);
    expect(names(spare.value, 0, true)).toEqual(["P3"]);
  });

  it("gives a player one main group and lets them stand by in others", () => {
    // Three rallies of one march each, three players: everyone is a regular once and a reserve in the two others.
    let plan = NO_GROUPS;
    for (const id of ["g1", "g2", "g3"]) plan = value(addGroup(plan, sized(id, 100000), id));
    const players = [player(1, T("t11", 8), T("t10", 5)), player(2, T("t11", 7), T("t10", 5)), player(3, T("t10", 5), T("t10", 5))];
    const made = placed(autoPlace(plan, players, { ...options, ...AUTO_DEFAULTS, reserves: 2 }, ids()));
    expect([0, 1, 2].map((at) => names(made.value, at))).toEqual([["P1"], ["P2"], ["P3"]]);
    expect([0, 1, 2].map((at) => names(made.value, at, true).sort())).toEqual([["P2", "P3"], ["P1", "P3"], ["P1", "P2"]]);
    // With no reserve places a player is in their main group only.
    const plain = placed(autoPlace(plan, players, { ...options, reserves: 2 }, ids()));
    expect(plain.result).toMatchObject({ placed: 3, reserves: 0 });
    expect(AUTO_DEFAULTS).toEqual({ perPlayer: 1, reservePlaces: 2, perGroup: 12, reserves: 1 });
  });

  it("places the players once by itself when the survey's deadline has passed, as a draft", () => {
    const plan = value(addGroup(NO_GROUPS, sized("A", 200000), "g1"));
    const players = [player(1, T("t11", 8), T("t10", 5)), player(2, T("t10", 5), T("t10", 5)), player(3, T("t10", 5), T("t10", 5))];
    const deadline = "2026-12-10T12:00:00.000Z";
    const before = new Date("2026-12-10T11:59:59.000Z");
    const after = new Date("2026-12-10T12:00:00.000Z");
    expect(deadlineRun(plan, players, SLOTS, null, after, ids())).toBeNull();
    expect(deadlineRun(plan, players, SLOTS, "soon", after, ids())).toBeNull();
    expect(deadlineRun(plan, players, SLOTS, deadline, before, ids())).toBeNull();
    const run = deadlineRun(plan, players, SLOTS, deadline, after, ids())!;
    expect(run.result).toMatchObject({ placed: 2, reserves: 1 });
    expect(run.value).toMatchObject({ published: false, autoAt: after.toISOString() });
    // The numbers are worked out with it, and it never runs twice.
    expect(run.value.groups[0].members.filter((member) => !member.reserve).map((member) => member.troops?.infantry)).toEqual([100000, 100000]);
    expect(deadlineRun(run.value, players, SLOTS, deadline, after, ids())).toBeNull();
    // Published groups, no group that says what it holds, and no player: marked as done, nothing moved.
    for (const other of [{ ...plan, published: true }, value(addGroup(NO_GROUPS, sized("B", null), "g1"))]) {
      const idle = deadlineRun(other, players, SLOTS, deadline, after, ids())!;
      expect(idle.result).toBeNull();
      expect(idle.value).toEqual({ ...other, autoAt: after.toISOString() });
    }
    expect(deadlineRun(plan, [], SLOTS, deadline, after, ids())!.result).toBeNull();
    // The mark is read back, and anything that isn't a moment is none.
    expect(parseGroupsState({ plans: { p: JSON.parse(JSON.stringify(run.value)) } }).p.autoAt).toBe(after.toISOString());
    expect(parseGroupsState({ plans: { p: { groups: [], autoAt: "x", declined: "y" } } }).p).toEqual(NO_GROUPS);
  });

  it("ties a group the council made to its leader's survey answer", () => {
    const ratio = { infantry: 50, cavalry: 20, archers: 30 };
    const member = { name: "P1", tag: "NAM", responseId: "r1", send: null, troops: null, only: null, reserve: false };
    const plan = value(placeMembers(value(addGroup(value(addGroup(NO_GROUPS, sized("Mine", null, ratio), "g1")), sized("Typed", 900000, ratio), "g2")), "g1", [member, { ...member, name: "P2", responseId: "r2" }], ids()));
    // What was left empty comes from the answer, the leader's troops from their capacity with the buff, and the leader leaves the group.
    const tied = value(linkLeader(plan, "g1", { id: "r1", rally: 1400000, march: 250000, buff: true }));
    expect(tied.groups[0]).toMatchObject({ leaderId: "r1", capacity: 1400000, leaderMarch: 250000, leaderBuff: true, leader: { infantry: 150000, cavalry: 60000, archers: 90000 } });
    expect(tied.groups[0].members.map((entry) => entry.responseId)).toEqual(["r2"]);
    // What the council typed stays, and an answer without the leader question still ties the group.
    expect(value(linkLeader(plan, "g2", { id: "r1", rally: 1400000, march: null, buff: false })).groups[1]).toMatchObject({ leaderId: "r1", capacity: 900000, leaderMarch: null, leader: null });
    expect(value(linkLeader(plan, "g1", { id: "r1", rally: null, march: null, buff: false })).groups[0]).toMatchObject({ leaderId: "r1", capacity: null });
    expect(linkLeader(plan, "nope", { id: "r1", rally: null, march: null, buff: false })).toMatchObject({ ok: false });
    expect(placeMembers(tied, "g1", [member], ids())).toEqual({ ok: false, error: LEADS_IT });
  });

  it("lets the council say who of the survey's leaders leads", () => {
    const leaders = [
      { id: "r1", name: "P1", tag: "NAM", rally: 900000, march: 150000, buff: true },
      { id: "r2", name: "P2", tag: null, rally: 600000, march: null, buff: false },
      { id: "r3", name: "P3", tag: null, rally: 500000, march: null, buff: false },
    ];
    // Only the ticked ones get a rally; the others are remembered as joiners only.
    const first = value(confirmLeaders(NO_GROUPS, leaders, new Set(["r1"]), ids()));
    expect(first.groups.map((group) => group.leaderId)).toEqual(["r1"]);
    expect(first.declined).toEqual(["r2", "r3"]);
    expect(confirmLeaders(first, leaders, new Set(["r1"]), ids())).toMatchObject({ ok: false });
    // A later tick makes the rally and takes the player off that list; a rally that exists stays whatever is ticked.
    const second = value(confirmLeaders(first, leaders, new Set(["r2"]), ids()));
    expect(second.groups.map((group) => group.leaderId)).toEqual(["r1", "r2"]);
    expect(second.declined).toEqual(["r3"]);
    const third = value(confirmLeaders(second, leaders, new Set(["r1", "r2", "r3"]), ids()));
    expect(third.groups).toHaveLength(3);
    expect(third.declined).toBeUndefined();
    expect(parseGroupsState({ plans: { p: JSON.parse(JSON.stringify(first)) } }).p.declined).toEqual(["r2", "r3"]);
    // Players never get any of it.
    expect(JSON.stringify(publicGroups(first))).not.toMatch(/r[123]|declined|autoAt/u);
  });

  it("leaves out the players on the skip list, keeps who is placed already, and starts fresh when asked", () => {
    let plan = value(addGroup(value(addGroup(NO_GROUPS, sized("A", 200000), "g1")), sized("No size", null), "g2"));
    plan = value(placeMembers(plan, "g1", [fromSurvey("r3", "P3"), byHand("Greta")], ids("h")));
    const players = [player(1, T("t11", 8), T("t10", 5)), player(2, T("t11", 7), T("t10", 5)), player(3, T("t10", 5), T("t10", 5))];
    plan = value(setSkip(plan, ["r1", "r1", "gone"], new Set(players.map((entry) => entry.id))));
    expect(plan.skip).toEqual(["r1"]);
    // P3 (100,000) and Greta (taken as 100,000) fill the group already.
    const kept = placed(autoPlace(plan, players, options, ids()));
    expect(names(kept.value, 0)).toEqual(["P3", "Greta"]);
    expect(kept.result).toMatchObject({ placed: 0, unsized: 1 });
    const fresh = placed(autoPlace(plan, players, { ...options, fresh: true }, ids()));
    expect(names(fresh.value, 0)).toEqual(["Greta", "P2"]);
    expect(autoPlace(NO_GROUPS, players, options, ids())).toMatchObject({ ok: false });
    expect(autoPlace(plan, players, { ...options, slots: [] }, ids())).toMatchObject({ ok: false });
  });

  it("plans a rally or a garrison for the players the game lets in, with as few joiners as fill it", () => {
    const many = Array.from({ length: 30 }, (_, n) => player(n + 1, T("t10", 5), T("t10", 5), SLOTS, 10000));
    const plan = value(addGroup(value(addGroup(NO_GROUPS, sized("Rally", 1000000), "g1")), { ...sized("Castle", 150000), kind: "garrison" as const }, "g2"));
    const made = placed(autoPlace(plan, many, { ...options, reservePlaces: 1, perGroup: 12, reserves: 5 }, ids()));
    // 12 regular players and only 2 of the 5 reserves: 14 joiners and the leader are the game's 15, in a garrison too.
    expect(names(made.value, 0)).toHaveLength(12);
    expect(names(made.value, 0, true)).toHaveLength(GROUP_JOINERS - 12);
    expect(names(made.value, 1)).toHaveLength(12);
    expect(made.result.short).toBe(2);
    // The biggest marches first, so a group needs as few joiners as possible: two of 100,000 fill 200,000.
    const mixed = [player(1, T("t11", 8), T("t10", 5), SLOTS, 30000), player(2, T("t10", 5), T("t10", 5), SLOTS, 100000), player(3, T("t10", 5), T("t10", 5), SLOTS, 104000), player(4, T("t11", 7), T("t10", 5), SLOTS, 20000)];
    expect(names(placed(autoPlace(value(addGroup(NO_GROUPS, sized("Whale", 200000), "g1")), mixed, options, ids())).value, 0)).toEqual(["P2", "P3"]);
  });

  it("keeps a group with a minimum to the troops that meet it", () => {
    const top = { ...sized("Whale", 300000, { infantry: 50, cavalry: 0, archers: 50 }), minTier: "t11" as const, minTg: 8 as const };
    const plan = value(addGroup(value(addGroup(NO_GROUPS, top, "g1")), sized("Next", 300000), "g2"));
    const players = [
      player(1, T("t11", 8), T("t10", 5)), // infantry meets it
      player(2, T("t10", 8), T("t11", 7), SLOTS, 200000), // nothing does, however big the march
      player(3, T("t11", 7), T("t11", 8)), // archers meet it
      player(4, T("t11", 8), T("t11", 8)), // both do
    ];
    expect(meetingTypes(players[0].troops, top)).toEqual(["infantry"]);
    expect(meetingTypes(players[1].troops, top)).toEqual([]);
    expect(hasMinimum(top)).toBe(true);
    const made = placed(autoPlace(plan, players, options, ids())).value;
    expect(names(made, 0)).toEqual(["P1", "P3", "P4"]);
    expect(made.groups[0].members.map((member) => member.only)).toEqual([["infantry"], ["archers"], ["infantry", "archers"]]);
    expect(names(made, 1)).toEqual(["P2"]);
    // The numbers keep to it: nobody sends a troop type below the minimum.
    const numbered = value(shareTroops(made, "g1", new Map(players.map((entry) => [entry.id, entry])))).groups[0];
    expect(numbered.members.map((member) => member.troops)).toEqual([
      { infantry: 100000, cavalry: 0, archers: 0 },
      { infantry: 0, cavalry: 0, archers: 100000 },
      { infantry: 50000, cavalry: 0, archers: 50000 },
    ]);
    const fd = new FormData();
    for (const [name, text] of Object.entries({ kind: "rally", name: "A", minTier: "t11", minTg: "8" })) fd.set(name, text);
    expect(parseGroupForm(fd)).toMatchObject({ ok: true, value: { minTier: "t11", minTg: 8 } });
    fd.set("minTg", "9");
    expect(parseGroupForm(fd)).toMatchObject({ ok: true, value: { minTier: "t11", minTg: 0 } });
  });

  it("never places anyone twice in a group or beyond their limit, on random battles", () => {
    let seed = 11;
    const random = (below: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % below;
    };
    const tiers = ["below", "t10", "t11"] as const;
    const tgs = [0, 5, 6, 7, 8] as const;
    for (let run = 0; run < 100; run++) {
      let plan = NO_GROUPS;
      const groups = 1 + random(6);
      for (let n = 0; n < groups; n++) plan = value(addGroup(plan, { ...sized(`G${n}`, random(5) ? 100000 + random(900000) : null, { infantry: 50, cavalry: 20, archers: 30 }), maxEach: random(2) ? 50000 + random(100000) : null }, `g${n}`));
      const players = Array.from({ length: random(40) }, (_, n) => ({ ...player(n, T(tiers[random(3)], tgs[random(5)]), T(tiers[random(3)], tgs[random(5)]), SLOTS.filter(() => random(3) > 0), random(4) ? 20000 + random(200000) : null) })).filter((entry) => entry.hours.length > 0);
      plan = { ...plan, skip: players.filter(() => random(8) === 0).map((entry) => entry.id) };
      const perPlayer = 1 + random(3);
      const reservePlaces = random(4);
      const result = autoPlace(plan, players, { perPlayer, reservePlaces, perGroup: 8 + random(7), reserves: random(6), fresh: false, slots: SLOTS }, ids());
      if (!result.ok) continue;
      const seen = new Map<string, number>();
      const standby = new Map<string, number>();
      for (const made of result.value.groups) {
        const inside = made.members.map((member) => member.responseId);
        expect(new Set(inside).size).toBe(inside.length);
        expect(made.members.length).toBeLessThanOrEqual(GROUP_JOINERS);
        for (const member of made.members) (member.reserve ? standby : seen).set(member.responseId!, ((member.reserve ? standby : seen).get(member.responseId!) ?? 0) + 1);
      }
      for (const [id, count] of seen) {
        expect(count).toBeLessThanOrEqual(perPlayer);
        expect(plan.skip).not.toContain(id);
      }
      for (const [id, count] of standby) {
        expect(count).toBeLessThanOrEqual(reservePlaces);
        expect(plan.skip).not.toContain(id);
      }
    }
  });
});
