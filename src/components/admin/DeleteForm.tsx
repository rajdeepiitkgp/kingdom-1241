"use client";

import { useFormStatus } from "react-dom";

import { useConfirmedSubmit } from "@/components/admin/ConfirmDialog";

/** A one-button form that asks for confirmation (in the page's own dialog) before running a delete action. */
export function DeleteForm({
  action,
  hidden,
  confirmText,
  confirmDetail,
  label = "Delete",
}: {
  action: (formData: FormData) => Promise<void>;
  hidden: Record<string, string>;
  /** The question, naming the thing: "Delete the rule “X”?". */
  confirmText: string;
  /** What follows from "yes"; "This can't be undone." when left out. */
  confirmDetail?: string;
  label?: string;
}) {
  const { guard, element } = useConfirmedSubmit();
  return (
    <>
      <form action={action} onSubmit={(event) => guard(event, confirmText, label, confirmDetail)}>
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <DeleteButton label={label} />
      </form>
      {element}
    </>
  );
}

function DeleteButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-ghost btn-sm text-danger" disabled={pending} aria-busy={pending}>
      {pending ? "Working…" : label}
    </button>
  );
}
