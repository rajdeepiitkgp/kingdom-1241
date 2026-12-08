import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { KvkRecapCards } from "@/components/kvk/KvkRecapCards";
import { KvkKingdoms, KvkMatchup, rankingNote } from "@/components/kvk/KvkStatus";
import { PrepPoints } from "@/components/kvk/PrepPoints";
import { PrepRanking } from "@/components/kvk/PrepRanking";
import { StatusTabs } from "@/components/kvk/StatusTabs";
import { PageGuide } from "@/components/tour/PageGuide";
import { getKvkMatch, getKvkOverview, getKvkRecap, getKvkRecapNumbers } from "@/lib/data";
import { format } from "@/lib/i18n/dictionary";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { localePath } from "@/lib/i18n/paths";
import { KVK_STATUS_TOUR } from "@/lib/kvk/tours/status";

/** The interface strings this page and its components use; tests/architecture/page-strings.test.ts keeps the list right. */
const PAGE_STRINGS = ["alliance", "common", "home", "record", "tour.*", "tour.record"];

/** The page's KvK number: digits only, as kingshot.net counts them. */
const numberOf = (value: string) => (/^\d{1,4}$/u.test(value) ? Number(value) : null);

/** With Cache Components a build wants at least one address: before the first look has stored anything, one no KvK has (it answers "not found"). */
const NO_KVK = "0";

export async function generateStaticParams() {
  const overview = await getKvkOverview();
  const numbers = (overview?.matches ?? []).map((match) => ({ number: String(match.number) }));
  return numbers.length > 0 ? numbers : [{ number: NO_KVK }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/kvk/status/[number]">): Promise<Metadata> {
  const [{ number }, locale] = await Promise.all([params, rootLocale()]);
  const dict = await getDictionary(locale, PAGE_STRINGS);
  const kvk = numberOf(number);
  return { title: kvk ? format(dict["record.match"], { number: kvk }) : dict["record.title"] };
}

/**
 * One KvK: the pairing with what was decided, and both kingdoms as the site
 * saved them for it (their numbers, strongest players and alliances). Public
 * game data, like the overview; a KvK without a snapshot shows its result and
 * says so.
 */
export default function KvkMatchPage(props: PageProps<"/[locale]/kvk/status/[number]">) {
  return (
    <Suspense fallback={<div className="card mx-auto h-64 max-w-4xl animate-pulse" aria-hidden />}>
      <KvkMatch params={props.params} />
    </Suspense>
  );
}

async function KvkMatch({ params }: Pick<PageProps<"/[locale]/kvk/status/[number]">, "params">) {
  const [{ number }, locale] = await Promise.all([params, rootLocale()]);
  const kvk = numberOf(number);
  const [dict, view, recap, recaps] = await Promise.all([getDictionary(locale, PAGE_STRINGS), kvk ? getKvkMatch(kvk) : null, kvk ? getKvkRecap(kvk, locale) : null, getKvkRecapNumbers()]);
  if (!view) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-3">
        <Link href={localePath(locale, "/kvk/status")} className="btn-ghost btn-sm" data-tour="record-back">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {dict["record.back"]}
        </Link>
        <PageGuide tour={KVK_STATUS_TOUR} dict={dict} />
      </div>
      <StatusTabs
        label={format(dict["record.match"], { number: view.match.number })}
        tabs={[
          {
            id: "overview",
            icon: "⚔️",
            label: dict["record.tab.overview"],
            content: (
              <>
                <KvkMatchup kingdom={view.kingdom} match={view.match} dict={dict} locale={locale} as="h1" />
                {view.scores && <PrepPoints scores={view.scores} live={view.newest && !view.match.prep} kingdom={view.kingdom} dict={dict} locale={locale} />}
                {view.details ? (
                  <KvkKingdoms kingdom={view.kingdom} opponent={view.match.opponent} details={view.details} match={view.match} dict={dict} locale={locale} />
                ) : (
                  <p className="card p-5 text-center font-semibold text-ink-muted">{dict["record.noDetails"]}</p>
                )}
              </>
            ),
          },
          // Only for a KvK whose prep ranking the site has (MightPulse's paid key at the time).
          ...(view.ranking ? [{ id: "ranking", icon: "🏅", label: dict["record.tab.ranking"], content: <PrepRanking ranking={view.ranking} note={rankingNote(view.ranking, dict, locale)} kingdom={view.kingdom} opponent={view.match.opponent} dict={dict} locale={locale} /> }] : []),
          // Only for a KvK the council wrote a season recap for.
          ...(recap ? [{ id: "recap", icon: "📰", label: dict["record.tab.recap"], content: <KvkRecapCards recap={recap} others={recaps} dict={dict} locale={locale} /> }] : []),
        ]}
      />
    </div>
  );
}
