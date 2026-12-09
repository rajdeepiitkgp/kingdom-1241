"use client";

import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { stripLocale } from "@/lib/i18n/paths";
import { activeChildHref, isActivePath } from "./nav-items";
import { NavIcon } from "./NavIcon";
import type { NavLinkProps } from "./NavLink";

export interface NavMenuEntry {
  /** Full href including the locale prefix. */
  href: string;
  /** Path without locale, used for the active check. */
  section: string;
  label: string;
  hint: string;
  /** The heading the entry stands under, in the visitor's language; entries that follow each other with the same one share it. */
  group?: string;
}

/** The entries cut into runs that share a heading. */
export function menuGroups(entries: readonly NavMenuEntry[]): Array<{ heading: string | undefined; entries: NavMenuEntry[] }> {
  const groups: Array<{ heading: string | undefined; entries: NavMenuEntry[] }> = [];
  for (const entry of entries) {
    const last = groups[groups.length - 1];
    if (last && last.heading === entry.group) last.entries.push(entry);
    else groups.push({ heading: entry.group, entries: [entry] });
  }
  return groups;
}

type NavMenuProps = Omit<NavLinkProps, "href"> & { entries: NavMenuEntry[] };

/** Reads the pathname (client-only URL data) and renders the dropdown with its active state. */
export function ActiveNavMenu(props: NavMenuProps) {
  const path = stripLocale(usePathname());
  const current = activeChildHref(
    path,
    props.entries.map((e) => e.section),
  );
  return <NavMenuView {...props} active={isActivePath(path, props.section)} current={current} />;
}

/**
 * A nav entry that opens a small list of pages (the KvK pages, each with its
 * own password). A disclosure, not an ARIA menu: the button toggles a list of
 * ordinary links. Closes on a link click, Escape, a click outside or when
 * focus leaves it. Also the server-rendered Suspense fallback (closed, no
 * highlight).
 */
export function NavMenuView({
  icon,
  label,
  variant,
  entries,
  active,
  current = null,
}: NavMenuProps & { active: boolean; current?: string | null }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const desktop = variant === "desktop";
  const groups = menuGroups(entries);
  const grouped = groups.length > 1;
  const longest = groups.reduce((best, group, at) => (group.entries.length > groups[best].entries.length ? at : best), 0);
  const panel = open && (
    <div
      id={panelId}
      className={clsx(
        "z-50 rounded-3xl border border-line bg-card p-1.5 shadow-lift",
        // Desktop: under the pill, two columns when the list has headings. Phone and tablet: above the bottom bar, centred on it
        // (the bar is the containing block), scrolling inside when a small phone can't show the whole list.
        desktop ? clsx("absolute inset-s-0 top-full mt-2", grouped ? "grid w-xl grid-cols-2 content-start gap-x-1.5" : "w-72") : "absolute inset-x-3 bottom-full mx-auto mb-2 max-h-[calc(100dvh-9rem)] max-w-sm overflow-y-auto overscroll-contain",
      )}
    >
      {groups.map((group, at) => (
        // Laptop: the longest group fills the second column, the others stand under each other in the first.
        <div key={at} className={clsx(desktop && grouped && (at === longest ? "col-start-2 row-span-3 row-start-1" : "col-start-1"), at > 0 && !desktop && "mt-1 border-t border-line pt-1")}>
          {group.heading && <p className="px-3 pt-1.5 pb-0.5 text-[0.6875rem] font-black tracking-wider wrap-break-word text-ink-faint uppercase">{group.heading}</p>}
          <ul className="grid grid-cols-1 gap-0.5">
            {group.entries.map((entry) => {
              const here = entry.section === current;
              return (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    aria-current={here ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={clsx(
                      "flex items-center gap-3 rounded-2xl px-3 py-2 text-start transition-colors",
                      here ? "bg-primary-soft" : "hover:bg-card-soft",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className={clsx("block text-sm font-extrabold wrap-break-word", here ? "text-primary" : "text-ink")}>{entry.label}</span>
                      <span className="block text-xs font-semibold wrap-break-word text-ink-muted">{entry.hint}</span>
                    </span>
                    {here && <Check className="size-4 shrink-0 text-primary" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  const toggle = {
    ref: button,
    type: "button" as const,
    "aria-expanded": open,
    "aria-current": active ? ("true" as const) : undefined,
    "aria-controls": open ? panelId : undefined,
    onClick: () => setOpen((value) => !value),
  };

  return (
    <div
      ref={root}
      // Desktop: the panel hangs under this wrapper. Mobile: no position, so the panel sits on the bottom bar.
      className={clsx(desktop && "relative")}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      {desktop ? (
        <button
          {...toggle}
          title={label}
          className={clsx(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-extrabold break-keep transition-colors",
            active ? "bg-primary text-primary-ink shadow-[0_3px_0_0_var(--primary-strong)]" : "text-ink-muted hover:bg-primary-soft hover:text-ink",
          )}
        >
          <NavIcon icon={icon} className="size-4" />
          <span className="sr-only @min-[40.5rem]:not-sr-only">{label}</span>
          <ChevronDown className={clsx("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      ) : (
        <button
          {...toggle}
          className={clsx(
            "flex w-full min-w-0 flex-col items-center gap-1 px-0.5 pt-2.5 pb-2 text-[0.6875rem] leading-none font-extrabold transition-colors",
            active || open ? "text-primary" : "text-ink-faint hover:text-ink-muted",
          )}
        >
          <span className={clsx("flex h-8 w-full max-w-14 items-center justify-center rounded-full transition-colors", (active || open) && "bg-primary-soft")}>
            <NavIcon icon={icon} className="size-5" />
          </span>
          <span className="flex max-w-full items-center justify-center gap-0.5">
            <span className="line-clamp-2 min-w-0 text-center leading-tight wrap-break-word hyphens-auto">{label}</span>
            <ChevronDown className={clsx("size-3 shrink-0 transition-transform", !open && "rotate-180")} aria-hidden />
          </span>
        </button>
      )}
      {panel}
    </div>
  );
}
