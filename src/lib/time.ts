/** Small, dependency-free date helpers shared by server and client code. */

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Next moment the daily reset happens (defaults to 00:00 UTC). */
export function nextDailyReset(now: Date, resetHourUtc = 0): Date {
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), resetHourUtc, 0, 0, 0),
  );
  if (next.getTime() <= now.getTime()) next.setUTCDate(next.getUTCDate() + 1);
  return next;
}

export interface Duration {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export function splitDuration(ms: number): Duration {
  const totalMs = Math.max(0, ms);
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    totalMs,
  };
}

export function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

/** "13:05:09" in UTC. */
export function formatUtcClock(date: Date): string {
  return `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`;
}

/** "Fri, 23 Oct" style UTC date using the visitor's locale for names. */
export function formatUtcDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

/**
 * The device writes times with AM and PM (most of North America) or on the 24-hour clock; undefined where the
 * browser can't say, and on the server, which knows no visitor. A visitor's clock style is the device's, not the
 * page language's: an English page on a European phone says 14:00, a German page on an American one 2:00 PM.
 */
export function deviceUses12Hours(): boolean | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const options = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions();
    if (typeof options.hour12 === "boolean") return options.hour12;
    return options.hourCycle === "h12" || options.hourCycle === "h11";
  } catch {
    return undefined;
  }
}

/** The `Intl.DateTimeFormat` options that write a visitor-local time in the device's clock style; none where it isn't known (the language's own style then). */
export function deviceClock(): Pick<Intl.DateTimeFormatOptions, "hour12" | "hourCycle"> {
  const twelve = deviceUses12Hours();
  return twelve === undefined ? {} : twelve ? { hour12: true } : { hourCycle: "h23" };
}

/** Visitor-local date and time in the device's clock style, e.g. "Sat 25 Oct, 14:00" or "Sat, Oct 25, 2:00 PM". Shown only once the page runs in the browser. */
export function formatLocalDateTime(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    ...deviceClock(),
  }).format(date);
}

export function formatUtcTime(date: Date): string {
  return `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())} UTC`;
}

/** Visitor-local clock time only, e.g. "19:00" or "07:00 PM" (same hour format as formatLocalDateTime). */
export function formatLocalTime(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", ...deviceClock() }).format(date);
}

/** "12:00–17:00 UTC", or "22:00 UTC – 03:00 UTC" when the span crosses midnight UTC. */
export function formatUtcRange(start: Date, end: Date): string {
  if (start.toISOString().slice(0, 10) !== end.toISOString().slice(0, 10)) return `${formatUtcTime(start)} – ${formatUtcTime(end)}`;
  return `${pad2(start.getUTCHours())}:${pad2(start.getUTCMinutes())}–${formatUtcTime(end)}`;
}

/** The visitor's IANA time zone name, e.g. "Europe/Warsaw". */
export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
  } catch {
    return "UTC";
  }
}
