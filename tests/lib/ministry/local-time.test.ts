// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { deviceUses12Hours, localDayKey, localDayLabel, localSlotRange, localTimesLine } from "@/lib/ministry/local-time";

const DAY = Date.UTC(2026, 11, 28); // Monday 28 Dec 2026, 00:00 UTC
const plain = (text: string) => text.replace(/[   ]/g, " ");

describe("a half-hour on the visitor's clock", () => {
  it("is written with AM and PM on a twelve-hour device, once when both ends share it", () => {
    expect(plain(localSlotRange(DAY, 34, 1, "en", true, "UTC") ?? "")).toBe("5:00 – 5:30 PM");
    expect(plain(localSlotRange(DAY, 10, 1, "en", true, "UTC") ?? "")).toBe("5:00 – 5:30 AM");
    expect(plain(localSlotRange(DAY, 23, 1, "en", true, "UTC") ?? "")).toBe("11:30 AM – 12:00 PM");
    expect(plain(localSlotRange(DAY, 34, 1, "en", true, "UTC", true) ?? "")).toBe("5:00 PM – 5:30 PM");
    // The last half-hour of the visitor's day ends on the next one: still two plain times, no dates.
    expect(plain(localSlotRange(DAY, 47, 1, "en", true, "UTC") ?? "")).toBe("11:30 PM – 12:00 AM");
    expect(plain(localSlotRange(DAY, 47, 1, "ar", true, "UTC") ?? "")).not.toMatch(/2026|\//);
  });

  it("is written on the 24-hour clock on a 24-hour device", () => {
    expect(localSlotRange(DAY, 34, 1, "en", false, "UTC")).toBe("17:00–17:30");
    expect(localSlotRange(DAY, 10, 4, "de", false, "UTC")).toBe("05:00–07:00");
  });

  it("is in the visitor's zone", () => {
    // 17:00 UTC is noon in New York (winter) and two at night in Seoul.
    expect(plain(localSlotRange(DAY, 34, 1, "en", true, "America/New_York") ?? "")).toBe("12:00 – 12:30 PM");
    expect(localSlotRange(DAY, 34, 1, "ko", false, "Asia/Seoul")).toBe("02:00–02:30");
  });

  it("keeps Latin digits in Arabic and answers null on a language tag the browser refuses", () => {
    expect(localSlotRange(DAY, 34, 1, "ar", false, "UTC")).toBe("17:00–17:30");
    expect(localSlotRange(DAY, 34, 1, "en_US", false, "UTC")).toBeNull();
    expect(localSlotRange(DAY, 34, 1, "en_US", true, "UTC")).toBeNull();
  });

  it("names the visitor's calendar day and tells where a list passes their midnight", () => {
    expect(localDayLabel(DAY, "en", "UTC")).toBe("Mon, Dec 28");
    expect(localDayKey(DAY, "America/New_York")).toBe("2026-12-27");
    expect(localDayKey(DAY + 5 * 3_600_000, "America/New_York")).toBe("2026-12-28");
    expect(localDayLabel(DAY, "en_US")).toBe("");
  });

  it("asks the device for its clock style without ever throwing", () => {
    expect(typeof deviceUses12Hours()).toBe("boolean");
  });
});

describe("the card's line of picked times on the visitor's clock", () => {
  const line = (slots: number[], locale: string, hour12: boolean, zone: string) => plain(localTimesLine(DAY, slots, locale, hour12, zone) ?? "").replace(/[\u2066\u2069]/g, "");

  it("joins neighbouring half-hours and names the visitor's weekday where it changes", () => {
    // 00:00–01:00, 03:00–03:30 and 17:00–17:30 UTC on Monday: Sunday evening and Monday noon in New York.
    expect(line([0, 1, 6, 34], "en", true, "America/New_York")).toBe("Sun 7:00 – 8:00 PM, 10:00 – 10:30 PM, Mon 12:00 – 12:30 PM");
    expect(line([0, 1, 6, 34], "de", false, "Europe/Berlin")).toBe("Mo 01:00–02:00, 04:00–04:30, 18:00–18:30");
  });

  it("answers null without times or on a language tag the browser refuses", () => {
    expect(localTimesLine(DAY, [], "en", true, "UTC")).toBeNull();
    expect(localTimesLine(DAY, [4], "not a tag", true, "UTC")).toBeNull();
  });
});
