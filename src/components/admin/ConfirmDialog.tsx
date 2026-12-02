"use client";

import { useId, useRef, useState } from "react";

/** `text` is the question with the name of the thing; `detail` says what follows from "yes". */
type Request = { text: string; detail: string; yes: string; run: () => void };

const CANNOT_UNDO = "This can't be undone.";

/**
 * "Are you sure?" drawn by the page, for anything that deletes. The browser's
 * own `window.confirm` may come late or not at all (an extension, a browser
 * that suppresses repeated boxes, an in-app browser), and the button then
 * looks dead. `ask` opens a `<dialog>`; where `showModal` is missing the same
 * question shows in the page, under whatever renders `element`.
 */
export function useConfirm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [request, setRequest] = useState<Request | null>(null);
  const [inline, setInline] = useState(false);
  const titleId = useId();

  const close = () => {
    try {
      dialog.current?.close();
    } catch {
      // Nothing to close.
    }
    setRequest(null);
    setInline(false);
  };
  const ask = (text: string, yes: string, run: () => void, detail: string = CANNOT_UNDO) => {
    setRequest({ text, detail, yes, run });
    const element = dialog.current;
    if (element && typeof element.showModal === "function") {
      try {
        element.showModal();
        return;
      } catch {
        // Falls through to the question in the page.
      }
    }
    setInline(true);
  };
  const confirm = () => {
    const run = request?.run;
    close();
    run?.();
  };

  const body = request && (
    <div className="card space-y-4 p-5 text-start">
      <div className="space-y-2">
        <p id={titleId} className="text-lg font-extrabold wrap-break-word text-ink" dir="auto">
          {request.text}
        </p>
        <p className="text-sm font-semibold wrap-break-word text-ink-muted">{request.detail}</p>
      </div>
      <div className="flex flex-col-reverse items-stretch gap-x-2 gap-y-3 sm:flex-row sm:justify-end">
        {/* Focus starts on Cancel, so Enter or Space right after the question never deletes. */}
        <button type="button" className="btn-ghost btn-sm" onClick={close} autoFocus>
          Cancel
        </button>
        <button type="button" className="btn-danger btn-sm" onClick={confirm}>
          {request.yes}
        </button>
      </div>
    </div>
  );

  const element = (
    <>
      <dialog
        ref={dialog}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-black/60"
        aria-labelledby={titleId}
        onClose={() => setRequest(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {!inline && body}
      </dialog>
      {inline && (
        <div className="w-full" role="alertdialog" aria-labelledby={titleId}>
          {body}
        </div>
      )}
    </>
  );

  return { ask, element };
}

/**
 * For a form whose `action` deletes: `onSubmit={(event) => guard(event, "Delete the rule “X”?", "Delete")}` holds the submit
 * back, asks, and sends the form again on "yes" (through `requestSubmit`, so React's form action runs as usual).
 */
export function useConfirmedSubmit() {
  const { ask, element } = useConfirm();
  const approved = useRef(false);
  const guard = (event: React.FormEvent<HTMLFormElement>, text: string, yes: string, detail?: string) => {
    if (approved.current) {
      approved.current = false;
      return;
    }
    event.preventDefault();
    const form = event.currentTarget;
    ask(text, yes, () => {
      approved.current = true;
      if (typeof form.requestSubmit === "function") form.requestSubmit();
      else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      approved.current = false;
    }, detail);
  };
  return { guard, element };
}
