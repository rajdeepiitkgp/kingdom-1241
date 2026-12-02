import { describe, expect, it } from "vitest";
import { sectionName, wantsLine } from "@/lib/admin/ministry-labels";

describe("the admin ministry page's labels", () => {
  it("names a day both buffs share", () => {
    expect(sectionName({ day: 1, buffs: ["construction", "research"] })).toBe("Construction + Research");
  });

  it("says a player's order when it tells more than the clock", () => {
    expect(wantsLine([40, 44, 30])).toBe("Wants most: 20:00, then 22:00, 15:00 UTC");
    expect(wantsLine([41, 40])).toBe("Wants most: 20:30, then 20:00 UTC");
  });

  it("says nothing for one time, or for times in clock order (an entry from before the order was kept)", () => {
    expect(wantsLine([])).toBeNull();
    expect(wantsLine([12])).toBeNull();
    expect(wantsLine([10, 11, 30])).toBeNull();
  });

  it("names the first six and counts the rest", () => {
    expect(wantsLine([47, 0, 2, 4, 6, 8, 10, 12])).toBe("Wants most: 23:30, then 00:00, 01:00, 02:00, 03:00, 04:00 and 2 more UTC");
  });
});
