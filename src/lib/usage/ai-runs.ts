// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { DAY } from "@/lib/time";

/**
 * The site's own count of AI tokens (pure, unit-tested; ai-store.ts writes
 * and reads the rows): every run that called the model notes how many
 * requests it made and the tokens they took, and the owner's Usage tab adds
 * them up. Tokens, never money: the bill is on the provider's own page, and
 * the site holds no key for it.
 */

/** What one run adds up while it works; handed down to the provider, which fills it. */
export interface TokenMeter {
  requests: number;
  inputTokens: number;
  outputTokens: number;
}

export function newMeter(): TokenMeter {
  return { requests: 0, inputTokens: 0, outputTokens: 0 };
}

const count = (value: unknown): number => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

/** One answered request. A provider that reports no usage still counts as a request. */
export function addTokens(meter: TokenMeter | undefined, inputTokens: unknown, outputTokens: unknown): void {
  if (!meter) return;
  meter.requests += 1;
  meter.inputTokens += count(inputTokens);
  meter.outputTokens += count(outputTokens);
}

/** Who started the run. A name the page doesn't know is shown as it is stored. */
export const AI_JOBS = ["webhook", "cli", "feedback_translate", "feedback_summary"] as const;
export type AiJob = (typeof AI_JOBS)[number];

export const JOB_LABELS: Record<AiJob, string> = {
  webhook: "Translation after an edit",
  cli: "Maintenance translate run",
  feedback_translate: "Feedback: translate answers",
  feedback_summary: "Feedback: translate and analyse",
};

export function jobLabel(job: string): string {
  return (JOB_LABELS as Record<string, string>)[job] ?? job;
}

export interface AiRun extends TokenMeter {
  /** When the run ended (ISO). */
  at: string;
  job: string;
  /** "anthropic / claude-haiku-5-5". */
  model: string;
  /** The table a translation run worked on; null for a run over every table and for the feedback jobs. */
  target: string | null;
}

/** Runs are kept this long (the daily prune), three times what the page adds up. */
export const KEEP_RUNS = 90 * DAY;
/** The longest window the page shows, and so how far back it reads. */
export const SUMMARY_WINDOW = 30 * DAY;
/** The runs listed one by one. */
export const LATEST_RUNS = 10;

/** A row of public.ai_runs, read tolerantly (bigint columns may come back as strings). */
export function parseAiRun(value: unknown): AiRun | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const time = typeof raw.at === "string" ? Date.parse(raw.at) : Number.NaN;
  if (Number.isNaN(time) || typeof raw.job !== "string" || !raw.job) return null;
  return {
    at: new Date(time).toISOString(),
    job: raw.job,
    model: typeof raw.model === "string" ? raw.model : "",
    target: typeof raw.target === "string" && raw.target ? raw.target : null,
    requests: count(raw.requests),
    inputTokens: count(raw.input_tokens),
    outputTokens: count(raw.output_tokens),
  };
}

export interface TokenSum extends TokenMeter {
  runs: number;
}

export interface AiWindow extends TokenSum {
  key: "day" | "week" | "month";
  label: string;
}

export interface AiJobSum extends TokenSum {
  job: string;
  label: string;
}

export interface AiUsageSummary {
  windows: AiWindow[];
  /** Per job over the longest window, most tokens first. */
  jobs: AiJobSum[];
  /** Newest first. */
  latest: AiRun[];
}

const WINDOWS: ReadonlyArray<Pick<AiWindow, "key" | "label"> & { ms: number }> = [
  { key: "day", label: "Last 24 hours", ms: DAY },
  { key: "week", label: "Last 7 days", ms: 7 * DAY },
  { key: "month", label: "Last 30 days", ms: SUMMARY_WINDOW },
];

const empty = (): TokenSum => ({ runs: 0, requests: 0, inputTokens: 0, outputTokens: 0 });

function add(sum: TokenSum, run: AiRun): void {
  sum.runs += 1;
  sum.requests += run.requests;
  sum.inputTokens += run.inputTokens;
  sum.outputTokens += run.outputTokens;
}

export const totalTokens = (sum: TokenMeter): number => sum.inputTokens + sum.outputTokens;

/** The three windows, the jobs of the last 30 days and the latest runs. A run dated after `now` (a clock apart) counts as just now. */
export function summariseRuns(runs: readonly AiRun[], now: number): AiUsageSummary {
  const windows = WINDOWS.map((window) => ({ key: window.key, label: window.label, ...empty() }));
  const jobs = new Map<string, AiJobSum>();
  const recent: AiRun[] = [];
  for (const run of runs) {
    const age = now - Date.parse(run.at);
    if (age > SUMMARY_WINDOW) continue;
    recent.push(run);
    WINDOWS.forEach((window, index) => {
      if (age <= window.ms) add(windows[index], run);
    });
    const job = jobs.get(run.job) ?? { job: run.job, label: jobLabel(run.job), ...empty() };
    add(job, run);
    jobs.set(run.job, job);
  }
  return {
    windows,
    jobs: [...jobs.values()].sort((a, b) => totalTokens(b) - totalTokens(a) || a.label.localeCompare(b.label, "en")),
    latest: recent.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, LATEST_RUNS),
  };
}

/** "1,234,567": the same digits on the server and in every browser. */
export function formatTokens(n: number): string {
  return Math.round(n).toLocaleString("en");
}
