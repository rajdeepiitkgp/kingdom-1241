// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { type Dictionary, format } from "@/lib/i18n/dictionary";
import { formatCompact, shareOf } from "@/lib/kvk/record/figures";
import { DAY_NUMERALS, LIVE_REFRESH_MS, parseStoredScores, type PrepScores } from "@/lib/kvk/record/prep-scores";
import { pad2 } from "@/lib/time";

/**
 * The two kingdoms' shares as one bar, ours from the start. While the points
 * are still being fought over (`clashing`) a light runs along each side
 * towards the place where they meet, and that place glows, like the game's
 * own panel; with reduced motion, and once the phase is over, it is a plain bar.
 */
/** `className` places the bar and must position it (`relative` or `absolute`): the lights and the glow are laid over it. */
function ClashBar({ share, clashing, soft, className }: { share: number; clashing: boolean; soft?: boolean; className: string }) {
  const light = "absolute inset-y-0 left-0 w-1/4 bg-linear-to-r from-transparent via-white/70 to-transparent motion-reduce:hidden";
  // Each light runs towards the meeting point: on a left-to-right page ours to the right and theirs to the left, mirrored in Arabic.
  // An animation of its own per direction: the `animation` shorthand of a utility would reset a separate `animation-direction`.
  const towardsEnd = "motion-safe:ltr:animate-clash-beam motion-safe:rtl:animate-clash-beam-back";
  const towardsStart = "motion-safe:ltr:animate-clash-beam-back motion-safe:rtl:animate-clash-beam";
  return (
    <div className={className} aria-hidden>
      <div className={clsx("absolute inset-0 flex overflow-hidden rounded-full", soft ? "bg-danger/70" : "bg-danger")}>
        <span className="relative overflow-hidden rounded-s-full bg-primary" style={{ width: `${share}%` }}>
          {clashing && <span className={clsx(light, towardsEnd)} />}
        </span>
        <span className="relative min-w-0 flex-1 overflow-hidden">{clashing && <span className={clsx(light, towardsStart)} />}</span>
      </div>
      {clashing && (
        <span className="absolute top-1/2 -translate-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `${share}%` }}>
          <span className="block size-6 rounded-full bg-[radial-gradient(circle,#fff_0%,var(--gold)_35%,transparent_70%)] motion-safe:animate-clash-spark" />
        </span>
      )}
    </div>
  );
}

/**
 * A KvK's prep points: both kingdoms' totals with who leads, and the five
 * days. Drawn from the stored points; with `live` (the newest pairing while
 * its prep phase is undecided) the page asks the site's own route for fresh
 * ones every five minutes while it is on screen. A failed call, or points of
 * another pairing, change nothing: the block keeps what it shows.
 */
export function PrepPoints({ scores, live, kingdom, dict, locale }: { scores: PrepScores; live: boolean; kingdom: number; dict: Dictionary; locale: string }) {
  const [fresh, setFresh] = useState<PrepScores | null>(null);

  useEffect(() => {
    if (!live) return;
    let stopped = false;
    const refresh = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/kvk/scores");
        if (!response.ok) return;
        const parsed = parseStoredScores(((await response.json()) as { scores?: unknown }).scores);
        if (!stopped && parsed && parsed.opponent === scores.opponent) setFresh(parsed);
      } catch {
        // Offline, or the route is down: the stored points stay.
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), LIVE_REFRESH_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [live, scores.opponent]);

  const shown = fresh ?? scores;
  const gap = shown.ours - shown.theirs;
  const share = shareOf(shown.ours, shown.theirs);
  const number = (value: number) => (
    <bdi className="tabular" title={value.toLocaleString("en-US")}>
      {formatCompact(value, locale)}
    </bdi>
  );
  const percent = (value: number) => (
    <bdi dir="ltr" className="text-xs font-bold tabular opacity-80">
      {value}%
    </bdi>
  );
  /** A day still to come: when it begins, in UTC like the game writes it. */
  const startOf = (iso: string) => {
    const date = new Date(iso);
    return `${new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(date)}, ${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())} UTC`;
  };

  return (
    <section className="card overflow-hidden" data-tour="record-points" aria-labelledby="record-points">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 pt-5 md:px-6">
        <h2 id="record-points" className="flex items-center gap-2 text-lg font-black text-ink">
          {live && <span className="size-2.5 shrink-0 rounded-full bg-success" aria-hidden />}
          {dict["record.points.title"]}
        </h2>
        {gap !== 0 && (
          <span className={clsx("chip", gap > 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {format(dict[gap > 0 ? "record.points.lead" : "record.points.behind"], { points: formatCompact(Math.abs(gap), locale) })}
          </span>
        )}
      </div>

      {/* The two totals face each other, ours at the start; one bar under both shows the split. VS sits beside the kingdom numbers, so a long total ("4.62 مليار") never runs under it. */}
      <div className="relative mx-3 mt-4 overflow-hidden rounded-2xl md:mx-4">
        <div className="grid grid-cols-2">
          <p className="min-w-0 bg-primary-soft px-4 pt-3 pb-6 text-primary">
            <bdi dir="ltr" className="block text-sm font-black tabular">
              #{kingdom}
            </bdi>
            <span className="mt-1 block text-2xl font-black sm:text-3xl md:text-4xl">{number(shown.ours)}</span>
            {percent(share)}
          </p>
          <p className="min-w-0 bg-danger-soft px-4 pt-3 pb-6 text-end text-danger">
            <bdi dir="ltr" className="block text-sm font-black tabular">
              #{shown.opponent}
            </bdi>
            <span className="mt-1 block text-2xl font-black sm:text-3xl md:text-4xl">{number(shown.theirs)}</span>
            {percent(100 - share)}
          </p>
        </div>
        <span className="absolute top-2 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full bg-gold text-xs font-black text-on-gold shadow-[0_2px_0_0_var(--gold-strong)]" aria-hidden>
          VS
        </span>
        <ClashBar share={share} clashing={live} className="absolute inset-x-3 bottom-2 h-2" />
      </div>

      {shown.days.length > 0 && (
        <ul className="mt-2 divide-y divide-line px-5 md:px-6">
          {shown.days.map((day) => {
            const dayShare = shareOf(day.ours, day.theirs);
            const waiting = day.status === "soon" && day.ours === 0 && day.theirs === 0;
            return (
              <li key={day.day} className="flex items-center gap-3 py-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gold-soft text-sm font-black text-gold-ink" title={format(dict["record.points.day"], { day: day.day })} dir="ltr">
                  <span aria-hidden>{DAY_NUMERALS[day.day - 1]}</span>
                  <span className="sr-only">{format(dict["record.points.day"], { day: day.day })}</span>
                </span>
                <div className="min-w-0 flex-1">
                  {waiting ? (
                    <p className="text-center text-sm font-bold text-ink-muted">{day.startsAt ? <bdi>{startOf(day.startsAt)}</bdi> : "–"}</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-extrabold sm:text-base">
                        <span className="text-primary">
                          {number(day.ours)} <span className="hidden sm:inline">{percent(dayShare)}</span>
                        </span>
                        <span className="ms-auto text-danger">
                          <span className="hidden sm:inline">{percent(100 - dayShare)}</span> {number(day.theirs)}
                        </span>
                      </div>
                      <ClashBar share={dayShare} clashing={live && day.status === "live"} soft className="relative mt-1.5 h-2" />
                    </>
                  )}
                </div>
                <span className={clsx("chip shrink-0", day.status === "live" ? "bg-gold-soft text-gold-ink" : "bg-card-soft text-ink-muted")}>{dict[`record.points.${day.status}`]}</span>
              </li>
            );
          })}
        </ul>
      )}
      {live && <p className="px-5 pb-4 text-center text-xs font-semibold text-ink-faint">{dict["record.points.liveNote"]}</p>}
    </section>
  );
}
