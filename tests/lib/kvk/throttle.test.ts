import { describe, expect, it } from "vitest";
import { ADDRESS_POLICY, NEW_ENTRY_POLICY, addressKey, addressScope, addressScopePrefix, chargeTry, countFailure, laterStamp, PLAN_ALERT, planScope, recordFailure, retryAfter, shouldAlert, triesLeft, type ThrottleState } from "@/lib/kvk/throttle";
import { DAY, HOUR, MINUTE } from "@/lib/time";

function fail(times: number, start: number, gap = 1000): ThrottleState {
  let state: ThrottleState | null = null;
  for (let i = 0; i < times; i++) state = recordFailure(state, start + i * gap, ADDRESS_POLICY);
  return state as ThrottleState;
}

const t0 = Date.parse("2026-11-01T10:00:00Z");

describe("address lockout", () => {
  it("allows four wrong tries and locks on the fifth for an hour", () => {
    const four = fail(4, t0);
    expect(retryAfter(four, t0 + 5000)).toBe(0);
    expect(triesLeft(four, t0 + 5000)).toBe(1);
    const five = recordFailure(four, t0 + 5000);
    expect(retryAfter(five, t0 + 5000)).toBe(HOUR);
    expect(retryAfter(five, t0 + 5000 + HOUR)).toBe(0);
    expect(triesLeft(null, t0)).toBe(5);
  });

  it("doubles every further lockout up to a day, even when the window has long expired", () => {
    const once = { ...fail(4, t0), lockouts: 1 };
    expect(retryAfter(recordFailure(once, t0 + 4000), t0 + 4000)).toBe(2 * HOUR);
    const often = { ...fail(4, t0), lockouts: 10 };
    expect(retryAfter(recordFailure(often, t0 + 4000), t0 + 4000)).toBe(24 * HOUR);
  });

  it("starts a new window after 15 quiet minutes but keeps the lockout count", () => {
    const next = recordFailure({ ...fail(3, t0), lockouts: 2 }, t0 + 16 * MINUTE);
    expect(next).toMatchObject({ failures: 1, lockouts: 2, lockedUntil: null });
  });
});

describe("plan-wide detection", () => {
  it("never locks anyone out, and asks for one alert when the hourly threshold is reached", () => {
    let state: ThrottleState | null = null;
    for (let i = 0; i < PLAN_ALERT.threshold - 1; i++) {
      state = countFailure(state, t0 + i * 1000);
      expect(shouldAlert(state)).toBe(false);
    }
    const hit = countFailure(state, t0 + 60_000);
    expect(retryAfter(hit, t0 + 60_000)).toBe(0);
    expect(shouldAlert(hit)).toBe(true);
    const told = { ...hit, alertedAt: t0 + 60_000 };
    expect(shouldAlert(countFailure(told, t0 + 61_000))).toBe(false);
  });

  it("forgets the count and the alert after a quiet hour", () => {
    const hot: ThrottleState = { failures: 40, windowStartedAt: t0, lockedUntil: null, lockouts: 0, alertedAt: t0 + 1 };
    expect(countFailure(hot, t0 + 2 * HOUR)).toMatchObject({ failures: 1, alertedAt: null });
  });
});

describe("scopes", () => {
  it("name the plan and the hashed address", () => {
    expect(planScope("p1")).toBe("plan:p1");
    expect(addressScope("p1", "abcd")).toBe("ip:p1:abcd");
  });

  it("keep the leader page's guesses apart from the battle plan's", () => {
    expect(planScope("p1", "leaders")).toBe("plan:leaders:p1");
    expect(addressScope("p1", "abcd", "leaders")).toBe("ip:leaders:p1:abcd");
    // The plan's alert counts addresses by prefix; a leader-page scope must not match it.
    expect(addressScope("p1", "abcd", "leaders").startsWith(addressScopePrefix("p1"))).toBe(false);
    expect(addressScope("p1", "abcd", "leaders").startsWith(addressScopePrefix("p1", "leaders"))).toBe(true);
  });

  it("keep the checklist's guesses apart from the other pages'", () => {
    expect(planScope("p1", "checklist")).toBe("plan:checklist:p1");
    const scope = addressScope("p1", "abcd", "checklist");
    expect(scope.startsWith(addressScopePrefix("p1"))).toBe(false);
    expect(scope.startsWith(addressScopePrefix("p1", "leaders"))).toBe(false);
    expect(scope.startsWith(addressScopePrefix("p1", "checklist"))).toBe(true);
  });
});

describe("counting a try before the password is checked", () => {
  it("counts the try as wrong up front and refuses while locked", () => {
    const first = chargeTry(null, t0);
    expect(first).toEqual({ next: expect.objectContaining({ failures: 1, lockedUntil: null }) });

    // The fifth try is still checked, and is the one that locks the address.
    const fifth = chargeTry(fail(4, t0), t0 + 5000);
    expect("next" in fifth && retryAfter(fifth.next, t0 + 5000)).toBe(HOUR);
    if (!("next" in fifth)) throw new Error("the fifth try must be allowed");

    // Everything after it is refused without being checked.
    expect(chargeTry(fifth.next, t0 + 6000)).toEqual({ retryAt: t0 + 5000 + HOUR });
  });
});

describe("compare-and-swap stamps", () => {
  it("is now, unless the last write was at or after now: then a millisecond later", () => {
    expect(laterStamp(null, t0)).toBe(new Date(t0).toISOString());
    expect(laterStamp(new Date(t0 - 5000).toISOString(), t0)).toBe(new Date(t0).toISOString());
    expect(laterStamp(new Date(t0).toISOString(), t0)).toBe(new Date(t0 + 1).toISOString());
    // Postgres returns microseconds and an offset; the stamp still moves forward.
    expect(Date.parse(laterStamp("2026-11-01T10:00:00.123456+00:00", t0 + 123))).toBeGreaterThan(Date.parse("2026-11-01T10:00:00.123Z"));
    expect(laterStamp("not a date", t0)).toBe(new Date(t0).toISOString());
  });
});

describe("new entries from one address in a day", () => {
  const start = Date.UTC(2026, 11, 7, 9);
  const take = (count: number, gap = MINUTE) => {
    let state: ThrottleState | null = null;
    let allowed = 0;
    for (let i = 0; i < count; i++) {
      const charge = chargeTry(state, start + i * gap, NEW_ENTRY_POLICY);
      if ("retryAt" in charge) continue;
      state = charge.next;
      allowed += 1;
    }
    return { state, allowed };
  };

  it("stores thirty and refuses the thirty-first", () => {
    expect(take(30).allowed).toBe(30);
    expect(take(40).allowed).toBe(30);
  });

  it("opens again a day after the thirtieth, never longer", () => {
    const { state } = take(30);
    const thirtieth = start + 29 * MINUTE;
    expect(chargeTry(state, thirtieth + DAY - 1, NEW_ENTRY_POLICY)).toEqual({ retryAt: thirtieth + DAY });
    expect("next" in chargeTry(state, thirtieth + DAY + 1, NEW_ENTRY_POLICY)).toBe(true);
    // A second full day locks for a day again, not for two.
    expect(NEW_ENTRY_POLICY.maxLock).toBe(NEW_ENTRY_POLICY.firstLock);
  });

  it("counts a fresh day from nothing", () => {
    const { state } = take(10);
    const next = chargeTry(state, start + 2 * DAY, NEW_ENTRY_POLICY);
    expect("next" in next && next.next.failures).toBe(1);
  });
});

describe("which part of an address counts as one visitor", () => {
  it("counts an IPv4 address whole", () => {
    expect(addressKey(" 203.0.113.7 ")).toBe("203.0.113.7");
    expect(addressKey("203.0.113.7")).not.toBe(addressKey("203.0.113.8"));
  });

  it("counts an IPv6 address by its /64, however it is written", () => {
    const one = addressKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
    expect(one).toBe("2001:db8:1:2::/64");
    expect(addressKey("2001:0DB8:0001:0002:0:0:0:1")).toBe(one);
    expect(addressKey("2001:db8:1:2::ffff")).toBe(one);
    expect(addressKey("[2001:db8:1:2::1]:443")).toBe(one);
    expect(addressKey("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
    expect(addressKey("2001:db8:1:3::1")).not.toBe(one);
    expect(addressKey("::1")).toBe("0:0:0:0::/64");
  });

  it("gives a guesser no new visitor for each address of the same /64", () => {
    const keys = new Set(Array.from({ length: 50 }, (_, i) => addressKey(`2001:db8:abcd:12:${i.toString(16)}::${(i * 7).toString(16)}`)));
    expect(keys.size).toBe(1);
  });

  it("counts an IPv4-mapped or embedded address sensibly", () => {
    expect(addressKey("::ffff:198.51.100.4")).toBe("198.51.100.4");
    expect(addressKey("0:0:0:0:0:ffff:198.51.100.4")).toBe("198.51.100.4");
    expect(addressKey("64:ff9b::198.51.100.4")).toBe("64:ff9b:0:0::/64");
  });

  it("keeps anything it can't read as it was written", () => {
    expect(addressKey("unknown")).toBe("unknown");
    expect(addressKey("1:2:3")).toBe("1:2:3");
    expect(addressKey("1::2::3")).toBe("1::2::3");
    expect(addressKey("zz::1")).toBe("zz::1");
  });
});
