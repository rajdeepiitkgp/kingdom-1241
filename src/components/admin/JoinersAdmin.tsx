// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import { toUtcInputValue } from "@/lib/admin/forms";
import { DateTimeField } from "./DateTimeField";
import { MarkdownEditor } from "@/components/admin/MarkdownEditor";
import clsx from "clsx";
import { BadgeCheck } from "lucide-react";
import Image from "next/image";
import { useActionState, useState } from "react";
import { useConfirmedSubmit } from "@/components/admin/ConfirmDialog";
import { useSubmitInTransition } from "@/components/ui/useSubmitInTransition";
import { type ActionState, IDLE_STATE } from "@/lib/admin/action-state";
import { removeAllJoinerAnswers, removeJoinerAnswer, saveJoinerSurvey } from "@/lib/admin/joiners-actions";
import type { TroopType } from "@/lib/data/types";
import { type HourSlot, hourRuns, matchesFilter, MAX_SURVEY_HEROES, NOTICE_MAX, CANT_PLAY, cantPlay, NO_ALLIANCE_FILTER, NO_FILTER, slotLabel, type SurveyFilter, type SurveySettings, TG_LEVELS, type TgLevel, tgName, type Tier, TIER_NAME, TIERS, TROOP_TYPES, type Troops } from "@/lib/joiners/survey";
import { TROOP_ICONS } from "../kvk/HeroAvatar";
import { SubmitButton } from "./SubmitButton";
import { EmptyRow, Notice } from "./ui";

/** The client parts of the admin joiner-survey page: the survey's settings, and the answers with their filter. */

export interface CatalogueHero {
  id: string;
  name: string;
  iconUrl: string | null;
  troopType: TroopType;
}

const TROOP_NAME: Record<TroopType, string> = { infantry: "Infantry", cavalry: "Cavalry", archers: "Archers" };

/** The open switch and the heroes the survey asks about. Submits inside a transition, so the ticks stay as saved. */
export function SurveySettingsForm({ planId, settings, catalogue, locale }: { planId: string; settings: SurveySettings; catalogue: CatalogueHero[]; locale: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveJoinerSurvey, IDLE_STATE);
  const submit = useSubmitInTransition(formAction);
  const [count, setCount] = useState(settings.heroes.length);
  return (
    <form
      action={formAction}
      onSubmit={submit}
      className="space-y-5"
      onChange={(event) => setCount(new FormData(event.currentTarget).getAll("hero").length)}
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="plan" value={planId} />
      <label className="flex items-start gap-3 rounded-2xl bg-card-soft p-4" data-tour="joiners-admin-open">
        <input type="checkbox" name="open" defaultChecked={settings.open} className="mt-1 size-5 shrink-0 accent-(--primary)" />
        <span className="min-w-0">
          <span className="block font-extrabold text-ink">The survey is open</span>
          <span className="block text-sm text-ink-muted">Players with the battle plan unlocked can answer. It closes by itself when the battle ends; untick it to close it earlier. The answers stay.</span>
        </span>
      </label>
      <DateTimeField
        id="joiners-deadline"
        name="deadline"
        label="Answers until (UTC, optional)"
        defaultValue={toUtcInputValue(settings.deadline)}
        hint="After this moment the survey takes no more answers, so you can plan the battle groups from a list that no longer changes. Players see it on the survey with a countdown, in their own time. Leave it empty and the survey stays open until the battle ends."
        error={state.errors?.deadline}
        allowPast
        tour="joiners-admin-deadline"
      />
      <div className="flex min-w-0 flex-col gap-1.5" data-tour="joiners-admin-notice">
        <label htmlFor="joiners-notice" className="font-extrabold text-ink">
          Note to players
        </label>
        <p className="text-sm text-ink-muted">
          Shown on top of the survey, under the battle. For example: when the teams are announced, to put up a shield if you can&apos;t play, that every player is welcome whatever their power. Use the
          buttons for bold text, lists, a gold box (quote) or the red danger box. Write {"{{when}}"}, {"{{date}}"}, {"{{time}}"} or {"{{utc}}"} instead of “tomorrow” or a time, as in the battle plan: every player sees the battle time in their own words and time zone. Write it in English: it
          is translated into the other languages automatically after saving, and the language picker above opens one language for a correction. Leave it empty for no note.
        </p>
        <MarkdownEditor id="joiners-notice" name="notice" defaultValue={settings.notice} maxLength={NOTICE_MAX} className="min-h-32" dir="auto" locked />
        {state.errors?.notice && <p className="text-xs font-bold text-danger">{state.errors.notice}</p>}
      </div>
      <fieldset className="min-w-0 space-y-3" data-tour="joiners-admin-heroes">
        <legend className="font-extrabold text-ink">
          Joiner heroes to ask about{" "}
          <span className={clsx("chip ms-1", count > MAX_SURVEY_HEROES ? "bg-danger-soft text-danger" : "bg-card-soft text-ink-muted")}>
            {count} of at most {MAX_SURVEY_HEROES}
          </span>
        </legend>
        <p className="text-sm text-ink-muted">
          Tick the heroes the kingdom wants as rally joiners in this battle. Each player then ticks the ones they have at 4 stars or more with the top-right skill at level 5. Changing the list later keeps the answers already given
          for the heroes that stay.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {catalogue.map((hero) => (
            <label key={hero.id} className="flex min-w-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-line bg-card px-2.5 py-2 text-sm font-bold text-ink-muted has-checked:border-primary has-checked:bg-primary-soft has-checked:text-ink">
              <input type="checkbox" name="hero" value={hero.id} defaultChecked={settings.heroes.includes(hero.id)} className="size-4 shrink-0 accent-(--primary)" />
              {hero.iconUrl ? (
                // Already 128px: skip the optimiser (saves free-tier image transformations).
                <Image src={hero.iconUrl} alt="" width={32} height={32} unoptimized className="size-8 shrink-0 rounded-lg bg-card-soft object-cover" />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-card-soft" aria-hidden>
                  {TROOP_ICONS[hero.troopType]}
                </span>
              )}
              <span className="min-w-0 wrap-break-word">{hero.name}</span>
            </label>
          ))}
        </div>
        {state.errors?.heroes && <p className="text-xs font-bold text-danger">{state.errors.heroes}</p>}
      </fieldset>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3" data-tour="joiners-admin-save">
        <SubmitButton>Save</SubmitButton>
        <Notice state={state} />
      </div>
    </form>
  );
}

export interface AnswerRow {
  id: string;
  name: string;
  governorId: string;
  allianceTag: string | null;
  verified: boolean;
  power: string | null;
  hours: number[];
  troops: Troops;
  heroes: string[];
  autoHelp: boolean;
  /** Troops the player can send in one rally, written out; null when not answered. */
  march: string | null;
  /** The troops their rally holds, when they said they can lead one. */
  rally: string | null;
  note: string;
}

const selectClass = "input select-chevron";

/** The answers, narrowed by hour, troops and hero. The filter lives in the browser: nothing is read again. */
export function AnswerList({
  rows,
  slots,
  heroes,
  alliances,
  locale,
}: {
  rows: AnswerRow[];
  slots: HourSlot[];
  heroes: Array<{ id: string; name: string }>;
  /** The alliances that have answers, as the overview orders them (null = none). */
  alliances: Array<string | null>;
  locale: string;
}) {
  const [filter, setFilter] = useState<SurveyFilter>(NO_FILTER);
  const shown = rows.filter((row) => matchesFilter(row, filter));
  const filtered = filter !== NO_FILTER && JSON.stringify(filter) !== JSON.stringify(NO_FILTER);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" data-tour="joiners-admin-filter">
        <label className="flex min-w-0 flex-col gap-1 sm:col-span-2">
          <span className="label mb-0">Name</span>
          <input type="search" className="input" value={filter.name} onChange={(event) => setFilter({ ...filter, name: event.target.value })} placeholder="Part of a name" autoComplete="off" />
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Alliance</span>
          <select className={selectClass} value={filter.alliance ?? ""} onChange={(event) => setFilter({ ...filter, alliance: event.target.value || null })}>
            <option value="">Any alliance</option>
            {alliances.map((tag) => (
              <option key={tag ?? NO_ALLIANCE_FILTER} value={tag ?? NO_ALLIANCE_FILTER}>
                {tag === null ? "No alliance" : `[${tag}]`}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Available at</span>
          <select className={selectClass} value={filter.hour ?? ""} onChange={(event) => setFilter({ ...filter, hour: event.target.value === "" ? null : Number(event.target.value) })}>
            <option value="">Any hour</option>
            <option value={CANT_PLAY}>Can&apos;t play</option>
            {slots.map((slot) => (
              <option key={slot.start} value={slot.start}>
                {slotLabel(slot)} UTC
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Troop type</span>
          <select className={selectClass} value={filter.troop ?? ""} onChange={(event) => setFilter({ ...filter, troop: (event.target.value || null) as TroopType | null })}>
            <option value="">Any (their best)</option>
            {TROOP_TYPES.map((type) => (
              <option key={type} value={type}>
                {TROOP_NAME[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Tier at least</span>
          <select className={selectClass} value={filter.minTier} onChange={(event) => setFilter({ ...filter, minTier: event.target.value as Tier })}>
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier === "below" ? "Any tier" : TIER_NAME[tier]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Truegold at least</span>
          <select className={selectClass} value={filter.minTg} onChange={(event) => setFilter({ ...filter, minTg: Number(event.target.value) as TgLevel })}>
            {TG_LEVELS.map((tg) => (
              <option key={tg} value={tg}>
                {tg === 0 ? "Any level" : tgName(tg)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Has the hero ready</span>
          <select className={selectClass} value={filter.hero ?? ""} onChange={(event) => setFilter({ ...filter, hero: event.target.value || null })} disabled={heroes.length === 0}>
            <option value="">Any</option>
            {heroes.map((hero) => (
              <option key={hero.id} value={hero.id}>
                {hero.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="label mb-0">Alliance Auto-Help</span>
          <select className={selectClass} value={filter.autoHelp === null ? "" : filter.autoHelp ? "yes" : "no"} onChange={(event) => setFilter({ ...filter, autoHelp: event.target.value === "" ? null : event.target.value === "yes" })}>
            <option value="">Any</option>
            <option value="yes">Has it</option>
            <option value="no">Doesn&apos;t have it</option>
          </select>
        </label>
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-bold text-ink-muted" role="status">
        <span data-tour="joiners-admin-count">
          {shown.length} of {rows.length} {rows.length === 1 ? "player" : "players"}
        </span>
        {filtered && (
          <button type="button" className="btn-ghost btn-sm" onClick={() => setFilter(NO_FILTER)}>
            Show everyone
          </button>
        )}
      </p>
      {shown.length === 0 ? (
        <EmptyRow>{rows.length === 0 ? "No answers yet." : "Nobody matches this filter."}</EmptyRow>
      ) : (
        <ul className="divide-y divide-line" data-tour="joiners-admin-list">
          {shown.map((row) => (
            <Answer key={row.id} row={row} slots={slots} heroes={heroes} locale={locale} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Answer({ row, slots, heroes, locale }: { row: AnswerRow; slots: HourSlot[]; heroes: Array<{ id: string; name: string }>; locale: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(removeJoinerAnswer, IDLE_STATE);
  const { guard, element } = useConfirmedSubmit();
  const { whole, runs } = hourRuns(row.hours, slots);
  const ready = heroes.filter((hero) => row.heroes.includes(hero.id));
  const away = cantPlay(row);
  return (
    <li className="grid grid-cols-1 gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] lg:items-start" data-answer={row.governorId}>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-1.5 font-extrabold wrap-break-word text-ink">
          <span dir="auto">{row.name}</span>
          {row.verified && <BadgeCheck className="size-4 shrink-0 text-success" aria-label="Confirmed by MightPulse" />}
        </p>
        <p className="text-xs font-bold text-ink-faint">
          <span dir="ltr">{row.governorId}</span>
          {row.power && <> · {row.power} power</>}
        </p>
      </div>
      <p className="min-w-0 text-sm font-bold wrap-break-word text-ink">
        {away ? <span className="chip bg-danger-soft text-danger">Can&apos;t play</span> : whole ? "Whole battle" : runs.length > 0 ? `${runs.join(", ")} UTC` : <span className="text-ink-faint">No hour of this battle</span>}
      </p>
      <div className="min-w-0 space-y-1 text-sm">
        {!away && (
          <p className="flex flex-wrap gap-x-3 gap-y-1 font-bold text-ink">
            {TROOP_TYPES.map((type) => (
              <span key={type} className="whitespace-nowrap" title={TROOP_NAME[type]}>
                <span aria-hidden>{TROOP_ICONS[type]}</span> <span className="sr-only">{TROOP_NAME[type]}: </span>
                {TIER_NAME[row.troops[type].tier]} · {tgName(row.troops[type].tg)}
              </span>
            ))}
          </p>
        )}
        {!away && heroes.length > 0 && <p className="font-semibold wrap-break-word text-ink-muted">{ready.length > 0 ? `Heroes ready: ${ready.map((hero) => hero.name).join(", ")}` : "No listed hero ready"}</p>}
        {!away && <p className="font-semibold text-ink-muted">Alliance Auto-Help: {row.autoHelp ? "yes" : "no"}</p>}
        {!away && row.march && (
          <p className="font-semibold text-ink-muted">
            Troops per rally: <span dir="ltr">{row.march}</span>
          </p>
        )}
        {!away && row.rally && (
          <p className="font-semibold text-ink-muted">
            <span className="chip bg-gold-soft text-gold-ink">Can lead a rally</span> Rally capacity: <span dir="ltr">{row.rally}</span>
          </p>
        )}
        {row.note && (
          <p className="rounded-lg bg-card-soft px-2.5 py-1.5 font-semibold wrap-break-word whitespace-pre-line text-ink" dir="auto">
            {row.note}
          </p>
        )}
      </div>
      <form action={formAction} onSubmit={(event) => guard(event, `Remove the answer of ${row.name}?`, "Remove", "The player can answer again while the survey is open.")} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="id" value={row.id} />
        <button type="submit" className="btn-ghost btn-sm text-danger" disabled={pending}>
          {pending ? "Removing…" : "Remove"}
        </button>
        {state.status === "error" && <Notice state={state} />}
      </form>
      {element}
    </li>
  );
}

/** Administrators: empties the survey after a test. Two taps. */
export function ClearAnswers({ planId, count, locale }: { planId: string; count: number; locale: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(removeAllJoinerAnswers, IDLE_STATE);
  const [armed, setArmed] = useState(false);
  return (
    <form
      action={formAction}
      className="flex flex-wrap items-center gap-3"
      onSubmit={(event) => {
        if (armed) {
          setArmed(false);
          return;
        }
        event.preventDefault();
        setArmed(true);
        window.setTimeout(() => setArmed(false), 4000);
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="plan" value={planId} />
      <button type="submit" className={clsx("btn-ghost btn-sm text-danger", armed && "border-danger")} disabled={pending || count === 0} data-tour="joiners-admin-clear">
        {pending ? "Removing…" : armed ? `Tap again to remove all ${count}` : `Remove all ${count} answers`}
      </button>
      <Notice state={state} />
    </form>
  );
}
