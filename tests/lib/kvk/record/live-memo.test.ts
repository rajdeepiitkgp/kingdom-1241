// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it, vi } from "vitest";
import { liveMemo } from "@/lib/kvk/record/live-memo";

describe("liveMemo", () => {
  it("reads once for as long as the value is kept, then again", async () => {
    const memo = liveMemo<number | null>((value) => (value ? 300 : 3600));
    const read = vi.fn(async () => 7);
    expect(await memo(read, 0)).toBe(7);
    expect(await memo(read, 299_000)).toBe(7);
    expect(read).toHaveBeenCalledTimes(1);
    expect(await memo(read, 300_000)).toBe(7);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("keeps nothing for the time a nothing deserves", async () => {
    const memo = liveMemo<number | null>((value) => (value ? 300 : 3600));
    const read = vi.fn(async () => null);
    await memo(read, 0);
    await memo(read, 3_599_000);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("lets a burst of requests share one read", async () => {
    const memo = liveMemo<number>(() => 300);
    let finish: (value: number) => void = () => undefined;
    const read = vi.fn(() => new Promise<number>((resolve) => (finish = resolve)));
    const answers = Promise.all(Array.from({ length: 50 }, () => memo(read, 0)));
    finish(3);
    expect(await answers).toEqual(Array(50).fill(3));
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("keeps no failure, so the next request reads again", async () => {
    const memo = liveMemo<number>(() => 300);
    await expect(memo(() => Promise.reject(new Error("down")), 0)).rejects.toThrow("down");
    expect(await memo(async () => 5, 1)).toBe(5);
  });
});
