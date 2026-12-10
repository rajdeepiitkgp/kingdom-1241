// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { beforeEach, describe, expect, it, vi } from "vitest";

const readPrepScores = vi.fn();

vi.mock("@/lib/data", () => ({ getSettings: async () => ({ kingdomNumber: 1241 }) }));
vi.mock("@/lib/kvk/record/sync", () => ({ readPrepScores: (kingdom: number) => readPrepScores(kingdom) }));

describe("GET /api/kvk/scores", () => {
  beforeEach(() => {
    vi.resetModules();
    readPrepScores.mockReset();
  });

  it("refuses an address with a query string without asking MightPulse", async () => {
    const { GET } = await import("@/app/api/kvk/scores/route");
    const response = await GET(new Request("https://site.test/api/kvk/scores?bust=1"));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ scores: null });
    expect(readPrepScores).not.toHaveBeenCalled();
  });

  it("asks once for many requests and lets the CDN keep the answer", async () => {
    readPrepScores.mockResolvedValue(null);
    const { GET } = await import("@/app/api/kvk/scores/route");
    const answers = await Promise.all(Array.from({ length: 20 }, () => GET(new Request("https://site.test/api/kvk/scores"))));
    expect(answers.every((response) => response.status === 200)).toBe(true);
    expect(readPrepScores).toHaveBeenCalledTimes(1);
    expect(readPrepScores).toHaveBeenCalledWith(1241);
    expect(answers[0].headers.get("cache-control")).toContain("s-maxage=3600");
  });

  it("answers no points, never an error, when the read fails", async () => {
    readPrepScores.mockRejectedValue(new Error("down"));
    const { GET } = await import("@/app/api/kvk/scores/route");
    const response = await GET(new Request("https://site.test/api/kvk/scores"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ scores: null });
  });
});
