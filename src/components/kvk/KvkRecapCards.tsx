// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import Link from "next/link";
import { prepareRichText } from "@/components/content/RichText";
import { SanitizedHtml } from "@/components/content/SanitizedHtml";
import { type Dictionary, format } from "@/lib/i18n/dictionary";
import { localePath } from "@/lib/i18n/paths";
import { pick } from "@/lib/i18n/localized";
import { type KvkRecap, recapCards, recapChips, sourceName } from "@/lib/kvk/record/recap";

/**
 * A KvK's season recap, as the council wrote it: one card per heading of the
 * text, one under the other (they hold tables),
 * result cells as chips, and links to the other recent recaps. The text is sanitised on the
 * server and then cut, so every card is whole HTML.
 */
export function KvkRecapCards({ recap, others, dict, locale }: { recap: KvkRecap; others: readonly number[]; dict: Dictionary; locale: string }) {
  const cards = recapCards(recapChips(prepareRichText(pick(recap.body, locale))));
  const source = sourceName(recap.sourceUrl);
  const title = pick(recap.title, locale);
  return (
    <section className="space-y-4" data-tour="record-recap">
      {title && (
        <h2 className="text-xl font-black wrap-break-word text-ink" dir="auto">
          {title}
        </h2>
      )}
      {/* The newest few recaps, each on its own KvK's page: links, so no recap but the open one is in the page. */}
      {others.length > 1 && (
        <nav className="flex flex-wrap items-center gap-x-2 gap-y-3 text-sm font-bold text-ink-muted" aria-label={dict["record.recap.others"]} data-tour="record-recap-pick">
          <span>{dict["record.recap.others"]}</span>
          {others.map((number) =>
            number === recap.number ? (
              <span key={number} className="chip bg-primary text-white" aria-current="page" dir="ltr">
                {format(dict["record.match"], { number })}
              </span>
            ) : (
              <Link key={number} href={`${localePath(locale, `/kvk/status/${number}`)}#recap`} className="chip bg-card text-ink hover:bg-primary-soft" dir="ltr">
                {format(dict["record.match"], { number })}
              </Link>
            ),
          )}
        </nav>
      )}
      {cards.map((card, index) => (
        <div key={index} className="card min-w-0 p-4 md:p-6">
          <SanitizedHtml html={card} />
        </div>
      ))}
      {source && recap.sourceUrl && (
        <p className="text-center text-xs font-semibold text-ink-faint">
          {dict["record.recap.source"]}{" "}
          <a href={recap.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline underline-offset-2" dir="ltr">
            {source}
          </a>
        </p>
      )}
    </section>
  );
}
