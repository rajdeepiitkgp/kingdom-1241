// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import clsx from "clsx";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { formatPower } from "@/components/home/AllianceGrid";
import { SectionTitle } from "@/components/ui/SectionTitle";
import type { UiKey } from "@/content/seed/ui-strings";
import { type Dictionary, format } from "@/lib/i18n/dictionary";
import { localePath } from "@/lib/i18n/paths";
import { FIGURE_KEYS, type FigureKey, shareOf } from "@/lib/kvk/record/figures";
import { castleStory, KINGSHOT_KVK_SITE, type KvkMatch, type KvkTally, type Outcome, tally } from "@/lib/kvk/record/matches";
import { type MatchDetails, matchStage, type Side } from "@/lib/kvk/record/state";
import { pad2 } from "@/lib/time";

/**
 * The parts of the KvK status pages (Server Components, no script): a pairing
 * with what is decided, both kingdoms' numbers side by side, their strongest
 * players and alliances, and the list of every KvK. All of it is public game
 * data from kingshot.net and MightPulse, stored by the hourly run; dates are
 * written in UTC like the game.
 */

const FIGURE_LABELS: Record<FigureKey, UiKey> = {
  power: "record.figure.power",
  alliancePower: "record.figure.alliancePower",
  players: "record.figure.players",
  troopPower: "record.figure.troopPower",
  heroPower: "record.figure.heroPower",
  researchPower: "record.figure.researchPower",
  kills: "record.figure.kills",
};

/** "5 Dec 2026" in UTC: the server and every browser write the same day. */
const utcDay = (date: Date, locale: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
const battleDay = (match: KvkMatch, locale: string) => utcDay(new Date(`${match.date}T00:00:00Z`), locale);

/** The address of one KvK's page. */
export const kvkMatchPath = (number: number) => `/kvk/status/${number}`;

/** A kingdom by its number, read left to right in every language. */
function Kingdom({ number, ours, className }: { number: number; ours: boolean; className?: string }) {
  return (
    <bdi dir="ltr" className={clsx("font-black tabular", ours ? "text-primary" : "text-danger", className)}>
      #{number}
    </bdi>
  );
}

function OutcomeChip({ outcome, dict }: { outcome: Outcome | null; dict: Dictionary }) {
  if (!outcome) return <span className="chip bg-card-soft text-ink-muted">{dict["record.open"]}</span>;
  return <span className={clsx("chip", outcome === "won" ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{outcome === "won" ? dict["record.won"] : dict["record.lost"]}</span>;
}

function story(match: KvkMatch, dict: Dictionary): string | null {
  const told = castleStory(match);
  if (told) return dict[`record.story.${told}`];
  if (match.attacked === null) return null;
  return match.attacked ? dict["record.story.attack"] : dict["record.story.defend"];
}

/** One pairing: who against whom, the battle day, and what is decided. `as` is the heading's level on its page. */
export function KvkMatchup({ kingdom, match, dict, locale, as: Heading = "h2" }: { kingdom: number; match: KvkMatch; dict: Dictionary; locale: string; as?: "h1" | "h2" }) {
  const stage = matchStage(match);
  const told = story(match, dict);
  return (
    <section className="card p-5 md:p-8" data-tour="record-match" aria-labelledby="record-match">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <Heading id="record-match" className="text-lg font-black text-ink">
          {format(dict["record.match"], { number: match.number })}
        </Heading>
        <span className={clsx("chip", stage === "over" ? "bg-card-soft text-ink-muted" : "bg-gold-soft text-gold-ink")}>{dict[`record.stage.${stage}`]}</span>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 text-center text-4xl md:text-5xl" dir="ltr">
        <Kingdom number={kingdom} ours />
        <span className="text-xl font-extrabold text-ink-faint md:text-2xl">vs</span>
        <Kingdom number={match.opponent} ours={false} />
      </p>
      <p className="mt-2 text-center text-sm font-bold text-ink-muted">
        {dict["record.battleDay"]}: <bdi>{battleDay(match, locale)}</bdi>
      </p>
      <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(["prep", "castle"] as const).map((phase) => (
          <div key={phase} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-card-soft px-4 py-3">
            <dt className="font-extrabold text-ink">{dict[`record.${phase}`]}</dt>
            <dd>
              <OutcomeChip outcome={match[phase]} dict={dict} />
            </dd>
          </div>
        ))}
      </dl>
      {told && <p className="mt-4 text-center font-semibold text-ink-muted">{told}</p>}
    </section>
  );
}

/** The two kingdoms' numbers over a column each: ours at the start, theirs at the end. */
function Heads({ kingdom, opponent }: { kingdom: number; opponent: number }) {
  return (
    <p className="flex items-baseline justify-between gap-3">
      <Kingdom number={kingdom} ours className="text-lg" />
      <Kingdom number={opponent} ours={false} className="text-lg" />
    </p>
  );
}

/** One number of both kingdoms with a bar split by their shares. */
function CompareRow({ label, ours, theirs, locale }: { label: string; ours: number; theirs: number; locale: string }) {
  return (
    <li className="py-3">
      <p className="text-center text-xs font-bold text-ink-faint">{label}</p>
      <div className="mt-1 flex items-baseline justify-between gap-3 font-extrabold tabular">
        <bdi className="text-primary" title={ours.toLocaleString("en-US")}>
          {formatPower(ours, locale)}
        </bdi>
        <bdi className="text-danger" title={theirs.toLocaleString("en-US")}>
          {formatPower(theirs, locale)}
        </bdi>
      </div>
      <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-danger/70" aria-hidden>
        <span className="rounded-s-full bg-primary" style={{ width: `${shareOf(ours, theirs)}%` }} />
      </div>
    </li>
  );
}

function TallyLines({ value, dict }: { value: KvkTally; dict: Dictionary }) {
  const line = (label: string, won: number, lost: number) => (
    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
      <span className="text-sm font-bold text-ink-muted">{label}</span>
      <bdi className="font-extrabold text-ink tabular">{format(dict["record.tally.count"], { won, lost })}</bdi>
    </p>
  );
  return (
    <div className="space-y-1">
      {line(dict["record.prep"], value.prepWon, value.prepLost)}
      {line(dict["record.castle"], value.castleWon, value.castleLost)}
    </div>
  );
}

interface Pair {
  kingdom: number;
  opponent: number;
  details: MatchDetails;
}

/** Both kingdoms' numbers; with `ourTally` (the overview page) each kingdom's KvK record too. */
function Compare({ kingdom, opponent, details, ourTally, dict, locale }: Pair & { ourTally: KvkTally | null; dict: Dictionary; locale: string }) {
  const ours = details.ours.figures;
  const theirs = details.theirs.figures;
  const rows = ours && theirs ? FIGURE_KEYS.flatMap((key) => (ours[key] !== null && theirs[key] !== null ? [{ key, ours: ours[key]!, theirs: theirs[key]! }] : [])) : [];
  const tallies = ourTally && details.theirTally ? [{ number: kingdom, mine: true, value: ourTally }, { number: opponent, mine: false, value: details.theirTally }] : [];
  if (rows.length === 0 && tallies.length === 0) return null;
  return (
    <section data-tour="record-compare">
      <SectionTitle icon="⚖️" title={dict["record.compare.title"]} />
      <div className="card p-5 md:p-6">
        {rows.length > 0 && (
          <>
            <Heads kingdom={kingdom} opponent={opponent} />
            <ul className="mt-1 divide-y divide-line">
              {rows.map((row) => (
                <CompareRow key={row.key} label={dict[FIGURE_LABELS[row.key]]} ours={row.ours} theirs={row.theirs} locale={locale} />
              ))}
            </ul>
          </>
        )}
        {tallies.length > 0 && (
          <div className={clsx("grid grid-cols-1 gap-3 sm:grid-cols-2", rows.length > 0 && "mt-4")}>
            {tallies.map((side) => (
              <div key={side.number} className="min-w-0 rounded-xl bg-card-soft px-4 py-3">
                <p className="mb-1 text-xs font-bold text-ink-faint">
                  {dict["record.tally.title"]} <Kingdom number={side.number} ours={side.mine} />
                </p>
                <TallyLines value={side.value} dict={dict} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

interface Entry {
  name: string;
  tag: string | null;
  power: number;
}

/** One kingdom's column of a ranking: the rank, the name over its power, so two columns fit a phone. */
function Column({ entries, ours, locale }: { entries: readonly Entry[]; ours: boolean; locale: string }) {
  return (
    <ol className="min-w-0 space-y-2">
      {entries.map((entry, index) => (
        <li key={`${index}-${entry.name}`} className="flex min-w-0 items-start gap-2 rounded-xl bg-card-soft px-2.5 py-2">
          <span className={clsx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[0.6875rem] font-black tabular", ours ? "bg-primary-soft text-primary" : "bg-danger-soft text-danger")} dir="ltr">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold wrap-break-word text-ink" dir="auto">
              {entry.tag && <bdi className="block text-xs text-ink-muted sm:me-1 sm:inline sm:text-sm">[{entry.tag}]</bdi>}
              <bdi>{entry.name}</bdi>
            </span>
            <bdi className="block text-sm font-extrabold text-ink-muted tabular" title={entry.power.toLocaleString("en-US")}>
              {formatPower(entry.power, locale)}
            </bdi>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Ranking({ title, pick, kingdom, opponent, details, locale }: Pair & { title: string; pick: (side: Side) => readonly Entry[]; locale: string }) {
  const ours = pick(details.ours);
  const theirs = pick(details.theirs);
  if (ours.length === 0 && theirs.length === 0) return null;
  return (
    <div className="card min-w-0 p-4 md:p-6">
      <h3 className="font-black text-ink">{title}</h3>
      <div className="mt-2">
        <Heads kingdom={kingdom} opponent={opponent} />
      </div>
      <div className="mt-2 grid grid-cols-2 items-start gap-2 md:gap-4">
        <Column entries={ours} ours locale={locale} />
        <Column entries={theirs} ours={false} locale={locale} />
      </div>
    </div>
  );
}

/**
 * Everything a snapshot holds about the two kingdoms: the numbers, the
 * strongest players and alliances of each, and the day it was read.
 */
export function KvkKingdoms({ kingdom, opponent, details, ourTally = null, dict, locale }: Pair & { ourTally?: KvkTally | null; dict: Dictionary; locale: string }) {
  const pair = { kingdom, opponent, details };
  return (
    <>
      <Compare {...pair} ourTally={ourTally} dict={dict} locale={locale} />
      <section className="space-y-5" data-tour="record-strongest">
        <Ranking {...pair} title={dict["record.players"]} pick={(side) => side.players} locale={locale} />
        <Ranking {...pair} title={dict["record.alliances"]} pick={(side) => side.alliances} locale={locale} />
      </section>
      <p className="text-center text-sm font-semibold text-ink-muted" data-tour="record-asof">
        {format(dict["record.asOf"], { date: utcDay(new Date(details.at), locale) })}
      </p>
    </>
  );
}

/** Our totals and every KvK, newest first; each opens its own page. */
export function KvkHistory({ matches, dict, locale }: { matches: readonly KvkMatch[]; dict: Dictionary; locale: string }) {
  const total = tally(matches);
  const tiles = [
    { label: dict["record.summary.played"], value: String(total.played) },
    { label: dict["record.summary.prepWon"], value: `${total.prepWon} / ${total.prepWon + total.prepLost}` },
    { label: dict["record.summary.castleWon"], value: `${total.castleWon} / ${total.castleWon + total.castleLost}` },
  ];
  return (
    <section data-tour="record-history">
      <SectionTitle icon="📜" title={dict["record.history.title"]} />
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="card min-w-0 px-4 py-3">
            <dt className="text-xs font-bold text-ink-faint">{tile.label}</dt>
            <dd className="mt-1 text-2xl font-black text-ink tabular" dir="ltr">
              {tile.value}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 space-y-3">
        {matches.map((match) => {
          const told = castleStory(match);
          return (
            <li key={match.number}>
              <Link
                href={localePath(locale, kvkMatchPath(match.number))}
                data-tour="record-row"
                className="card flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:border-primary focus-visible:border-primary md:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="font-black text-ink">
                      <bdi>{format(dict["record.match"], { number: match.number })}</bdi>
                      <span className="mx-2 font-bold text-ink-faint">vs</span>
                      <Kingdom number={match.opponent} ours={false} />
                    </span>
                    <bdi className="text-sm font-bold text-ink-muted">{battleDay(match, locale)}</bdi>
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-ink-muted">
                    <span className="flex items-center gap-2">
                      {dict["record.prep"]} <OutcomeChip outcome={match.prep} dict={dict} />
                    </span>
                    <span className="flex items-center gap-2">
                      {dict["record.castle"]} <OutcomeChip outcome={match.castle} dict={dict} />
                    </span>
                  </span>
                  {told && <span className="mt-2 block text-sm font-semibold text-ink-muted">{dict[`record.story.${told}`]}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-primary">
                  <span className="hidden sm:inline">{dict["record.details"]}</span>
                  <ChevronRight className="size-5 rtl:rotate-180" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Where the numbers come from and when the results were last read. */
export function KvkCredit({ at, dict, locale }: { at: string; dict: Dictionary; locale: string }) {
  const updated = new Date(at);
  return (
    <p className="text-center text-xs font-semibold text-ink-faint">
      {format(dict["record.credit"], { results: KINGSHOT_KVK_SITE, numbers: "MightPulse", date: `${utcDay(updated, locale)}, ${pad2(updated.getUTCHours())}:${pad2(updated.getUTCMinutes())}` })}
    </p>
  );
}

export function KvkEmpty({ dict }: { dict: Dictionary }) {
  return (
    <section className="card p-6 text-center md:p-8" data-tour="record-empty">
      <h2 className="text-xl font-black text-ink">{dict["record.empty.title"]}</h2>
      <p className="mt-2 font-semibold text-ink-muted">{dict["record.empty.text"]}</p>
    </section>
  );
}
