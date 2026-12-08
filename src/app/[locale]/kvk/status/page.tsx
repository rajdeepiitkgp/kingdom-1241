import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { KvkCredit, KvkEmpty, KvkHistory, KvkKingdoms, KvkMatchup } from "@/components/kvk/KvkStatus";
import { PrepPoints } from "@/components/kvk/PrepPoints";
import { PageGuide } from "@/components/tour/PageGuide";
import { PageHeader } from "@/components/ui/SectionTitle";
import { getKvkOverview } from "@/lib/data";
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
  const [dict, overview] = await Promise.all([getDictionary(locale, PAGE_STRINGS), getKvkOverview()]);
  const newest = overview?.matches[0];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader icon="🏆" title={dict["record.title"]} subtitle={dict["record.subtitle"]} guide={<PageGuide tour={KVK_STATUS_TOUR} dict={dict} />} />
      {overview && newest ? (
        <div className="space-y-8">
          <KvkMatchup kingdom={overview.kingdom} match={newest} dict={dict} locale={locale} />
          {/* Only with MightPulse's paid key; live until the prep phase is decided. */}
          {overview.scores && <PrepPoints scores={overview.scores} live={!newest.prep} kingdom={overview.kingdom} dict={dict} locale={locale} />}
          {overview.details && <KvkKingdoms kingdom={overview.kingdom} opponent={newest.opponent} details={overview.details} ourTally={tally(overview.matches)} dict={dict} locale={locale} />}
          <KvkHistory matches={overview.matches} dict={dict} locale={locale} />
          <KvkCredit at={overview.at} dict={dict} locale={locale} />
        </div>
      ) : (
        <KvkEmpty dict={dict} />
      )}
    </div>
  );
}
