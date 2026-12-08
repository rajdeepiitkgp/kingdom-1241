// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { parsePrepRanking, parseStoredRanking, RANKING_ROWS, rankingPath } from "@/lib/kvk/record/prep-ranking";

const at = "2026-12-05T10:00:00.000Z";
// The shape MightPulse answers with (Dec 2026), with fields the site never keeps.
const player = (over: Record<string, unknown> = {}) => ({ rank: 1, pair_rank: 1, governor_id: 111, uid: 222, nick_name: "Falcon", kid: 1241, aid: 9, alliance_abbr: "HOM", score: 500, power: 900, avatar_url: "https://example.test/a.png", ...over });
const players = (rows: unknown[]) => ({ ok: true, season: 24, kingdom: 1241, opponent: 1170, type: "players", scope: "pair", rows });
const alliances = (rows: unknown[], opponent = 1170) => ({ ok: true, kingdom: 1241, opponent, type: "alliances", scope: "pair", rows });

describe("parsePrepRanking", () => {
  it("keeps a player by name, tag, kingdom and points, and nothing else", () => {
    const ranking = parsePrepRanking(players([player()]), alliances([{ rank: 1, aid: 9, abbr: "HOM", name: "Homeguard", kid: 1241, score: 900 }]), at);
    expect(ranking).toEqual({ opponent: 1170, at, players: [{ name: "Falcon", tag: "HOM", kingdom: 1241, score: 500 }], alliances: [{ tag: "HOM", name: "Homeguard", kingdom: 1241, score: 900 }] });
    expect(JSON.stringify(ranking)).not.toMatch(/111|222|avatar|example/u);
  });

  it("orders both kingdoms by points and skips rows it can't read", () => {
    const ranking = parsePrepRanking(players([player({ nick_name: "Low", score: 10 }), player({ nick_name: "Other", kid: 1170, alliance_abbr: null, score: 700 }), { nick_name: "No score", kid: 1241 }, "junk"]), null, at);
    expect(ranking?.players.map((row) => [row.name, row.kingdom, row.tag])).toEqual([
      ["Other", 1170, null],
      ["Low", 1241, "HOM"],
    ]);
    expect(ranking?.alliances).toEqual([]);
  });

  it("answers null for a refusal, another shape or an empty list", () => {
    for (const answer of [null, [], { ok: false, error: "mighty_required" }, { ok: true, rows: [player()] }, players([])]) expect(parsePrepRanking(answer, null, at)).toBeNull();
  });

  it("leaves out an alliance list of another pairing", () => {
    expect(parsePrepRanking(players([player()]), alliances([{ abbr: "X", name: "X", kid: 1, score: 1 }], 1305), at)?.alliances).toEqual([]);
  });

  it("asks for both kingdoms in one list, as many rows as MightPulse gives", () => {
    expect(rankingPath(1241, "players")).toBe(`/kingdoms/1241/kvk/ranks?scope=pair&type=players&limit=${RANKING_ROWS}`);
    expect(rankingPath(1241, "alliances")).toContain("type=alliances");
  });
});

describe("parseStoredRanking", () => {
  it("reads back what the site stores, and nothing for a value without players", () => {
    const ranking = parsePrepRanking(players([player(), player({ nick_name: "Other", kid: 1170, score: 700 })]), alliances([{ abbr: "HOM", name: "Homeguard", kid: 1241, score: 900 }]), at);
    expect(parseStoredRanking(JSON.parse(JSON.stringify(ranking)))).toEqual(ranking);
    expect(parseStoredRanking({ opponent: 1170, at, players: [] })).toBeNull();
    expect(parseStoredRanking("junk")).toBeNull();
  });
});
