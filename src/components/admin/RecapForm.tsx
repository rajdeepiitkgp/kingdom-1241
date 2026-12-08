"use client";

import { useActionState, useTransition } from "react";
import { IDLE_STATE, type ActionState } from "@/lib/admin/action-state";
import { BODY_MAX, TITLE_MAX } from "@/lib/admin/content-forms";
import { saveRecap } from "@/lib/admin/recaps-actions";
import type { AdminRecap } from "@/lib/admin/recaps-data";
import { pick } from "@/lib/i18n/localized";
import { RECAP_SOURCE_MAX } from "@/lib/kvk/record/recap";
import { MarkdownEditor } from "./MarkdownEditor";
import { SubmitButton } from "./SubmitButton";
import { Field, Notice } from "./ui";

/** A KvK the recap can belong to, as the list names it ("#21 · 5 Dec 2026 · against #1170"). */
export interface RecapKvk {
  number: number;
  label: string;
}

/** A season recap in English: its KvK, a title, the text (Markdown, a card per heading), the source link, shown or draft. */
export function RecapForm({ recap, bodySource, kvks, locale }: { recap: AdminRecap | null; bodySource: string; kvks: RecapKvk[]; locale: string }) {
  const [state, action] = useActionState<ActionState, FormData>(saveRecap, IDLE_STATE);
  // Submitted inside a transition so React doesn't reset the fields to stale defaults after a save (see PlanForm).
  const [, startSubmit] = useTransition();
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startSubmit(() => action(data));
  };
  const errors = state.errors ?? {};
  // A recap keeps its KvK in the list even when the status page no longer knows that number.
  const options = recap && !kvks.some((kvk) => kvk.number === recap.number) ? [{ number: recap.number, label: `#${recap.number}` }, ...kvks] : kvks;
  return (
    <form action={action} onSubmit={submit} className="card space-y-5 p-5">
      <input type="hidden" name="locale" value={locale} />
      {recap && <input type="hidden" name="id" value={recap.id} />}

      <Field label="KvK" htmlFor="number" error={errors.number} tour="recap-kvk" hint="The KvK of our kingdom this recap is shown with. Each KvK has one recap.">
        {options.length > 0 ? (
          <select id="number" name="number" className="input select-chevron" defaultValue={recap ? String(recap.number) : String(options[0].number)}>
            {options.map((kvk) => (
              <option key={kvk.number} value={kvk.number}>
                {kvk.label}
              </option>
            ))}
          </select>
        ) : (
          <input id="number" name="number" className="input" inputMode="numeric" defaultValue={recap?.number ?? ""} placeholder="21" dir="ltr" />
        )}
      </Field>

      <Field label="Title (English)" htmlFor="title" error={errors.title} tour="recap-title">
        <input id="title" name="title" className="input" defaultValue={pick(recap?.title, "en")} maxLength={TITLE_MAX} placeholder="KvK season 24: recap" dir="ltr" />
      </Field>

      <Field label="Text (English)" htmlFor="bodySource" error={errors.bodySource} tour="recap-body" hint="Markdown: every heading (a line starting with ## ) begins a new card on the page; under it write text and tables. In a table, start a result cell with ✅ or ❌ (✅ Won, ❌ Lost) to get a green or red chip. Preview shows the text; the page draws the cards and chips. No images.">
        <MarkdownEditor id="bodySource" name="bodySource" defaultValue={bodySource} maxLength={BODY_MAX} className="min-h-96" />
      </Field>

      <Field label="Source link (optional)" htmlFor="sourceUrl" error={errors.sourceUrl} tour="recap-source" hint="Where the summary comes from, shown as “Source” under the cards.">
        <input id="sourceUrl" name="sourceUrl" type="url" className="input" defaultValue={recap?.sourceUrl ?? ""} maxLength={RECAP_SOURCE_MAX} placeholder="https://…" dir="ltr" />
      </Field>

      <label className="flex items-center gap-2 text-sm font-bold text-ink" data-tour="recap-published">
        <input key={`published-${String(recap?.published ?? true)}`} type="checkbox" name="published" defaultChecked={recap?.published ?? true} className="size-4" />
        Show on the KvK status page (untick to keep it as a draft)
      </label>

      <div className="flex flex-wrap items-center gap-3" data-tour="recap-save">
        <SubmitButton>{recap ? "Save recap" : "Create recap"}</SubmitButton>
        <Notice state={state} />
      </div>
    </form>
  );
}
