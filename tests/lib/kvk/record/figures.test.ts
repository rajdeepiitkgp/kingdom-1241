// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { parseAllianceBoard, parseKingdom, parsePlayerBoard, parseStoredAlliances, parseStoredFigures, parseStoredPlayers, radarAxes, radarPoint, shareOf, TOP_ALLIANCES, TOP_PLAYERS } from "@/lib/kvk/record/figures";

const overview = { ok: true, kid: 1170, kingdom: { kid: 1170, power: 84_555_664_587, alliance_power: 71_774_204_069, active_players: 781, troop_power: 25_767_840_792, hero_total: 4_773_965_035, research_power: 2_216_845_956, kills: 3_612_995_508, governor_gear_power: 912_400_120, governor_charm_power: 1_044_310_500 } };

describe("parseKingdom", () => {
  it("reads the overview's numbers and stores them under our own names", () => {
    const figures = parseKingdom(overview);
    expect(figures).toEqual({ power: 84_555_664_587, alliancePower: 71_774_204_069, players: 781, troopPower: 25_767_840_792, heroPower: 4_773_965_035, researchPower: 2_216_845_956, kills: 3_612_995_508, gearPower: 912_400_120, charmPower: 1_044_310_500 });
    expect(parseStoredFigures(JSON.parse(JSON.stringify(figures)))).toEqual(figures);
  });

  it("leaves a number with an unexpected shape out, and answers null without a power", () => {
    expect(parseKingdom({ kingdom: { power: 5, kills: "many", active_players: -1 } })).toEqual({ power: 5, alliancePower: null, players: null, troopPower: null, heroPower: null, researchPower: null, kills: null, gearPower: null, charmPower: null });
    for (const value of [null, {}, { kingdom: null }, { kingdom: { power: 0 } }, { kingdom: [] }]) expect(parseKingdom(value)).toBeNull();
  });
});

describe("the boards", () => {
  const players = (count: number) => ({ board: { rows: Array.from({ length: count }, (_, index) => ({ rank: index + 1, nick_name: ` Player ${index} `, score: 900 - index, alliance_abbr: index % 2 ? "TTO" : null, governor_id: 123 })) } });

  it("keeps the strongest players by name, tag and power, never an id", () => {
    const list = parsePlayerBoard(players(TOP_PLAYERS + 5))!;
    expect(list).toHaveLength(TOP_PLAYERS);
    expect(list[0]).toEqual({ name: "Player 0", tag: null, power: 900 });
    expect(list[1]).toEqual({ name: "Player 1", tag: "TTO", power: 899 });
    expect(parseStoredPlayers(JSON.parse(JSON.stringify(list)))).toEqual(list);
  });

  it("reads `boards[0]` as well, skips rows that aren't a player, and answers null for no board", () => {
    expect(parsePlayerBoard({ boards: [{ rows: [{ nick_name: "A", score: 1 }, { nick_name: "", score: 2 }, { nick_name: "B" }, null] }] })).toEqual([{ name: "A", tag: null, power: 1 }]);
    expect(parsePlayerBoard({ board: { rows: "x" } })).toBeNull();
    expect(parsePlayerBoard(null)).toBeNull();
  });

  it("keeps the strongest alliances", () => {
    const list = parseAllianceBoard({ board: { rows: [{ abbr: "170", name: "1170Unity", score: 26 }, { abbr: "TTO", name: "ToTheOne", score: 24 }, { abbr: "VIP", name: "Weird", score: 9 }, { abbr: "X", name: "Fourth", score: 1 }, { name: "No tag", score: 1 }] } })!;
    expect(list).toHaveLength(TOP_ALLIANCES);
    expect(list[0]).toEqual({ tag: "170", name: "1170Unity", power: 26 });
    expect(parseStoredAlliances(JSON.parse(JSON.stringify(list)))).toEqual(list);
    expect(parseStoredAlliances("x")).toEqual([]);
  });
});

describe("shareOf", () => {
  it("is our part of both numbers, and the middle when there is nothing to compare", () => {
    expect(shareOf(75, 25)).toBe(75);
    expect(shareOf(1, 2)).toBe(33);
    expect(shareOf(0, 0)).toBe(50);
  });
});

describe("the strength radar", () => {
  const ours = parseKingdom(overview)!;
  const theirs = { ...ours, alliancePower: ours.alliancePower! / 2, players: 1562, charmPower: null };

  it("scales each axis so the stronger kingdom is 100, and leaves out an axis a kingdom has no number for", () => {
    const axes = radarAxes(ours, theirs);
    expect(axes.map((axis) => axis.key)).toEqual(["gearPower", "researchPower", "alliancePower", "players", "heroPower"]);
    expect(axes[2]).toEqual({ key: "alliancePower", ours: 100, theirs: 50 });
    expect(axes[3]).toEqual({ key: "players", ours: 50, theirs: 100 });
  });

  it("draws nothing with fewer than three axes", () => {
    const bare = { power: 1, alliancePower: 5, players: 3, troopPower: null, heroPower: null, researchPower: null, kills: null, gearPower: null, charmPower: null };
    // A snapshot stored before gear and charms were read has four lines left.
    const old = { ...ours, gearPower: null, charmPower: null };
    expect(radarAxes(old, old)).toHaveLength(4);
    expect(radarAxes(bare, bare)).toEqual([]);
  });

  it("puts the first axis at the top and goes round clockwise", () => {
    expect(radarPoint(0, 4, 100, 200)).toEqual({ x: 100, y: 0 });
    expect(radarPoint(1, 4, 100, 200)).toEqual({ x: 200, y: 100 });
    expect(radarPoint(2, 4, 50, 200)).toEqual({ x: 100, y: 150 });
    expect(radarPoint(0, 6, 0, 200)).toEqual({ x: 100, y: 100 });
  });
});
