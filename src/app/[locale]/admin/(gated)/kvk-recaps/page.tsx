import type { Metadata } from "next";
import Link from "next/link";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AdminContentSkeleton } from "@/components/admin/AdminShell";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { AdminSection, EmptyRow } from "@/components/admin/ui";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { utcLabel } from "@/lib/admin/format";
import { deleteRecap } from "@/lib/admin/recaps-actions";
import { listRecaps } from "@/lib/admin/recaps-data";
import { adminPath } from "@/lib/auth/paths";
import { requireEditor } from "@/lib/auth/server";
import { pick } from "@/lib/i18n/localized";
import { ownValue } from "@/lib/own-value";

export const metadata: Metadata = { title: "KvK recaps" };

/** What the delete action reports through the address (it redirects instead of returning a state). */
const NOTICES: Record<string, string> = {
  deleted: "Recap deleted.",
  forbidden: "You don't have permission for that.",
  delete: "Deleting failed. Try again in a moment.",
};

/** Guide markers of the first row only (one marker per page). */
const FIRST_ROW = { stateTour: "recaps-state", actionsTour: "recaps-actions" };

type ListProps = PageProps<"/[locale]/admin/kvk-recaps">;

export default async function AdminRecapsPage({ searchParams }: ListProps) {
  const locale = await rootLocale();
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <Recaps locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

async function Recaps({ locale, searchParams }: { locale: string; searchParams: ListProps["searchParams"] }) {
  if (!(await requireEditor(locale))) return null;
  const [query, recaps] = await Promise.all([searchParams, listRecaps()]);
  const key = typeof query.error === "string" ? query.error : query.deleted ? "deleted" : null;
  const notice = key ? (ownValue(NOTICES, key) ?? "That didn't work. Try again.") : null;
  return (
    <div className="space-y-5">
      <SectionTitle
        icon="📰"
        title="KvK recaps"
        action={
          <Link href={adminPath(locale, "/kvk-recaps/new")} className="btn-primary btn-sm" data-tour="recaps-new">
            New recap
          </Link>
        }
      />
      <p className="text-sm font-semibold text-ink-muted">
        The season summary on the KvK status page, one per KvK: you paste it in English, the other languages follow within a minute of saving. Every heading of
        the text becomes a card.
      </p>
      {notice && (
        <p role="status" className={`rounded-xl px-3 py-2 text-sm font-bold ${key === "deleted" ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
          {notice}
        </p>
      )}
      <AdminSection title="All recaps" hint="Drafts are kept here; players only see the ones marked “Shown”." tour="recaps-list">
        {recaps === "missing" ? (
          <EmptyRow>The recaps arrive with a database update that isn&apos;t applied yet. Try again in a few minutes.</EmptyRow>
        ) : recaps === null ? (
          <EmptyRow>The recaps could not be read from the database.</EmptyRow>
        ) : recaps.length === 0 ? (
          <EmptyRow>No recaps yet. The KvK status page shows no Season recap tab until you add one.</EmptyRow>
        ) : (
          <ul className="space-y-3">
            {recaps.map((recap, index) => (
              <li key={recap.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card-soft p-3">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="font-extrabold wrap-break-word text-ink" dir="ltr">
                    KvK #{recap.number} · {pick(recap.title, "en") || "Untitled"}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-ink-muted">
                    <span className={`chip ${recap.published ? "bg-success-soft text-success" : "bg-gold-soft text-gold-ink"}`} data-tour={index === 0 ? FIRST_ROW.stateTour : undefined}>
                      {recap.published ? "Shown" : "Draft"}
                    </span>
                    {recap.pending.length > 0 && <span className="chip bg-card text-ink-muted">⏳ Translating</span>}
                    <span>Saved {utcLabel(recap.updatedAt)} UTC</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-3" data-tour={index === 0 ? FIRST_ROW.actionsTour : undefined}>
                  <Link href={adminPath(locale, `/kvk-recaps/${recap.id}`)} className="btn-ghost btn-sm">
                    Edit
                  </Link>
                  <DeleteForm
                    action={deleteRecap}
                    hidden={{ locale, id: recap.id }}
                    confirmText={`Delete the recap of KvK #${recap.number}?`}
                    confirmDetail="It disappears from the KvK status page in every language. This can't be undone."
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminSection>
    </div>
  );
}
