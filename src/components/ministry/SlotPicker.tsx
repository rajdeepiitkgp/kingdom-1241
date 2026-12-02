// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { ChevronDown, ChevronUp, ListOrdered, X } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { deviceUses12Hours, localDayKey, localDayLabel, localSlotRange } from "@/lib/ministry/local-time";
import { pickBlocks, SLOT_MINUTES, slotLabel } from "@/lib/ministry/ministry";
import { formatUtcDate, localTimeZone, MINUTE } from "@/lib/time";

/**
 * The times a player can take an appointment on one buff day: one button per
 * half-hour (`pickBlocks`), on the visitor's own clock or in UTC.
 *
 * **The order of tapping is the order of preference.** The parent holds the
 * picked half-hours as a Set, which keeps the order they were added in: the
 * first is the time the player wants most. A boxed line above the buttons
 * says so and counts the times picked so far, each picked button shows its
 * number, and the list under the buttons (always open once two are picked)
 * moves a time up or down. The form posts them in that order.
 *
 * **"My time" is written the way the device writes times**: with AM and PM on
 * a twelve-hour device, on the 24-hour clock elsewhere (local-time.ts). The
 * player's page opens in "my time" (`startIn`): before the page runs in the
 * browser the buttons are drawn without their times, so no UTC time is shown
 * that changes a moment later. UTC is always 24-hour, like the game.
 *
 * After a day's deadline (`free`) the same buttons offer what is left: a
 * half-hour someone holds can't be picked. With bigger blocks each says how
 * many of its half-hours are still free.
 */

/** The picker's words: the player's page passes its language, the admin page English. */
export interface SlotPickerLabels {
  title: string;
  /** The one instruction, shown boxed: tap in the order you want them. */
  hint: string;
  /** The rest, in plain text under the title. */
  more: string;
  /** "Times picked: {n}". */
  picked: string;
  /** "Show all {count}": the order list beyond its first rows. */
  showAll: string;
  /** Folds the order list back to its first rows. */
  showFewer: string;
  utc: string;
  local: string;
  all: string;
  clear: string;
  /** "Your order": the heading of the list that re-ranks the picked times. */
  order: string;
  orderHint: string;
  up: string;
  down: string;
  remove: string;
}

type Zone = "utc" | "local";

/** The order list shows this many rows before "Show all": the top of the order is what decides, and "All day" makes 48. */
const ORDER_ROWS = 6;

export function SlotPicker({
  id,
  dayStart,
  picked,
  onChange,
  hydrated,
  error,
  labels,
  locale,
  tour,
  free,
  freeLabel,
  startIn = "utc",
}: {
  id: string;
  /** 00:00 UTC of the buff day, ms. */
  dayStart: number;
  /** The picked half-hours, most wanted first (a Set keeps the order they were added in). */
  picked: ReadonlySet<number>;
  onChange: (next: Set<number>) => void;
  /** The page runs in the browser: the visitor's own clock may be offered. */
  hydrated: boolean;
  error?: string | null;
  labels: SlotPickerLabels;
  locale: string;
  /** Its guided-tour marker. */
  tour?: string;
  /** After the deadline: the half-hours nobody holds. Only blocks with one of them can be picked. */
  free?: ReadonlySet<number>;
  /** "3 free", in the page's language. */
  freeLabel?: (count: number) => string;
  /** The clock the picker opens with: the visitor's own on the player's page, UTC for moderators. */
  startIn?: Zone;
}) {
  const [chosen, setChosen] = useState<Zone | null>(null);
  const [allShown, setAllShown] = useState(false);
  const blocks = pickBlocks();
  const hour12 = useMemo(() => hydrated && deviceUses12Hours(), [hydrated]);
  // A browser that can't write a time on the visitor's clock gets UTC alone, without the switch.
  const canLocal = useMemo(() => !hydrated || localSlotRange(dayStart, 0, 1, locale, hour12) !== null, [hydrated, dayStart, locale, hour12]);
  const zone: Zone = canLocal ? (chosen ?? startIn) : "utc";
  const local = hydrated && zone === "local";
  // Until the page runs in the browser the visitor's clock isn't known: the times stay blank instead of showing UTC first.
  const blank = !hydrated && zone === "local";
  const zoneName = useMemo(() => (hydrated ? localTimeZone() : ""), [hydrated]);
  const ranked = [...picked];
  const rank = new Map(ranked.map((slot, index) => [slot, index + 1]));
  const label = (first: number, length: number) => (local ? localSlotRange(dayStart, first, length, locale, hour12) : null) ?? slotLabel(first, length);
  const startOf = (slot: number) => dayStart + slot * SLOT_MINUTES * MINUTE;

  const toggle = (slots: readonly number[]) => {
    const next = new Set(picked);
    const on = slots.every((slot) => next.has(slot));
    for (const slot of slots) {
      if (on) next.delete(slot);
      else next.add(slot);
    }
    onChange(next);
  };
  const move = (index: number, by: -1 | 1) => {
    const target = index + by;
    if (target < 0 || target >= ranked.length) return;
    const next = [...ranked];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(new Set(next));
  };

  return (
    <div className="space-y-3" data-tour={tour}>
      <div>
        <h4 id={`${id}-title`} className="text-base font-extrabold text-ink">
          {labels.title}
        </h4>
        <p className="text-sm font-semibold text-ink-muted">{labels.more}</p>
      </div>
      {/* The one thing a player has to know before tapping, where it can't be missed, with how many times are picked so far. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-gold-soft px-3 py-2.5 text-gold-ink" data-tour={tour ? `${tour}-rule` : undefined}>
        <ListOrdered className="size-5 shrink-0" aria-hidden />
        <p className="min-w-48 flex-1 text-sm font-extrabold wrap-break-word">{labels.hint}</p>
        <p className="flex items-center gap-1.5 text-sm font-extrabold whitespace-nowrap" aria-live="polite" data-picked={ranked.length}>
          {labels.picked.replace("{n}", String(ranked.length))}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        {hydrated && canLocal && (
          <div className="flex rounded-xl bg-card-soft p-1" role="group" aria-label={labels.title}>
            {(["local", "utc"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={zone === option}
                onClick={() => setChosen(option)}
                className={clsx("rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors", zone === option ? "bg-card text-ink shadow-sm" : "text-ink-muted hover:text-ink")}
              >
                {option === "utc" ? (
                  labels.utc
                ) : (
                  // The zone's name belongs to "My time", so it sits inside that button, not next to UTC.
                  <>
                    {labels.local}
                    <span className="ms-1.5 font-semibold wrap-break-word opacity-80" dir="ltr">
                      {zoneName}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        )}
        <span className="ms-auto flex flex-wrap gap-x-2 gap-y-3">
          {!free && (
            // What was picked keeps its place in the order; the rest of the day follows in clock order.
            <button type="button" className="btn-ghost btn-sm" onClick={() => onChange(new Set([...picked, ...blocks.flat()]))}>
              {labels.all}
            </button>
          )}
          <button type="button" className="btn-ghost btn-sm" onClick={() => onChange(new Set())} disabled={picked.size === 0}>
            {labels.clear}
          </button>
        </span>
      </div>
      <div
        className={clsx("grid gap-2", blocks.length <= 24 ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : local && hour12 ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4" : "grid-cols-3 sm:grid-cols-4 md:grid-cols-6")}
        role="group"
        aria-labelledby={`${id}-title`}
      >
        {blocks.map((slots, index) => {
          const left = free ? slots.filter((slot) => free.has(slot)).length : slots.length;
          const on = left > 0 && slots.every((slot) => picked.has(slot));
          const number = rank.get(slots[0]);
          // On the visitor's clock a UTC day runs over their midnight: each of their days gets its own heading.
          const newDay = local && (index === 0 || localDayKey(startOf(slots[0])) !== localDayKey(startOf(blocks[index - 1][0])));
          return (
            <Fragment key={slots[0]}>
              {newDay && <p className="col-span-full pt-1 text-xs font-extrabold tracking-wide text-ink-faint uppercase">{localDayLabel(startOf(slots[0]), locale)}</p>}
              {/* In UTC the day gets the same kind of heading, with the clock's name: once above the buttons, not on each of the 48. */}
              {!local && !blank && index === 0 && (
                <p className="col-span-full pt-1 text-xs font-extrabold tracking-wide text-ink-faint uppercase" data-clock="utc">
                  {formatUtcDate(new Date(dayStart), locale)} · {labels.utc}
                </p>
              )}
              <button
                type="button"
                aria-pressed={on}
                disabled={left === 0 || blank}
                data-free={free ? left : undefined}
                data-slot={slots[0]}
                onClick={() => toggle(slots)}
                className={clsx(
                  "relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1.5 py-2 text-sm font-extrabold tabular transition-colors",
                  left === 0
                    ? "border-line bg-card-soft text-ink-faint line-through decoration-1"
                    : on
                      ? "border-primary bg-primary-soft text-primary-strong"
                      : "border-line bg-card text-ink-muted hover:border-primary/50 hover:text-ink",
                )}
              >
                {on && number !== undefined && (
                  <span className="absolute -inset-s-2 -top-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs/none font-extrabold text-primary-ink shadow-sm ring-2 ring-card" data-rank={number}>
                    {number}
                  </span>
                )}
                <span dir="ltr" className={clsx("text-center wrap-break-word", blank && "invisible")}>
                  {label(slots[0], slots.length)}
                </span>
                {free && freeLabel && slots.length > 1 && left > 0 && <span className={clsx("text-xs font-bold", on ? "text-primary-strong" : "text-success")}>{freeLabel(left)}</span>}
              </button>
            </Fragment>
          );
        })}
      </div>
      {/* Always in sight once two times are picked: the order is the point, and the arrows are how it is put right. */}
      {ranked.length > 1 && (
        <div className="space-y-2 rounded-xl border border-line bg-card-soft p-3" data-tour={tour ? `${tour}-order` : undefined}>
          <div>
            <h5 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-extrabold text-ink">
              {labels.order}
              {/* Which clock the list is on: the same one as the buttons above. */}
              <span className="chip bg-card text-ink-muted" data-zone={zone}>
                {local ? (
                  <>
                    {labels.local} <span dir="ltr">{zoneName}</span>
                  </>
                ) : (
                  labels.utc
                )}
              </span>
            </h5>
            <p className="text-xs font-semibold text-ink-muted">{labels.orderHint}</p>
          </div>
          <ol className="space-y-1.5">
            {(allShown ? ranked : ranked.slice(0, ORDER_ROWS)).map((slot, index) => (
              <li key={slot} className="flex items-center gap-2 rounded-lg bg-card px-2 py-1">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs/none font-extrabold text-primary-ink">{index + 1}</span>
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-sm font-bold wrap-break-word text-ink tabular" dir="ltr">
                  {/* The date is its own piece: on a phone it goes onto the line above the time instead of breaking the time in two. */}
                  {local && <span className="text-xs font-semibold whitespace-nowrap text-ink-muted">{localDayLabel(startOf(slot), locale)}</span>}
                  {/* With room to spare, and where the player checks: AM or PM on both ends. */}
                  <span className="whitespace-nowrap">
                    {(local ? localSlotRange(dayStart, slot, 1, locale, hour12, undefined, true) : null) ?? slotLabel(slot, 1)}
                    {!local && ` ${labels.utc}`}
                  </span>
                </span>
                <button type="button" className="btn-ghost btn-sm px-2" onClick={() => move(index, -1)} disabled={index === 0} aria-label={labels.up} title={labels.up}>
                  <ChevronUp className="size-4" aria-hidden />
                </button>
                <button type="button" className="btn-ghost btn-sm px-2" onClick={() => move(index, 1)} disabled={index === ranked.length - 1} aria-label={labels.down} title={labels.down}>
                  <ChevronDown className="size-4" aria-hidden />
                </button>
                <button type="button" className="btn-ghost btn-sm px-2 text-danger" onClick={() => toggle([slot])} aria-label={labels.remove} title={labels.remove}>
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ol>
          {ranked.length > ORDER_ROWS && (
            <button type="button" className="btn-ghost btn-sm" onClick={() => setAllShown((shown) => !shown)} aria-expanded={allShown}>
              {allShown ? labels.showFewer : labels.showAll.replace("{count}", String(ranked.length))}
            </button>
          )}
        </div>
      )}
      {error && (
        <p className="text-xs font-bold text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
