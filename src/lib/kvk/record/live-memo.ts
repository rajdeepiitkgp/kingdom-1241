// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.

/**
 * One answer kept in the function instance for as long as the CDN keeps it
 * (`ttlSeconds` of the value), with one read in flight at a time. The live
 * prep points route uses it: the CDN keeps one copy per address, and an address
 * with any query string is another copy, so without this every made-up query
 * would reach MightPulse with the site's key, and a key over its budget turns
 * the forms' Governor checks off (they fail open).
 */
export function liveMemo<T>(ttlSeconds: (value: T) => number) {
  let held: { value: T; until: number } | null = null;
  let pending: Promise<T> | null = null;
  return (read: () => Promise<T>, now: number): Promise<T> => {
    if (held && now < held.until) return Promise.resolve(held.value);
    pending ??= read().then(
      (value) => {
        held = { value, until: now + ttlSeconds(value) * 1000 };
        pending = null;
        return value;
      },
      (error: unknown) => {
        pending = null;
        throw error;
      },
    );
    return pending;
  };
}
