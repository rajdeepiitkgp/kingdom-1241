import { DAY, HOUR, MINUTE } from "@/lib/time";
import type { KvkArea } from "./access";

/**
 * Brute-force rules for the shared KvK password (pure, unit-tested; storage
 * in throttle-store.ts). The password is deliberately simple so players can
 * remember it, so guessing is handled in two ways that never hold up a real
 * player because of somebody else:
 *
 *   - one address: five wrong tries within 15 minutes lock that address for
 *     an hour, and every further lockout lasts twice as long (2 h, 4 h … up
 *     to a day). The form shows a countdown. These are the defaults; the owner
 *     can change them in Settings (password-rules.ts).
 *   - the plan as a whole: wrong tries from every address are counted per
 *     hour. Past a threshold the site records a "brute-force attempt" entry
 *     in the admin change log and alerts the council (Discord webhook), who
 *     can change the password. Nobody is locked out by this layer.
 *
 * Lockouts answer "try again in …" instead of sleeping, so an attack costs the
 * site no function time. Every try is counted before the password is checked,
 * in one compare-and-swap write (throttle-store.ts), so a burst of parallel
 * requests can't slip past the count.
 */

export interface ThrottleState {
  /** Wrong tries in the current window. */
  failures: number;
  /** When the current window started (ms since epoch). */
  windowStartedAt: number;
  /** Until when tries from this address are refused (ms since epoch), or null. */
  lockedUntil: number | null;
  /** How many lockouts the address has had; each one doubles the next duration. */
  lockouts: number;
  /** Plan scope: when the council was alerted in this window, or null. */
  alertedAt: number | null;
}

export interface LockoutPolicy {
  window: number;
  /** The try that reaches this count triggers a lockout. */
  maxFailures: number;
  /** First lockout; doubles with every further one, up to maxLock. */
  firstLock: number;
  maxLock: number;
}

export interface AlertPolicy {
  window: number;
  /** Wrong tries per window, from any address, that count as a brute-force attempt. */
  threshold: number;
}

export const ADDRESS_POLICY: LockoutPolicy = { window: 15 * MINUTE, maxFailures: 5, firstLock: HOUR, maxLock: 24 * HOUR };
export const PLAN_ALERT: AlertPolicy = { window: HOUR, threshold: 30 };
/**
 * New entries one address may store in a day on a form behind the battle plan's
 * password (ministry sign-ups, feedback, the joiner survey). Never cleared by a
 * success, unlike the forms' budgets for failed tries: a Governor ID that
 * MightPulse can't check is accepted, so without it one visitor with the
 * password could fill a list with invented players. Thirty leaves room for the
 * players who share a carrier's address; the thirty-first waits a day.
 */
export const NEW_ENTRY_POLICY: LockoutPolicy = { window: DAY, maxFailures: 30, firstLock: DAY, maxLock: DAY };

const EMPTY: ThrottleState = { failures: 0, windowStartedAt: 0, lockedUntil: null, lockouts: 0, alertedAt: null };

/** Milliseconds until the address accepts a try again; 0 when it is open. */
export function retryAfter(state: ThrottleState | null, now: number): number {
  if (!state?.lockedUntil) return 0;
  return Math.max(0, state.lockedUntil - now);
}

/** An address's state after one more wrong password. The lockout count survives new windows (that is the doubling). */
export function recordFailure(state: ThrottleState | null, now: number, policy: LockoutPolicy = ADDRESS_POLICY): ThrottleState {
  const base = state ?? EMPTY;
  const fresh = !state || now - base.windowStartedAt > policy.window;
  const failures = (fresh ? 0 : base.failures) + 1;
  let lockouts = base.lockouts;
  let lockedUntil = base.lockedUntil && base.lockedUntil > now ? base.lockedUntil : null;
  if (failures >= policy.maxFailures) {
    lockedUntil = now + Math.min(policy.maxLock, policy.firstLock * 2 ** lockouts);
    lockouts += 1;
  }
  return { ...base, failures, windowStartedAt: fresh ? now : base.windowStartedAt, lockedUntil, lockouts };
}

/**
 * One try, counted before the password is checked: refused while the address is
 * locked, else the state with this try already counted as wrong (a correct
 * password clears the scope afterwards). Counting first means that requests
 * sent all at once can never check more passwords than the policy allows.
 */
export function chargeTry(state: ThrottleState | null, now: number, policy: LockoutPolicy = ADDRESS_POLICY): { retryAt: number } | { next: ThrottleState } {
  const wait = retryAfter(state, now);
  return wait > 0 ? { retryAt: now + wait } : { next: recordFailure(state, now, policy) };
}

/**
 * The `updated_at` of a write that replaces a row last written at `previous`:
 * now, but always at least a millisecond later, so a compare-and-swap on the
 * column can never mistake a newer write for the one it read.
 */
export function laterStamp(previous: string | null | undefined, now: number): string {
  const last = previous ? Date.parse(previous) : Number.NaN;
  return new Date(Number.isNaN(last) ? now : Math.max(now, last + 1)).toISOString();
}

/** Tries left from this address before its next lockout (never below zero). */
export function triesLeft(state: ThrottleState | null, now: number, policy: LockoutPolicy = ADDRESS_POLICY): number {
  if (!state || now - state.windowStartedAt > policy.window) return policy.maxFailures;
  return Math.max(0, policy.maxFailures - state.failures);
}

/** The plan's state after one more wrong password from anywhere: counts only, a new window forgets the alert. */
export function countFailure(state: ThrottleState | null, now: number, policy: AlertPolicy = PLAN_ALERT): ThrottleState {
  const base = state ?? EMPTY;
  const fresh = !state || now - base.windowStartedAt > policy.window;
  return {
    ...base,
    failures: (fresh ? 0 : base.failures) + 1,
    windowStartedAt: fresh ? now : base.windowStartedAt,
    lockedUntil: null,
    alertedAt: fresh ? null : base.alertedAt,
  };
}

/** True exactly once per window: when the count reaches the threshold and nobody has been told yet. */
export function shouldAlert(state: ThrottleState, policy: AlertPolicy = PLAN_ALERT): boolean {
  return state.failures >= policy.threshold && state.alertedAt === null;
}

/**
 * The part of a client address that counts as one visitor. An IPv4 address
 * counts whole; an IPv6 address by its /64 network, because a provider hands
 * every home connection, phone and server at least a /64 and its owner can
 * use any of its 2^64 addresses: counted whole, a guesser would take a fresh
 * address for every five tries and the lockout would never start. An
 * IPv4-mapped IPv6 address counts as its IPv4 address. Anything unreadable
 * counts as it was written.
 */
export function addressKey(raw: string): string {
  const value = raw.trim().toLowerCase().replace(/^\[|\](?::\d+)?$/g, "").replace(/%.*$/, "");
  if (!value.includes(":")) return value;
  const mapped = /^(?:0{0,4}:){0,5}(?:0{0,4}:)?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value);
  if (mapped) return mapped[1];
  const groups = ipv6Groups(value);
  return groups ? `${groups.slice(0, 4).join(":")}::/64` : value;
}

/** The eight 16-bit groups of an IPv6 address, without leading zeros; null when it isn't one. */
function ipv6Groups(value: string): string[] | null {
  let text = value;
  // An embedded IPv4 tail (`64:ff9b::1.2.3.4`) is two groups.
  const v4 = /(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text);
  if (v4) {
    const bytes = v4.slice(1).map(Number);
    if (bytes.some((b) => b > 255)) return null;
    text = `${text.slice(0, v4.index)}${((bytes[0] << 8) | bytes[1]).toString(16)}:${((bytes[2] << 8) | bytes[3]).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  const groups = [...head, ...Array<string>(missing).fill("0"), ...tail];
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => g.replace(/^0+(?=.)/, ""));
}

/**
 * Throttle scopes: the plan as a whole, and one hashed address within it, per
 * locked page. The battle plan keeps its original names; other pages put their
 * name first, so the plan's `ip:<plan id>:` prefix never counts their guesses.
 */
export function planScope(planId: string, area: KvkArea = "plan"): string {
  return area === "plan" ? `plan:${planId}` : `plan:${area}:${planId}`;
}

export function addressScopePrefix(planId: string, area: KvkArea = "plan"): string {
  return area === "plan" ? `ip:${planId}:` : `ip:${area}:${planId}:`;
}

export function addressScope(planId: string, addressHash: string, area: KvkArea = "plan"): string {
  return `${addressScopePrefix(planId, area)}${addressHash}`;
}
