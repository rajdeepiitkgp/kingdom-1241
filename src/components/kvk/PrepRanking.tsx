// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { useState } from "react";
import { type Dictionary, format } from "@/lib/i18n/dictionary";
import { formatCompact } from "@/lib/kvk/record/figures";
import { type PrepRanking as Ranking, RANKING_FIRST } from "@/lib/kvk/record/prep-ranking";

interface Row {
  key: string;
  /** The place over both kingdoms, whatever the filter shows. */
  rank: number;
  tag: string | null;
  name: string;
  kingdom: number;
  score: number;
}

/** One list by prep points: the first rows, and the rest behind "Show all". */
function RankedList({ title, rows, kingdom, top, dict, locale }: { title: string; rows: Row[]; kingdom: number; top: number; dict: Dictionary; locale: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, RANKING_FIRST);
  return (
    <div className="card min-w-0 p-4 md:p-6">
      <h3 className="font-black text-ink">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-ink-muted">{dict["record.ranking.none"]}</p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {shown.map((row) => {
            const ours = row.kingdom === kingdom;
            return (
              <li key={row.key} className="relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-xl bg-card-soft px-2.5 py-2">
                {/* How this score compares with the highest of the list. */}
                <span aria-hidden className={clsx("absolute inset-y-0 inset-s-0 opacity-15", ours ? "bg-primary" : "bg-danger")} style={{ inlineSize: `${top > 0 ? Math.max(2, Math.round((row.score / top) * 100)) : 0}%` }} />
                <span className={clsx("relative grid h-6 min-w-6 shrink-0 place-items-center rounded-full px-1 text-[0.6875rem] font-black tabular", ours ? "bg-primary-soft text-primary" : "bg-danger-soft text-danger")} dir="ltr">
                  {row.rank}
                </span>
                <span className="relative min-w-0 flex-1 text-sm font-bold wrap-break-word text-ink" dir="auto">
                  {row.tag && <bdi className="me-1 text-ink-muted">[{row.tag}]</bdi>}
                  <bdi>{row.name}</bdi>
                </span>
                <bdi dir="ltr" className={clsx("relative shrink-0 text-xs font-black tabular", ours ? "text-primary" : "text-danger")}>
                  #{row.kingdom}
                </bdi>
                <bdi className="relative shrink-0 text-sm font-extrabold text-ink tabular" title={row.score.toLocaleString("en-US")}>
                  {formatCompact(row.score, locale)}
                </bdi>
              </li>
            );
          })}
        </ol>
      )}
      {rows.length > RANKING_FIRST && (
        <button type="button" className="btn-ghost btn-sm mt-4" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? dict["record.ranking.showFewer"] : format(dict["record.ranking.showAll"], { count: rows.length })}
        </button>
      )}
    </div>
  );
}

/**
 * Who scored what in a prep phase: the players and the alliances of both
 * kingdoms in one order, with a filter for one kingdom. Only for a KvK the
 * site has the ranking of (MightPulse's paid key); the page doesn't draw it
 * otherwise. Names and points only. `note` (how many, read when) is written
 * by the server: a date written here would differ between the server's and
 * Safari's Arabic, and the page would fail to hydrate.
 */
export function PrepRanking({ ranking, kingdom, opponent, note, dict, locale }: { ranking: Ranking; kingdom: number; opponent: number; note: string; dict: Dictionary; locale: string }) {
  const [only, setOnly] = useState<number | null>(null);
  const players: Row[] = ranking.players.map((player, index) => ({ key: `${index}-${player.name}`, rank: index + 1, tag: player.tag, name: player.name, kingdom: player.kingdom, score: player.score }));
  const alliances: Row[] = ranking.alliances.map((alliance, index) => ({ key: `${alliance.kingdom}-${alliance.tag}`, rank: index + 1, tag: alliance.tag, name: alliance.name, kingdom: alliance.kingdom, score: alliance.score }));
  const pick = (rows: Row[]) => (only === null ? rows : rows.filter((row) => row.kingdom === only));
  const filters = [
    { value: null, label: dict["record.ranking.both"] },
    { value: kingdom, label: `#${kingdom}` },
    { value: opponent, label: `#${opponent}` },
  ];

  return (
    <section className="space-y-5" data-tour="record-ranking">
      <div className="flex flex-wrap gap-x-2 gap-y-3" role="group" aria-label={dict["record.tab.ranking"]}>
        {filters.map((filter) => (
          <button key={filter.label} type="button" aria-pressed={only === filter.value} onClick={() => setOnly(filter.value)} className={clsx("btn-sm", only === filter.value ? "btn-primary" : "btn-ghost")}>
            <bdi dir={filter.value === null ? undefined : "ltr"}>{filter.label}</bdi>
          </button>
        ))}
      </div>
      <RankedList key={`players-${only}`} title={dict["record.ranking.players"]} rows={pick(players)} kingdom={kingdom} top={players[0]?.score ?? 0} dict={dict} locale={locale} />
      {alliances.length > 0 && <RankedList key={`alliances-${only}`} title={dict["record.ranking.alliances"]} rows={pick(alliances)} kingdom={kingdom} top={alliances[0]?.score ?? 0} dict={dict} locale={locale} />}
      <p className="text-center text-sm font-semibold text-ink-muted">{note}</p>
    </section>
  );
}
