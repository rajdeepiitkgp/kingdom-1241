// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { deviceUses12Hours as deviceClockStyle, MINUTE } from "@/lib/time";
import { SLOT_MINUTES, slotRuns } from "./ministry";

/**
 * A half-hour of a buff day on the visitor's own clock, written the way their
 * device writes times: "5:00 – 5:30 PM" where clocks have twelve hours (most
 * of North America), "17:00–17:30" where they have twenty-four. A player who
 * never reads a 24-hour clock took "05:00–07:00" for the evening (Dec 2026),
 * signed up for five in the morning and would have slept through the
 * appointment. UTC stays 24-hour everywhere, like the game's own clock.
 *
 * Browser only (the visitor's zone), and every call is guarded: where a
 * browser can't format, the answer is null (or "") and the caller shows UTC
 * alone, never a UTC time under "my time".
 */

/** The device writes times with AM and PM. False where the browser can't say. */
export function deviceUses12Hours(): boolean {
  return deviceClockStyle() === true;
}

/**
 * `length` half-hours from slot `first` of the day that starts at `dayStart` (ms), in the visitor's zone and the
 * page's language; null where the browser can't say. `spelledOut` writes AM or PM on both ends
 * ("6:00 PM – 6:30 PM"): for a list with room, where the player checks their times.
 */
export function localSlotRange(dayStart: number, first: number, length: number, locale: string, hour12: boolean, timeZone?: string, spelledOut = false): string | null {
  try {
    const start = new Date(dayStart + first * SLOT_MINUTES * MINUTE);
    const end = new Date(dayStart + (first + length) * SLOT_MINUTES * MINUTE);
    if (hour12) {
      const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12: true, numberingSystem: "latn", timeZone });
      // formatRange writes the AM or PM once when both ends share it ("5:00 – 5:30 PM"). Over the visitor's midnight
      // it would add both dates, so that half-hour is written as two times.
      const sameDay = localDayKey(start.getTime(), timeZone) === localDayKey(end.getTime(), timeZone);
      return sameDay && !spelledOut && typeof time.formatRange === "function" ? time.formatRange(start, end) : `${time.format(start)} – ${time.format(end)}`;
    }
    const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn", timeZone });
    return `${time.format(start)}–${time.format(end)}`;
  } catch {
    return null;
  }
}

/** "Mon 30 Nov" on the visitor's calendar, or "" where the browser can't say. */
export function localDayLabel(ms: number, locale: string, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone }).format(new Date(ms));
  } catch {
    return "";
  }
}

/** The visitor's calendar day of a moment, to tell where a list of times passes their midnight. */
export function localDayKey(ms: number, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(new Date(ms));
  } catch {
    return "";
  }
}

/**
 * The picked half-hours of a buff day on the visitor's own clock, joined into runs like the UTC line next to it:
 * "Sun 7:00 – 8:00 PM, 9:30 – 10:00 PM, Mon 1:00 – 1:30 AM". The weekday is the visitor's own (an evening in North
 * America is the day before the UTC date on the tile) and is written where it changes. Null where the browser can't
 * say, so the caller shows UTC alone.
 */
export function localTimesLine(dayStart: number, slots: readonly number[], locale: string, hour12: boolean, timeZone?: string): string | null {
  try {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone });
    let last = "";
    const parts: string[] = [];
    for (const [first, length] of slotRuns(slots)) {
      const range = localSlotRange(dayStart, first, length, locale, hour12, timeZone);
      if (!range) return null;
      const start = dayStart + first * SLOT_MINUTES * MINUTE;
      const key = localDayKey(start, timeZone);
      // The range stays left to right and in one piece inside a line of any direction.
      const whole = `\u2066${range}\u2069`;
      parts.push(key === last ? whole : `${weekday.format(new Date(start))} ${whole}`);
      last = key;
    }
    // A plain comma, like the UTC line above it (a list formatter writes "und" or "و" before the last one).
    return parts.length > 0 ? parts.join(", ") : null;
  } catch {
    return null;
  }
}
