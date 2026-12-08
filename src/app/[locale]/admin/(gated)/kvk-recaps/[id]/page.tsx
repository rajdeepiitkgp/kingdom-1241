import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AdminContentSkeleton } from "@/components/admin/AdminShell";
import { ContentTranslationMode } from "@/components/admin/ContentTranslationMode";
import { LanguagePicker } from "@/components/admin/LanguagePicker";
import { RecapForm, type RecapKvk } from "@/components/admin/RecapForm";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { BODY_MAX, bodySourceFor, TITLE_MAX } from "@/lib/admin/content-forms";
import { isUuid } from "@/lib/admin/forms";
import { type AdminRecap, getRecapForEditing } from "@/lib/admin/recaps-data";
import { parseEditLang } from "@/lib/admin/translation";
import { adminPath } from "@/lib/auth/paths";
import { requireEditor } from "@/lib/auth/server";
import { getKvkOverview, getLanguages } from "@/lib/data";
import { pick } from "@/lib/i18n/localized";
import { ownValue } from "@/lib/own-value";

export const metadata: Metadata = { title: "Edit KvK recap" };

/** "new" is the only id known in advance; real ids are rendered on request (Cache Components wants at least one). */
export function generateStaticParams() {
  return [{ id: "new" }];
}

type EditorProps = PageProps<"/[locale]/admin/kvk-recaps/[id]">;

/** What a just-created recap's editor says (the create action redirects here). */
const CREATED: Record<string, string> = {
  live: "Created. Players see it on the KvK status page within seconds; the other languages follow within a minute.",
  draft: "Created as a draft: players don't see it until you tick the Show box and save.",
};

export default async function AdminRecapEditorPage({ params, searchParams }: EditorProps) {
  const locale = await rootLocale();
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <Editor locale={locale} params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Our KvKs as the dropdown names them, newest first: number, battle day and opponent. */
async function kvkChoices(): Promise<RecapKvk[]> {
  const overview = await getKvkOverview();
  return (overview?.matches ?? []).map((match) => ({ number: match.number, label: `#${match.number} · ${DAY.format(new Date(`${match.date}T00:00:00Z`))} · against #${match.opponent}` }));
}

async function Editor({ locale, params, searchParams }: { locale: string; params: EditorProps["params"]; searchParams: EditorProps["searchParams"] }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!(await requireEditor(locale))) return null;
  const back = (
    <Link href={adminPath(locale, "/kvk-recaps")} className="btn-ghost btn-sm">
      ← Back to the recaps
    </Link>
  );

  if (id === "new") {
    return (
      <div className="space-y-5">
        <SectionTitle icon="📰" title="New KvK recap" action={back} />
        <RecapForm recap={null} bodySource="" kvks={await kvkChoices()} locale={locale} />
      </div>
    );
  }

  if (!isUuid(id)) notFound();
  const [recap, languages, kvks] = await Promise.all([getRecapForEditing(id), getLanguages(), kvkChoices()]);
  if (!recap) notFound();
  const enabled = languages.filter((l) => l.enabled);
  const lang = parseEditLang(typeof query.lang === "string" ? query.lang : "en", enabled.map((l) => l.code));
  const created = typeof query.created === "string" ? ownValue(CREATED, query.created) : undefined;

  return (
    <div className="space-y-6">
      <SectionTitle
        icon="📰"
        title={`KvK #${recap.number} · ${pick(recap.title, "en") || "Recap"}`}
        action={
          <div className="flex flex-wrap gap-x-2 gap-y-3">
            {back}
            <Link href={`/${locale}/kvk/status/${recap.number}#recap`} className="btn-ghost btn-sm" target="_blank" rel="noopener" data-tour="recap-view">
              View the page ↗
            </Link>
          </div>
        }
      />
      <div data-tour="recap-language">
        <LanguagePicker languages={enabled} current={lang} href={adminPath(locale, `/kvk-recaps/${recap.id}`)} />
      </div>
      {created && lang === "en" && (
        <p role="status" className="rounded-xl bg-success-soft px-3 py-2 text-sm font-bold text-success">
          {created}
        </p>
      )}
      {lang === "en" ? (
        <RecapForm recap={recap} bodySource={bodySourceFor(recap, "en")} kvks={kvks} locale={locale} />
      ) : (
        // Keyed by language: the forms are uncontrolled, so a switch must remount them with that language's text.
        <TranslationMode key={lang} recap={recap} locale={locale} lang={lang} langLabel={enabled.find((l) => l.code === lang)!.nativeName} />
      )}
    </div>
  );
}

function TranslationMode({ recap, locale, lang, langLabel }: { recap: AdminRecap; locale: string; lang: string; langLabel: string }) {
  return (
    <ContentTranslationMode
      table="kvk_recaps"
      id={recap.id}
      locale={locale}
      lang={lang}
      langLabel={langLabel}
      title="Recap"
      fields={[
        { column: "title", label: "Title", english: pick(recap.title, "en"), value: recap.title[lang] ?? "", pending: recap.pending.includes("title"), maxLength: TITLE_MAX },
        {
          column: "body",
          label: "Text",
          english: bodySourceFor(recap, "en"),
          value: recap.body[lang] ? bodySourceFor(recap, lang) : "",
          pending: recap.pending.includes("body"),
          markdown: true,
          maxLength: BODY_MAX,
        },
      ]}
    />
  );
}
