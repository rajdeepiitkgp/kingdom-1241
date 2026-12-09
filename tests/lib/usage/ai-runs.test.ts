// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { DAY, HOUR } from "@/lib/time";
import { addTokens, AI_JOBS, type AiRun, formatTokens, JOB_LABELS, jobLabel, KEEP_RUNS, LATEST_RUNS, newMeter, parseAiRun, summariseRuns, SUMMARY_WINDOW, totalTokens } from "@/lib/usage/ai-runs";

const NOW = Date.parse("2026-12-09T12:00:00.000Z");
const run = (ago: number, job: string, inputTokens: number, outputTokens: number, requests = 1): AiRun => ({
  at: new Date(NOW - ago).toISOString(),
  job,
  model: "anthropic / claude-haiku-5-5",
  target: job === "webhook" ? "announcements" : null,
  requests,
  inputTokens,
  outputTokens,
});

describe("the run's token meter", () => {
  it("counts every answered request, also one whose provider reported no usage", () => {
    const meter = newMeter();
    addTokens(meter, 1200, 300);
    addTokens(meter, undefined, undefined);
    addTokens(meter, "50", -4);
    expect(meter).toEqual({ requests: 3, inputTokens: 1250, outputTokens: 300 });
  });

  it("does nothing without a meter (a caller that doesn't count)", () => {
    expect(() => addTokens(undefined, 10, 10)).not.toThrow();
  });
});

describe("parseAiRun", () => {
  it("reads a stored row, bigint columns as strings included", () => {
    expect(parseAiRun({ id: 7, at: "2026-12-09T10:00:00+00:00", job: "webhook", model: "anthropic / claude-haiku-5-5", target: "guides", requests: 3, input_tokens: "41000", output_tokens: 9000 })).toEqual({
      at: "2026-12-09T10:00:00.000Z",
      job: "webhook",
      model: "anthropic / claude-haiku-5-5",
      target: "guides",
      requests: 3,
      inputTokens: 41000,
      outputTokens: 9000,
    });
  });

  it("drops what isn't a run and reads missing numbers as none", () => {
    expect(parseAiRun(null)).toBeNull();
    expect(parseAiRun({ at: "never", job: "cli" })).toBeNull();
    expect(parseAiRun({ at: "2026-12-09T10:00:00Z", job: "" })).toBeNull();
    expect(parseAiRun({ at: "2026-12-09T10:00:00Z", job: "cli", target: "" })).toMatchObject({ target: null, model: "", requests: 0, inputTokens: 0, outputTokens: 0 });
  });
});

describe("summariseRuns", () => {
  const runs = [
    run(2 * HOUR, "webhook", 1000, 200),
    run(3 * DAY, "cli", 50_000, 12_000, 40),
    run(3 * DAY + HOUR, "webhook", 3000, 700, 2),
    run(20 * DAY, "feedback_summary", 9000, 1500, 4),
    run(SUMMARY_WINDOW + HOUR, "cli", 999_999, 999_999, 99),
  ];
  const summary = summariseRuns(runs, NOW);

  it("adds up the last 24 hours, 7 days and 30 days, each holding the one before", () => {
    expect(summary.windows.map((w) => [w.key, w.runs, w.requests, w.inputTokens, w.outputTokens])).toEqual([
      ["day", 1, 1, 1000, 200],
      ["week", 3, 43, 54_000, 12_900],
      ["month", 4, 47, 63_000, 14_400],
    ]);
    expect(totalTokens(summary.windows[2])).toBe(77_400);
  });

  it("names each job of the last 30 days, the biggest first, and leaves older runs out", () => {
    expect(summary.jobs.map((job) => [job.job, job.label, job.runs, totalTokens(job)])).toEqual([
      ["cli", "Maintenance translate run", 1, 62_000],
      ["feedback_summary", "Feedback: translate and analyse", 1, 10_500],
      ["webhook", "Translation after an edit", 2, 4900],
    ]);
  });

  it("lists the latest runs newest first, ten at most", () => {
    expect(summary.latest.map((r) => r.job)).toEqual(["webhook", "cli", "webhook", "feedback_summary"]);
    const many = Array.from({ length: 25 }, (_, index) => run(index * HOUR, "webhook", 10, 10));
    const latest = summariseRuns(many, NOW).latest;
    expect(latest).toHaveLength(LATEST_RUNS);
    expect(latest[0].at).toBe(new Date(NOW).toISOString());
  });

  it("answers three empty windows when nothing ran, and counts a run dated a moment ahead as just now", () => {
    expect(summariseRuns([], NOW)).toEqual({ windows: [expect.objectContaining({ key: "day", runs: 0 }), expect.objectContaining({ key: "week", runs: 0 }), expect.objectContaining({ key: "month", runs: 0 })], jobs: [], latest: [] });
    expect(summariseRuns([run(-5000, "webhook", 10, 5)], NOW).windows[0]).toMatchObject({ runs: 1, inputTokens: 10 });
  });
});

describe("labels and numbers", () => {
  it("has a label for every job and shows an unknown one as stored", () => {
    for (const job of AI_JOBS) expect(JOB_LABELS[job]).toBeTruthy();
    expect(jobLabel("something_new")).toBe("something_new");
  });

  it("writes tokens the same on the server and in every browser", () => {
    expect(formatTokens(1234567)).toBe("1,234,567");
    expect(formatTokens(0)).toBe("0");
  });

  it("keeps the runs longer than the page adds them up", () => {
    expect(KEEP_RUNS).toBeGreaterThan(SUMMARY_WINDOW);
  });
});
