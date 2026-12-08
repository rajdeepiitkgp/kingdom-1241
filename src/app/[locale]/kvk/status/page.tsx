import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { KvkRecapCards } from "@/components/kvk/KvkRecapCards";
import { KvkCredit, KvkEmpty, KvkHistory, KvkKingdoms, KvkMatchup, KvkNeighbours, rankingNote } from "@/components/kvk/KvkStatus";
import { PrepPoints } from "@/components/kvk/PrepPoints";
import { PrepRanking } from "@/components/kvk/PrepRanking";
import { type StatusTab, StatusTabs } from "@/components/kvk/StatusTabs";
import { PageGuide } from "@/components/tour/PageGuide";
import { PageHeader } from "@/components/ui/SectionTitle";
import { getKvkOverview, getKvkRecap, getKvkRecapNumbers } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { tally } from "@/lib/kvk/record/matches";
import { KVK_STATUS_TOUR } from "@/lib/kvk/tours/status";

/** The interface strings this page and its components use; tests/architecture/page-strings.test.ts keeps the list right. */
const PAGE_STRINGS = ["alliance", "common", "home", "record", "tour.*", "tour.record"];

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await rootLocale(), PAGE_STRINGS);
  return { title: dict["record.title"] };
}

/**
 * KvK status: public. The newest pairing and what is decided of it, our
 * kingdom next to the other one, and every KvK so far, each opening a page of
 * its own. Nothing here is the council's plan: it is the game's own public
 * results, read by the hourly run (src/lib/kvk/record) and part of the static
 * shell.
 */
export default async function KvkStatusPage() {
  const locale = await rootLocale();
  // The newest recap the council published: during a prep week that is still the season before.
  const [dict, overview, recap, recaps] = await Promise.all([getDictionary(locale, PAGE_STRINGS), getKvkOverview(), getKvkRecap(null, locale), getKvkRecapNumbers()]);
  const newest = overview?.matches[0];
  const shared = { dict, locale };

  // A tab only for what there is: no prep ranking without MightPulse's paid key, no other kingdoms before a neighbour is read.
  const tabs: StatusTab[] =
    overview && newest
      ? [
          {
            id: "overview",
            icon: "⚔️",
            label: dict["record.tab.overview"],
            content: (
              <>
                <KvkMatchup kingdom={overview.kingdom} match={newest} {...shared} />
                {/* Only with MightPulse's paid key; live until the prep phase is decided. */}
                {overview.scores && <PrepPoints scores={overview.scores} live={!newest.prep} kingdom={overview.kingdom} {...shared} />}
                {overview.details && <KvkKingdoms kingdom={overview.kingdom} opponent={newest.opponent} details={overview.details} match={newest} ourTally={tally(overview.matches)} {...shared} />}
              </>
            ),
          },
          ...(overview.ranking ? [{ id: "ranking", icon: "🏅", label: dict["record.tab.ranking"], content: <PrepRanking ranking={overview.ranking} note={rankingNote(overview.ranking, dict, locale)} kingdom={overview.kingdom} opponent={newest.opponent} {...shared} /> }] : []),
          ...(recap ? [{ id: "recap", icon: "📰", label: dict["record.tab.recap"], content: <KvkRecapCards recap={recap} others={recaps} {...shared} /> }] : []),
          { id: "history", icon: "📜", label: dict["record.history.title"], content: <KvkHistory matches={overview.matches} {...shared} /> },
          ...(overview.neighbours.length > 0 ? [{ id: "rivals", icon: "🌍", label: dict["record.tab.rivals"], content: <KvkNeighbours kingdom={overview.kingdom} neighbours={overview.neighbours} matches={overview.matches} {...shared} /> }] : []),
        ]
      : [];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader icon="🏆" title={dict["record.title"]} subtitle={dict["record.subtitle"]} guide={<PageGuide tour={KVK_STATUS_TOUR} dict={dict} />} />
      {overview && tabs.length > 0 ? (
        <div className="space-y-8">
          <StatusTabs label={dict["record.title"]} tabs={tabs} />
          <KvkCredit at={overview.at} {...shared} />
        </div>
      ) : (
        <KvkEmpty dict={dict} />
      )}
    </div>
  );
}
