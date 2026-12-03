// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { assignDay } from "@/lib/ministry/assign";
import { NO_AMOUNTS, rankSection, type Section, type Signup, SLOTS_PER_DAY } from "@/lib/ministry/ministry";
import { SHOWN_STANDING, standingOn } from "@/lib/ministry/standing";
import { UI_STRINGS } from "@/content/seed/ui-strings";

const CONSTRUCTION: Section = { day: 1, buffs: ["construction"] };

function signup(id: string, truegold: number, slots: number[], extra: Partial<Signup> = {}): Signup {
  return {
    id,
    round: "2026-11-29",
    governorId: id,
    gameName: id,
    allianceTag: null,
    verified: false,
    power: null,
    amounts: { ...NO_AMOUNTS, truegold },
    slots: { 1: slots },
    disabled: false,
    locale: "en",
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-20T10:00:00.000Z",
    ...extra,
  };
}

const standing = (signups: Signup[], id: string) => standingOn(1, rankSection(signups, CONSTRUCTION), id);

describe("standingOn", () => {
  it("placed: one of the player's times would be theirs, also when a higher player has to move for it", () => {
    const signups = [signup("high", 500, [4, 5]), signup("low", 10, [4])];
    expect(standing(signups, "low")).toBe("placed");
    expect(standing(signups, "high")).toBe("placed");
  });

  it("moreTimes: every time picked would go to a higher score, but the day has room elsewhere", () => {
    const signups = [signup("high", 500, [4]), signup("low", 10, [4])];
    expect(standing(signups, "high")).toBe("placed");
    expect(standing(signups, "low")).toBe("moreTimes");
  });

  it("full: 48 higher scores fill the day, whatever times the player picks", () => {
    const day = Array.from({ length: SLOTS_PER_DAY }, (_, slot) => signup(`p${slot}`, 1000 + slot, [slot]));
    expect(standing([...day, signup("low", 10, [4, 5, 6])], "low")).toBe("full");
    // One of the 48 scores less than the player: that place would be theirs with more times.
    const weaker = day.map((entry, slot) => (slot === 30 ? signup("p30", 1, [30]) : entry));
    expect(standing([...weaker, signup("low", 10, [4, 5, 6])], "low")).toBe("moreTimes");
  });

  it("nothing: an entry without anything for the day's buff gets no appointment from the run", () => {
    expect(standing([signup("empty", 0, [4])], "empty")).toBe("nothing");
  });

  it("says nothing for an entry that is set aside, sits the day out or is unknown", () => {
    const signups = [signup("aside", 50, [4], { disabled: true }), signup("away", 50, []), signup("in", 50, [4])];
    expect(standing(signups, "aside")).toBeNull();
    expect(standing(signups, "away")).toBeNull();
    expect(standing(signups, "nobody")).toBeNull();
    expect(standing(signups, "in")).toBe("placed");
  });

  it("agrees with the assignment itself on many random days", () => {
    let seed = 11;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let round = 0; round < 200; round++) {
      const signups = Array.from({ length: 2 + Math.floor(random() * 8) }, (_, index) =>
        signup(`p${index}`, 1 + Math.floor(random() * 50), [0, 1, 2, 3].filter(() => random() < 0.5), { createdAt: new Date(Date.UTC(2026, 10, 20, 10, index)).toISOString() }),
      );
      const ranked = rankSection(signups, CONSTRUCTION);
      const plan = assignDay(1, ranked);
      for (const { signup: entry } of ranked) {
        const result = standingOn(1, ranked, entry.id);
        expect(result === "placed").toBe(!plan.unplaced.includes(entry.id));
        // Four half-hours taken at most: the other 44 are free, so more times always help.
        if (result !== "placed") expect(result).toBe("moreTimes");
      }
    }
  });

  it("the one standing players are told has its sentence, which never speaks of scores or amounts", () => {
    const sentence = UI_STRINGS[`ministry.standing.${SHOWN_STANDING}`];
    expect(sentence?.en).toContain("{button}");
    expect(sentence?.en).not.toMatch(/score|more resources|bring/i);
    expect(Object.keys(UI_STRINGS).filter((key) => key.startsWith("ministry.standing.")).sort()).toEqual(["ministry.standing.moreTimes", "ministry.standing.note", "ministry.standing.title"]);
  });
});
