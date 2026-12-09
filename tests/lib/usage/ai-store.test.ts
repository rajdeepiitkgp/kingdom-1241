// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { describe, expect, it } from "vitest";
import { DAY } from "@/lib/time";
import { KEEP_RUNS, SUMMARY_WINDOW } from "@/lib/usage/ai-runs";
import { pruneAiRuns, readAiRuns, recordAiRun } from "@/lib/usage/ai-store";

type Row = Record<string, unknown>;
interface Problem {
  code?: string;
  message: string;
}

/** A stand-in for the service client over one table; `problem` makes every call fail with it. */
function fakeAdmin(rows: Row[], problem?: Problem) {
  const calls: string[] = [];
  const client = {
    from: (table: string) => ({
      insert: async (row: Row) => {
        calls.push(`insert ${table}`);
        if (problem) return { error: problem };
        rows.push({ id: rows.length + 1, at: new Date().toISOString(), ...row });
        return { error: null };
      },
      select: (_columns: string, options?: { head?: boolean }) => ({
        gte: (_column: string, since: string) => ({
          order: () => ({
            range: async (from: number, to: number) => {
              calls.push(`read ${from}-${to}`);
              if (problem) return { data: null, error: problem };
              return { data: rows.filter((row) => String(row.at) >= since).slice(from, to + 1), error: null };
            },
          }),
        }),
        lt: async (_column: string, before: string) => (problem ? { count: null, error: problem } : { count: options?.head ? rows.filter((row) => String(row.at) < before).length : null, error: null }),
      }),
      delete: () => ({
        lt: (_column: string, before: string) => ({
          select: async () => {
            if (problem) return { data: null, error: problem };
            const gone = rows.filter((row) => String(row.at) < before);
            for (const row of gone) rows.splice(rows.indexOf(row), 1);
            return { data: gone.map((row) => ({ id: row.id })), error: null };
          },
        }),
      }),
    }),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { client: client as any, calls };
}

const NOW = Date.parse("2026-12-09T12:00:00.000Z");
const stored = (ago: number, id: number): Row => ({ id, at: new Date(NOW - ago).toISOString(), job: "webhook", model: "m", target: "guides", requests: 1, input_tokens: 100, output_tokens: 20 });

describe("recordAiRun", () => {
  it("notes a run with its job, model, table and tokens, and nothing else", async () => {
    const rows: Row[] = [];
    const { client } = fakeAdmin(rows);
    await recordAiRun(client, { job: "webhook", model: "anthropic / claude-haiku-5-5", target: "announcements", requests: 2, inputTokens: 4100, outputTokens: 900 });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 1 });
    expect(Object.keys(rows[0]).sort()).toEqual(["at", "id", "input_tokens", "job", "model", "output_tokens", "requests", "target"]);
    expect(rows[0]).toMatchObject({ job: "webhook", model: "anthropic / claude-haiku-5-5", target: "announcements", requests: 2, input_tokens: 4100, output_tokens: 900 });
  });

  it("leaves no row for a run that never called the model", async () => {
    const { client, calls } = fakeAdmin([]);
    await recordAiRun(client, { job: "cli", model: "m", requests: 0, inputTokens: 0, outputTokens: 0 });
    expect(calls).toEqual([]);
  });

  it("never fails the run it notes: not on a missing table, an error or a client that throws", async () => {
    const run = { job: "cli", model: "m", requests: 1, inputTokens: 1, outputTokens: 1 };
    await expect(recordAiRun(fakeAdmin([], { code: "PGRST205", message: "no table" }).client, run)).resolves.toBeUndefined();
    await expect(recordAiRun(fakeAdmin([], { code: "57014", message: "timeout" }).client, run)).resolves.toBeUndefined();
    const broken = { from: () => { throw new Error("offline"); } };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect(recordAiRun(broken as any, run)).resolves.toBeUndefined();
  });
});

describe("readAiRuns", () => {
  it("reads the last 30 days only", async () => {
    const { client } = fakeAdmin([stored(SUMMARY_WINDOW + DAY, 1), stored(2 * DAY, 2), stored(0, 3)]);
    const runs = await readAiRuns(client, NOW);
    expect(runs?.map((run) => run.inputTokens)).toEqual([100, 100]);
  });

  it("reads past a thousand rows, page by page", async () => {
    const { client, calls } = fakeAdmin(Array.from({ length: 1500 }, (_, index) => stored(index * 1000, index + 1)));
    expect(await readAiRuns(client, NOW)).toHaveLength(1500);
    expect(calls).toEqual(["read 0-999", "read 1000-1999"]);
  });

  it("answers null, never an empty count, when the table can't be read", async () => {
    expect(await readAiRuns(fakeAdmin([], { code: "PGRST205", message: "no table" }).client, NOW)).toBeNull();
  });
});

describe("pruneAiRuns", () => {
  it("deletes the runs older than 90 days and keeps the rest; a dry run only counts", async () => {
    const rows = [stored(KEEP_RUNS + DAY, 1), stored(KEEP_RUNS + 2 * DAY, 2), stored(KEEP_RUNS - DAY, 3)];
    const { client } = fakeAdmin(rows);
    expect(await pruneAiRuns(client, new Date(NOW), { dryRun: true })).toBe(2);
    expect(rows).toHaveLength(3);
    expect(await pruneAiRuns(client, new Date(NOW))).toBe(2);
    expect(rows.map((row) => row.id)).toEqual([3]);
  });

  it("counts a missing table as nothing to delete and reports any other problem", async () => {
    expect(await pruneAiRuns(fakeAdmin([], { code: "42P01", message: "no table" }).client, new Date(NOW))).toBe(0);
    await expect(pruneAiRuns(fakeAdmin([], { code: "57014", message: "timeout" }).client, new Date(NOW))).rejects.toThrow(/ai_runs: timeout/);
  });
});
