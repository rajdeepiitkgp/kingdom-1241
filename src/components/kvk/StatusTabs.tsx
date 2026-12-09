// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";

export interface StatusTab {
  /** Also the tab's address: /kvk/status#ranking. */
  id: string;
  icon: string;
  label: string;
  content: ReactNode;
}

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const readHash = () => window.location.hash.replace(/^#/u, "");
const readServerHash = () => "";

/**
 * The parts of a KvK status page as tabs, so the page shows one thing at a
 * time. The server draws every part and the page passes in only the tabs it
 * has something for (no prep ranking without the paid key: no tab). The open
 * tab is the address's hash, like the rules page; parts that aren't open are
 * hidden, not removed, so switching is instant and needs no request. With one
 * tab there is nothing to switch and no bar.
 */
/** The tab bar's marker for the KvK status tours; a page with its own tour passes its own. */
const STATUS = { tour: "record-tabs" };

export function StatusTabs({ label, tabs, tour = STATUS.tour }: { label: string; tabs: StatusTab[]; tour?: string }) {
  const hash = useSyncExternalStore(subscribeHash, readHash, readServerHash);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const list = useRef<HTMLDivElement | null>(null);
  const active = tabs.find((tab) => tab.id === hash) ?? tabs[0];
  const activeId = active?.id;
  // On a phone the bar scrolls sideways: the open tab is brought into sight, also one opened by its address.
  // Only the bar moves (scrollIntoView would also scroll the page to it).
  useEffect(() => {
    const bar = list.current?.getBoundingClientRect();
    const button = activeId ? buttons.current[activeId]?.getBoundingClientRect() : undefined;
    if (bar && button && (button.left < bar.left || button.right > bar.right)) list.current?.scrollBy({ left: button.left - bar.left - (bar.width - button.width) / 2 });
  }, [activeId]);
  if (!active) return null;
  if (tabs.length === 1) return <div className="space-y-8">{active.content}</div>;

  function select(id: string) {
    window.history.replaceState(null, "", `#${id}`);
    // replaceState fires no hashchange: tell the hash's readers ourselves.
    window.dispatchEvent(new Event("hashchange"));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const forward = (event.key === "ArrowRight") !== (document.documentElement.dir === "rtl");
    const index = tabs.findIndex((tab) => tab.id === active.id);
    const next = tabs[(index + (forward ? 1 : -1) + tabs.length) % tabs.length];
    select(next.id);
    buttons.current[next.id]?.focus();
  }

  return (
    <div>
      <div ref={list} role="tablist" aria-label={label} onKeyDown={onKeyDown} data-tour={tour} className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 md:mx-0 md:flex-wrap md:px-0">
        {tabs.map((tab) => {
          const selected = tab.id === active.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[tab.id] = element;
              }}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              type="button"
              onClick={() => select(tab.id)}
              className={clsx(
                "inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all",
                selected ? "border-primary bg-primary text-primary-ink shadow-[0_4px_0_0_var(--primary-strong)]" : "border-line bg-card text-ink-muted shadow-[0_4px_0_0_var(--line)] hover:bg-card-soft hover:text-ink",
              )}
            >
              <span aria-hidden>{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={tab.id !== active.id} className="mt-3 space-y-8">
          {tab.content}
        </div>
      ))}
    </div>
  );
}
