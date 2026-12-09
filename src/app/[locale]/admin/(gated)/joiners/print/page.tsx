// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import clsx from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { locale as rootLocale } from "next/root-params";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminContentSkeleton } from "@/components/admin/AdminShell";
import { JoinerOverview } from "@/components/admin/JoinerOverview";
import { PrintButton } from "@/components/admin/PrintButton";
import { EmptyRow } from "@/components/admin/ui";
import { TROOP_ICONS } from "@/components/kvk/HeroAvatar";
import { utcLabel } from "@/lib/admin/format";
import { getJoinersAdmin } from "@/lib/admin/joiners-data";
import { adminPath } from "@/lib/auth/paths";
import { requireEditor } from "@/lib/auth/server";
import { pick } from "@/lib/i18n/localized";
import { marchText, troopsText } from "@/lib/joiners/groups";
import { takesAnswers } from "@/lib/joiners/state";
import { cantPlay, hourRuns, type JoinerResponse, parsePrintView, printOrder, printViewQuery, summarise, type TgLevel, tgName, type Tier, TIER_NAME, TROOP_TYPES } from "@/lib/joiners/survey";

export const metadata: Metadata = { title: "Print joiner survey" };

type PrintProps = PageProps<"/[locale]/admin/joiners/print">;

/** Token scopes in globals.css: the light or dark palette on the printed sheet (as on the feedback printout). */
const PAPER_CLASS = { light: "paper-light", dark: "paper-dark" };

/** The paper of the whole sheet, margins included, whatever the site theme (see the feedback print page for why the page brings its own rule). */
const PAGE_CSS = {
  light: "@media print { html { color-scheme: light !important; background: #ffffff; } @page { background: #ffffff; } }",
  dark: "@media print { html { color-scheme: dark !important; background: #0f1627; -webkit-print-color-adjust: exact; print-color-adjust: exact; } @page { background: #0f1627; } }",
};

/**
 * The active battle's joiner survey on one page, laid out for paper: the
 * overview tables, then every player, so the council can hand the planning to
 * people without the admin page. The browser's print dialog turns it into a
 * PDF. It carries names (the council places people); Governor IDs only when
 * asked for. The site and admin bars, and the toolbar here, stay off the paper.
 */
export default async function JoinersPrintPage({ searchParams }: PrintProps) {
  const locale = await rootLocale();
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <PrintView locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

async function PrintView({ locale, searchParams }: { locale: string; searchParams: PrintProps["searchParams"] }) {
  const user = await requireEditor(locale);
  if (!user) return null;
  await connection();
  const [data, query] = await Promise.all([getJoinersAdmin(), searchParams]);
  if (!data) return null;
  const base = adminPath(locale, "/joiners");
  const { survey, responses } = data;
  if (!survey || !data.available) {
    return (
      <div className="space-y-4">
        <EmptyRow>There is no survey to print: no battle plan is active, or the survey&apos;s table is not in the database yet.</EmptyRow>
        <Link href={base} className="btn-ghost btn-sm">
          ← Back to the survey
        </Link>
      </div>
    );
  }

  const view = parsePrintView(query);
  const href = (next: typeof view) => `${base}/print${printViewQuery(next)}`;
  const { battle, hours } = survey;
  const heroes = survey.heroes.map((hero) => ({ id: hero.id, name: pick(hero.name, "en") }));
  const summary = summarise(responses, hours.slots, heroes.map((hero) => hero.id));
  const ordered = printOrder(responses);
  const playing = ordered.filter((response) => !cantPlay(response));
  const away = ordered.filter(cantPlay);
  const open = takesAnswers(survey, new Date());

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-x-2 gap-y-3 p-4 print:hidden" data-tour="print-toolbar">
        <Link href={base} className="btn-ghost btn-sm">
          ← Back to the survey
        </Link>
        <Link href={href({ ...view, ids: !view.ids })} className="btn-ghost btn-sm" scroll={false} data-tour="joiners-print-ids">
          {view.ids ? "Hide Governor IDs" : "Show Governor IDs"}
        </Link>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Paper" data-tour="print-paper">
          <span className="text-sm font-bold text-ink-muted">Paper</span>
          {[false, true].map((dark) =>
            dark === view.darkPaper ? (
              <span key={String(dark)} className="btn-primary btn-sm" aria-current="true">
                {dark ? "Dark" : "Light"}
              </span>
            ) : (
              <Link key={String(dark)} href={href({ ...view, darkPaper: dark })} className="btn-ghost btn-sm" scroll={false}>
                {dark ? "Dark" : "Light"}
              </Link>
            ),
          )}
        </div>
        <PrintButton />
        <p className="basis-full text-sm font-semibold text-ink-muted">
          The overview and every player on one page, laid out for paper. To get a file, pick &ldquo;Save as PDF&rdquo; as the printer in the print dialog. Paper only changes the
          printout: Dark gives a PDF for reading on a screen, keep Light for a printer. Players&apos; names are on it{view.ids ? ", and their Governor IDs" : ""}: share it only with the
          people who plan the rallies.
        </p>
      </div>

      <style>{view.darkPaper ? PAGE_CSS.dark : PAGE_CSS.light}</style>
      {/* The paper palette applies to the printout only; on screen the sheet follows the site theme. */}
      <article
        className={clsx(
          "card space-y-6 p-5 text-ink print:space-y-5 print:rounded-none print:border-0 print:bg-transparent print:p-0 print:shadow-none",
          view.darkPaper ? PAPER_CLASS.dark : PAPER_CLASS.light,
        )}
        data-tour="print-sheet"
      >
        <header className="border-b border-line pb-3">
          <p className="text-xs font-bold tracking-wider text-ink-faint uppercase">Joiner survey · {battle.eventType === "kvk" ? "KvK" : "Castle battle"}</p>
          <h1 className="mt-1 text-2xl font-black wrap-break-word">{pick(battle.title, "en")}</h1>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            Battle {battle.battleAt ? `${utcLabel(battle.battleAt)} UTC` : "time not set (the usual 12:00–17:00 UTC is asked)"} · {summary.total} can play
            {summary.away > 0 ? ` · ${summary.away} can’t` : ""} · {open ? "survey still open" : "survey closed"}
          </p>
          <p className="mt-1 text-xs font-bold text-danger">Contains players&apos; names{view.ids ? " and Governor IDs" : ""}. Keep it among the people who plan the rallies.</p>
        </header>

        {responses.length === 0 ? (
          <p className="text-sm font-semibold text-ink-muted">No answers yet.</p>
        ) : (
          <>
            <section className="space-y-3">
              <h2 className="break-after-avoid text-lg font-extrabold">Overview</h2>
              <p className="text-sm font-semibold text-ink-muted">
                Counted over the players who can play. A player counts once in each troop type&apos;s column; &ldquo;Best of any type&rdquo; counts each player once, by the
                highest they have.
              </p>
              <JoinerOverview summary={summary} slots={hours.slots} heroes={heroes} />
            </section>

            {playing.length > 0 && (
              <section className="space-y-3">
                <h2 className="break-after-avoid text-lg font-extrabold">Players who can play ({playing.length}, by alliance)</h2>
                <p className="text-xs font-semibold text-ink-muted">
                  Per troop type: tier · Truegold level. &lt;T10 is below T10, &lt;TG5 is below TG5. Auto-Help: Alliance Auto-Help. Troops per rally: the deployment capacity the player typed, and what it comes to with the buff they plan to use. Leads a rally: the rally capacity of a player who can lead one. ✓ after a name: the Governor ID was confirmed.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-line text-start font-black text-ink-faint">
                        <th className="py-1.5 pe-2 text-end">#</th>
                        <th className="px-2 py-1.5 text-start">Player</th>
                        <th className="px-2 py-1.5 text-start">Hours (UTC)</th>
                        {TROOP_TYPES.map((type) => (
                          <th key={type} className="px-2 py-1.5 text-start whitespace-nowrap">
                            <span aria-hidden>{TROOP_ICONS[type]}</span> {type === "infantry" ? "Inf." : type === "cavalry" ? "Cav." : "Arch."}
                          </th>
                        ))}
                        {heroes.length > 0 && <th className="px-2 py-1.5 text-start">Heroes ready</th>}
                        <th className="px-2 py-1.5 text-start">Auto-Help</th>
                        <th className="px-2 py-1.5 text-end">Troops per rally</th>
                        <th className="px-2 py-1.5 text-end">Leads a rally</th>
                        <th className="py-1.5 ps-2 text-start">Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {playing.map((response, index) => {
                        const { whole, runs } = hourRuns(response.hours, hours.slots);
                        const ready = heroes.filter((hero) => response.heroes.includes(hero.id));
                        return (
                          <tr key={response.id} className="break-inside-avoid border-b border-line align-top font-semibold">
                            <td className="py-1.5 pe-2 text-end text-ink-faint tabular">{index + 1}</td>
                            <td className="px-2 py-1.5">
                              <PlayerName response={response} ids={view.ids} />
                            </td>
                            <td className="px-2 py-1.5 whitespace-nowrap tabular" dir="ltr">
                              {whole
                                ? "Whole battle"
                                : runs.map((run) => (
                                    <span key={run} className="block">
                                      {run}
                                    </span>
                                  ))}
                            </td>
                            {TROOP_TYPES.map((type) => (
                              <td key={type} className="px-2 py-1.5 whitespace-nowrap">
                                {shortTier(response.troops[type].tier)} · {shortTg(response.troops[type].tg)}
                              </td>
                            ))}
                            {heroes.length > 0 && <td className="px-2 py-1.5">{ready.length > 0 ? ready.map((hero) => hero.name).join(", ") : "None"}</td>}
                            <td className="px-2 py-1.5">{response.autoHelp ? "Yes" : "No"}</td>
                            <td className="px-2 py-1.5 text-end whitespace-nowrap tabular" dir="ltr">
                              {response.marchCapacity ? marchText(response.marchCapacity, response.marchBuff) : ""}
                            </td>
                            <td className="px-2 py-1.5 text-end whitespace-nowrap tabular" dir="ltr">
                              {response.rallyCapacity ? troopsText(response.rallyCapacity) : ""}
                            </td>
                            <td className="py-1.5 ps-2 wrap-break-word whitespace-pre-line text-ink-muted" dir="auto">
                              {response.note}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {away.length > 0 && (
              <section className="break-inside-avoid space-y-2">
                <h2 className="break-after-avoid text-lg font-extrabold">Can&apos;t play ({away.length})</h2>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs font-semibold sm:grid-cols-2 print:grid-cols-2">
                  {away.map((response) => (
                    <li key={response.id} className="min-w-0">
                      <PlayerName response={response} ids={view.ids} />
                      {response.note && (
                        <span className="block wrap-break-word whitespace-pre-line text-ink-muted" dir="auto">
                          {response.note}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </article>
    </div>
  );
}

/** Short forms for the table's narrow troop columns (the line above the table explains them). */
const shortTier = (tier: Tier): string => (tier === "below" ? "<T10" : TIER_NAME[tier]);
const shortTg = (tg: TgLevel): string => (tg === 0 ? "<TG5" : tgName(tg));

function PlayerName({ response, ids }: { response: JoinerResponse; ids: boolean }) {
  return (
    <>
      <span className="font-extrabold wrap-break-word text-ink" dir="auto">
        {response.allianceTag ? `[${response.allianceTag}] ` : ""}
        {response.gameName}
      </span>
      {response.verified && <span className="text-success"> ✓</span>}
      {ids && (
        <span className="block text-ink-faint tabular" dir="ltr">
          #{response.governorId}
        </span>
      )}
    </>
  );
}
