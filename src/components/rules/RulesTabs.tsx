"use client";

import clsx from "clsx";
import { useRef, useSyncExternalStore } from "react";
import { SanitizedHtml } from "@/components/content/SanitizedHtml";
import type { Dictionary } from "@/lib/i18n/dictionary";

/** One topic in the visitor's language, with its rule bodies already sanitised on the server (see rules/page.tsx). */
export interface RulesTabTopic {
  id: string;
  slug: string;
  icon: string;
  title: string;
  rules: Array<{ id: string; title: string; html: string }>;
}

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const readHash = () => {
  const raw = window.location.hash.replace(/^#/, "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // a malformed escape such as "#%" must not break the page
  }
};
const readServerHash = () => "";

export function RulesTabs({ topics, dict }: { topics: RulesTabTopic[]; dict: Dictionary }) {
  // The address is the one source of the open tab: /rules#kvk opens the KvK tab, a click writes the hash, and a
  // `#topic` link followed later (from a text on the page, or typed) switches the tab again.
  const hashSlug = useSyncExternalStore(subscribeHash, readHash, readServerHash);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const active = topics.find((t) => t.slug === hashSlug) ?? topics[0];
  if (!active) {
    return <p className="card px-5 py-6 text-center font-semibold text-ink-muted">{dict["rules.noRules"]}</p>;
  }

  function select(slug: string) {
    window.history.replaceState(null, "", `#${slug}`);
    // replaceState fires no hashchange: tell the hash's readers (this component) ourselves.
    window.dispatchEvent(new Event("hashchange"));
    tabRefs.current[slug]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const index = topics.findIndex((t) => t.slug === active!.slug);
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const rtl = document.documentElement.dir === "rtl";
      const forward = (event.key === "ArrowRight") !== rtl;
      const nextIndex = (index + (forward ? 1 : -1) + topics.length) % topics.length;
      select(topics[nextIndex].slug);
      tabRefs.current[topics[nextIndex].slug]?.focus();
    }
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={dict["rules.title"]}
        onKeyDown={onKeyDown}
        className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 md:mx-0 md:flex-wrap md:px-0"
      >
        {topics.map((topic) => {
          const selected = topic.slug === active.slug;
          return (
            <button
              key={topic.id}
              ref={(el) => {
                tabRefs.current[topic.slug] = el;
              }}
              role="tab"
              id={`tab-${topic.slug}`}
              aria-selected={selected}
              aria-controls={`panel-${topic.slug}`}
              tabIndex={selected ? 0 : -1}
              type="button"
              onClick={() => select(topic.slug)}
              className={clsx(
                "inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all",
                selected
                  ? "border-primary bg-primary text-primary-ink shadow-[0_4px_0_0_var(--primary-strong)]"
                  : "border-line bg-card text-ink-muted shadow-[0_4px_0_0_var(--line)] hover:bg-card-soft hover:text-ink",
              )}
            >
              <span aria-hidden>{topic.icon}</span>
              <span dir="auto">{topic.title}</span>
            </button>
          );
        })}
      </div>

      <section
        role="tabpanel"
        id={`panel-${active.slug}`}
        aria-labelledby={`tab-${active.slug}`}
        className="mt-3"
      >
        <h2 className="sr-only">{active.title}</h2>
        {active.rules.length === 0 ? (
          <p className="card px-5 py-6 text-center font-semibold text-ink-muted">{dict["rules.noRules"]}</p>
        ) : (
          <ol className="grid grid-cols-1 gap-3">
            {active.rules.map((rule, index) => (
              <li key={rule.id} className="card flex gap-4 p-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold text-sm font-black text-on-gold shadow-[0_3px_0_0_var(--gold-strong)]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-extrabold text-ink" dir="auto">{rule.title}</h3>
                  <SanitizedHtml html={rule.html} className="mt-1.5 text-[0.98rem]" />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
