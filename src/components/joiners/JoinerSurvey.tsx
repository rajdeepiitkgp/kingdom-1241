// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { BadgeCheck, Check, CircleCheck, Flag, HeartHandshake, LoaderCircle, Plus, Send, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import type { TroopType } from "@/lib/data/types";
import { format, type Dictionary } from "@/lib/i18n/dictionary";
import { emphasisParts } from "@/lib/i18n/emphasis";
import { lookupJoinerGovernor, myJoinerAnswers, submitJoinerAnswer, type LookupState, type MyAnswer, type SubmitState } from "@/lib/joiners/actions";
import { FIELD, type JoinerErrorCode, troopError } from "@/lib/joiners/form";
import { troopsText } from "@/lib/joiners/groups";
import { type BattleHours, hourRuns, type HourSlot, MARCH_BUFFS, marchWithBuff, NOTE_MAX, slotLabel, TG_LEVELS, type TgLevel, type Tier, TIERS, TROOP_TYPES } from "@/lib/joiners/survey";
import { GAME_NAME_MAX } from "@/lib/retro/config";
import { isGovernorId, NO_ALLIANCE, normalizeGovernorId } from "@/lib/retro/form";
import { formatLocalTime, MINUTE } from "@/lib/time";
import { HeroPortrait, TROOP_ICONS } from "../kvk/HeroAvatar";
import { useDeviceKey } from "../ministry/device-key";
import { formatDuration } from "../time/DurationLabel";
import { useNow } from "../time/useNow";
import { GOVERNOR_ID_PATTERN } from "@/lib/retro/governor-pattern";

/**
 * The joiner survey as a player sees it: this browser's answers (changed or
 * withdrawn here while the survey is open) and the form, one answer per
 * Governor ID. The picks are real radio buttons and tick boxes, so the form is
 * read through FormData and works with a keyboard and a screen reader.
 */

export interface HeroView {
  id: string;
  name: string;
  iconUrl: string | null;
  troopType: TroopType;
}

interface Common {
  planId: string;
  hours: BattleHours;
  heroes: HeroView[];
  alliances: Array<{ tag: string; name: string }>;
  kingdom: number;
  lookupEnabled: boolean;
  dict: Dictionary;
  locale: string;
}

const IDLE: SubmitState = { status: "idle" };

const TROOP_KEYS = { infantry: "joiners.troop.infantry", cavalry: "joiners.troop.cavalry", archers: "joiners.troop.archers" } as const;
const tierLabel = (tier: Tier, dict: Dictionary): string => (tier === "below" ? dict["joiners.tier.below"] : tier.toUpperCase());
const tgLabel = (tg: TgLevel, dict: Dictionary): string => (tg === 0 ? dict["joiners.tg.below"] : `TG${tg}`);

/** A pick drawn as a pill: the real input sits inside, so the label's look follows its state. */
/** The level of the top-right skill the survey asks about. */
const SKILL_LEVEL = 5;

const PILL_BASE =
  "relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-line bg-card px-3 py-2 text-center text-sm font-extrabold text-ink-muted transition-colors select-none has-checked:text-ink has-focus-visible:ring-2 has-focus-visible:ring-primary";
const PILL = `${PILL_BASE} hover:border-primary/50 has-checked:border-primary has-checked:bg-primary-soft`;

/** The battle plan's troop colours (TroopRatioBar): a tinted card per troop type, its bar on top and its picks in the same colour. */
const TROOP_CARD: Record<TroopType, string> = {
  infantry: "bg-sky-400/10 ring-sky-400/40 dark:bg-sky-400/15",
  cavalry: "bg-amber-400/10 ring-amber-400/40 dark:bg-amber-400/15",
  archers: "bg-emerald-400/10 ring-emerald-400/40 dark:bg-emerald-400/15",
};
const TROOP_BAR: Record<TroopType, string> = { infantry: "bg-sky-400", cavalry: "bg-amber-400", archers: "bg-emerald-400" };
const TROOP_PILL: Record<TroopType, string> = {
  infantry: `${PILL_BASE} hover:border-sky-400/60 has-checked:border-sky-400 has-checked:bg-sky-400/25`,
  cavalry: `${PILL_BASE} hover:border-amber-400/60 has-checked:border-amber-400 has-checked:bg-amber-400/25`,
  archers: `${PILL_BASE} hover:border-emerald-400/60 has-checked:border-emerald-400 has-checked:bg-emerald-400/25`,
};

export function JoinerSurvey(props: Common) {
  const { dict } = props;
  const deviceKey = useDeviceKey();
  const [mine, setMine] = useState<MyAnswer[] | null>(null);
  // An answer is final once sent (a moderator removes it so the player can answer again): the form only opens for a new account.
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [, startLoad] = useTransition();
  useEffect(() => {
    if (!deviceKey) return;
    startLoad(async () => {
      const rows = await myJoinerAnswers(deviceKey);
      setMine(rows);
    });
  }, [deviceKey]);

  const entries = mine ?? [];
  const showForm = adding || (mine !== null && entries.length === 0);

  return (
    <div className="space-y-6">
      {entries.length > 0 && (
        <section className="card space-y-4 p-5" data-tour="joiners-mine">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["joiners.mine.title"]}</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["joiners.mine.hint"]}</p>
          </div>
          {saved && (
            <p className="flex items-start gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm font-bold text-success" role="status">
              <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span dir="auto">{format(dict["joiners.saved"], { name: saved })}</span>
            </p>
          )}
          <ul className="divide-y divide-line">
            {entries.map((row) => (
              <MineRow key={row.governorId} row={row} {...props} />
            ))}
          </ul>
          {!adding && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setSaved(null);
                setAdding(true);
              }}
            >
              <Plus className="size-4" aria-hidden />
              <span>{dict["joiners.mine.another"]}</span>
            </button>
          )}
        </section>
      )}

      {showForm && deviceKey && (
        <SurveyForm
          {...props}
          deviceKey={deviceKey}
          onCancel={entries.length > 0 ? () => setAdding(false) : undefined}
          onSaved={(rows, name) => {
            setMine(rows);
            setSaved(name);
            setAdding(false);
          }}
        />
      )}
      {mine === null && <div className="card h-40 animate-pulse bg-card-soft" aria-hidden />}
    </div>
  );
}

/** "12:00–14:00, 16:00–17:00 UTC", or "The whole battle". */
function hoursLine(hours: readonly number[], slots: readonly HourSlot[], dict: Dictionary): string {
  const { whole, runs } = hourRuns(hours, slots);
  return whole ? dict["joiners.hours.all"] : `${runs.join(", ")} UTC`;
}

function MineRow({ row, hours, heroes, dict }: Common & { row: MyAnswer }) {
  const ready = heroes.filter((hero) => row.heroes.includes(hero.id));
  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-base font-extrabold wrap-break-word text-ink" dir="auto">
          {row.allianceTag ? `[${row.allianceTag}] ` : ""}
          {row.gameName}
        </span>
        {row.verified && <BadgeCheck className="size-4 shrink-0 text-success" aria-hidden />}
        <span className="chip bg-card-soft text-ink-muted" dir="ltr">
          {row.governorId}
        </span>
      </p>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-bold text-ink-faint">{dict["joiners.mine.hours"]}</dt>
          <dd className="font-extrabold wrap-break-word text-ink" dir="auto">
            {row.away ? dict["joiners.mine.away"] : hoursLine(row.hours, hours.slots, dict)}
          </dd>
        </div>
        {!row.away && (
          <div className="min-w-0">
            <dt className="font-bold text-ink-faint">{dict["joiners.troops.title"]}</dt>
            <dd className="font-extrabold text-ink">
              {TROOP_TYPES.map((type) => (
                <span key={type} className="block wrap-break-word">
                  <span aria-hidden>{TROOP_ICONS[type]} </span>
                  {dict[TROOP_KEYS[type]]}: {tierLabel(row.troops[type].tier, dict)} · {tgLabel(row.troops[type].tg, dict)}
                </span>
              ))}
            </dd>
          </div>
        )}
        {!row.away && heroes.length > 0 && (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-bold text-ink-faint">{dict["joiners.mine.heroes"]}</dt>
            <dd className="font-extrabold wrap-break-word text-ink" dir="auto">
              {ready.length > 0 ? ready.map((hero) => hero.name).join(", ") : dict["joiners.mine.noHeroes"]}
            </dd>
          </div>
        )}
        {!row.away && (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-bold text-ink-faint">{dict["joiners.autoHelp.title"]}</dt>
            <dd className="font-extrabold wrap-break-word text-ink">{dict[row.autoHelp ? "joiners.autoHelp.yes" : "joiners.autoHelp.no"]}</dd>
          </div>
        )}
        {!row.away && row.rallyCapacity !== null && (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-bold text-ink-faint">{dict["joiners.lead.mine"]}</dt>
            <dd className="font-extrabold text-ink tabular" dir="ltr">
              {troopsText(row.rallyCapacity)}
            </dd>
          </div>
        )}
        {!row.away && row.marchCapacity !== null && (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-bold text-ink-faint">{dict["joiners.march.title"]}</dt>
            <dd className="font-extrabold text-ink tabular" dir="ltr">
              {troopsText(row.marchCapacity)}
              {row.marchBuff > 0 && ` +${row.marchBuff}% = ${troopsText(marchWithBuff(row.marchCapacity, row.marchBuff) ?? row.marchCapacity)}`}
            </dd>
          </div>
        )}
        {row.note && (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-bold text-ink-faint">{dict["joiners.note.title"]}</dt>
            <dd className="font-semibold wrap-break-word whitespace-pre-line text-ink" dir="auto">
              {row.note}
            </dd>
          </div>
        )}
      </dl>
    </li>
  );
}

function SurveyForm({
  planId,
  hours,
  heroes,
  alliances,
  kingdom,
  lookupEnabled,
  dict,
  locale,
  deviceKey,
  onCancel,
  onSaved,
}: Common & {
  deviceKey: string;
  onCancel?: () => void;
  onSaved: (rows: MyAnswer[], name: string) => void;
}) {
  const [state, setState] = useState<SubmitState>(IDLE);
  const [pending, startSubmit] = useTransition();
  // A sent answer can't be changed by the player, so sending asks first: a popup with what it means and Yes or Cancel.
  // Where the browser has no `<dialog>` with `showModal`, the warning shows above the button and a second tap sends.
  const dialog = useRef<HTMLDialogElement>(null);
  const waitingData = useRef<FormData | null>(null);
  const [armed, setArmed] = useState(false);
  const closeDialog = () => {
    try {
      dialog.current?.close();
    } catch {
      // Nothing to close.
    }
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // An answer that still lacks its hours, heroes, Auto-Help pick or troops per rally goes straight to the server's messages: the question comes with a whole answer.
    const troopsPicked = TROOP_TYPES.every((type) => data.get(FIELD.tier(type)) !== null && data.get(FIELD.tg(type)) !== null);
    const heroesAnswered = heroes.length === 0 || data.get(FIELD.noHeroes) === "on" || data.getAll(FIELD.heroes).length > 0;
    const whole = data.get(FIELD.away) === "on" || (data.getAll(FIELD.hours).length > 0 && troopsPicked && heroesAnswered && data.get(FIELD.autoHelp) !== null && String(data.get(FIELD.march) ?? "").trim() !== "" && (data.get(FIELD.lead) !== "on" || String(data.get(FIELD.rally) ?? "").trim() !== ""));
    if (armed || !whole) return send(data);
    const element = dialog.current;
    if (element && typeof element.showModal === "function") {
      try {
        waitingData.current = data;
        element.showModal();
        return;
      } catch {
        // Falls through to the warning above the button.
      }
    }
    setArmed(true);
  };
  const confirmSend = () => {
    const data = waitingData.current;
    waitingData.current = null;
    closeDialog();
    if (data) send(data);
  };
  // The fields changed since the last send: their messages are no longer shown.
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const touch = (...keys: string[]) => setTouched((previous) => (keys.every((key) => previous.has(key)) ? previous : new Set([...previous, ...keys])));
  const touchField = (event: React.FormEvent<HTMLFormElement>) => {
    const name = (event.target as { name?: string }).name ?? "";
    if (name === FIELD.away) touch(FIELD.hours, FIELD.heroes, FIELD.autoHelp, FIELD.march, FIELD.rally, ...TROOP_TYPES.map(troopError));
    else if (name === FIELD.lead) touch(FIELD.rally);
    else if (name === FIELD.noHeroes) touch(FIELD.heroes);
    else if (name.startsWith("tier.") || name.startsWith("tg.")) touch(troopError(name.slice(name.indexOf(".") + 1) as TroopType));
    else if (name) touch(name);
  };
  const send = (data: FormData) => {
    setArmed(false);
    setTouched(new Set());
    startSubmit(async () => {
      const result = await submitJoinerAnswer(IDLE, data);
      setState(result);
      if (result.status === "ok") onSaved(result.mine ?? [], String(data.get(FIELD.gameName) ?? ""));
    });
  };

  // Governor ID check while typing, as on the feedback form: silent when MightPulse can't answer, retried when it is still fetching.
  const [lookup, setLookup] = useState<LookupState>({ status: "idle" });
  const currentId = useRef("");
  const [gameName, setGameName] = useState("");
  const knownAlliance = (tag: string | null | undefined) => (tag && alliances.some((a) => a.tag === tag) ? tag : null);
  const [alliance, setAlliance] = useState("");
  const [checking, startLookup] = useTransition();
  const check = (raw: string, attempt = 0) => {
    const id = normalizeGovernorId(raw);
    if (!lookupEnabled || !isGovernorId(id)) return;
    if (attempt === 0 && id === currentId.current) return;
    currentId.current = id;
    startLookup(async () => {
      const result = await lookupJoinerGovernor(id);
      if (currentId.current !== id) return;
      setLookup(result);
      if (result.status === "found") {
        setGameName(result.name ?? "");
        const known = knownAlliance(result.allianceTag);
        if (known) setAlliance(known);
      }
      if (result.status === "skipped" && result.retry && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        if (currentId.current === id) check(id, attempt + 1);
      }
    });
  };
  const found = lookup.status === "found";
  // A confirmed name can't be retyped; the alliance stays open when MightPulse names one the site doesn't list.
  const nameLocked = found;
  const allianceLocked = found && knownAlliance(lookup.allianceTag) !== null;

  // The hours are held here so "The whole battle" can tick them all; everything else is read from the inputs.
  const [picked, setPicked] = useState<ReadonlySet<number>>(() => new Set());
  const whole = hours.slots.length > 0 && hours.slots.every((slot) => picked.has(slot.start));
  // "I can't play in this battle": the hours, troops and heroes aren't asked then.
  const [away, setAway] = useState(false);
  const [lead, setLead] = useState(false);
  // The heroes are held here too: "None of these" and a hero can't both be ticked.
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  const [noHeroes, setNoHeroes] = useState(false);
  const toggleHero = (id: string) => {
    setNoHeroes(false);
    setReady((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };
  const toggle = (start: number) =>
    setPicked((previous) => {
      const next = new Set(previous);
      if (!next.delete(start)) next.add(start);
      return next;
    });
  const [noteLength, setNoteLength] = useState(0);

  const now = useNow(1000);
  const waitMs = state.status === "throttled" && state.retryAt && now ? Math.max(0, state.retryAt - now.getTime()) : 0;
  const waiting = state.status === "throttled" && (now === null || waitMs > 0);
  // The same hour on the visitor's clock, once the page runs in the browser (the server doesn't know their zone).
  const localRange = (slot: HourSlot): string | null => {
    if (!now || hours.day === null) return null;
    try {
      return `${formatLocalTime(new Date(hours.day + slot.start * MINUTE), locale)}–${formatLocalTime(new Date(hours.day + slot.end * MINUTE), locale)}`;
    } catch {
      return null;
    }
  };

  // A field's message leaves as soon as the player touches that field again (the next send checks it anew).
  const errors = state.status === "invalid" ? Object.fromEntries(Object.entries(state.errors ?? {}).filter(([key]) => !touched.has(key))) : {};
  const errorText = (code: JoinerErrorCode | undefined, max?: number): string | null => {
    if (!code) return null;
    if (code === "tooLong") return format(dict["retro.error.tooLong"], { max: max ?? NOTE_MAX });
    return dict[`retro.error.${code}`];
  };
  const governorError = state.status === "unknownGovernor" || lookup.status === "unknown" ? format(dict["retro.lookup.unknown"], { kingdom }) : errorText(errors[FIELD.governorId]);
  const notice =
    state.status === "invalid"
      ? Object.keys(errors).length > 0
        ? dict["retro.error.fix"]
        : null
      : state.status === "taken"
        ? dict["joiners.error.taken"]
        : state.status === "closed"
          ? dict["joiners.closed"]
          : state.status === "full"
            ? dict["joiners.error.full"]
            : state.status === "unknownGovernor"
              ? format(dict["retro.lookup.unknown"], { kingdom })
              : waiting
                ? format(dict["retro.error.throttled"], { time: now ? formatDuration(waitMs, dict, true) : "…" })
                : state.status === "unavailable"
                  ? dict["retro.error.unavailable"]
                  : null;

  return (
    <form onSubmit={submit} onChange={touchField} className="space-y-6">
      <input type="hidden" name={FIELD.planId} value={planId} />
      <input type="hidden" name={FIELD.locale} value={locale} />
      <input type="hidden" name={FIELD.deviceKey} value={deviceKey} />
      {found && lookup.token && <input type="hidden" name={FIELD.token} value={lookup.token} />}
      {/* Honeypot: people never see it, bots fill it. */}
      <div className="hidden" aria-hidden>
        <label>
          Website <input type="text" name={FIELD.honeypot} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <section className="card space-y-4 p-5" data-tour="joiners-you">
        <h2 className="text-lg font-extrabold text-ink">{dict["joiners.you"]}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
            <label htmlFor="joiners-governor" className="label mb-0">
              {dict["retro.governorId"]} <span className="chip ms-1 bg-gold-soft text-gold-ink">{dict["retro.required"]}</span>
            </label>
            <div className="relative">
              <input
                id="joiners-governor"
                name={FIELD.governorId}
                className={clsx("input pe-12", governorError && "border-danger")}
                inputMode="numeric"
                autoComplete="off"
                pattern={GOVERNOR_ID_PATTERN}
                required
                maxLength={20}
                dir="ltr"
                onBlur={(event) => check(event.target.value)}
                onChange={(event) => {
                  if (normalizeGovernorId(event.target.value) !== currentId.current) {
                    currentId.current = "";
                    // The name and alliance MightPulse gave belong to the ID that was just changed: they leave with it.
                    if (lookup.status === "found") {
                      setGameName("");
                      setAlliance("");
                    }
                    setLookup({ status: "idle" });
                  }
                }}
                aria-invalid={governorError ? true : undefined}
                aria-describedby={governorError ? "joiners-governor-error" : "joiners-governor-hint"}
              />
              {checking && <LoaderCircle className="absolute inset-y-0 inset-e-4 my-auto size-5 animate-spin text-ink-faint" aria-hidden />}
              {found && !checking && <BadgeCheck className="absolute inset-y-0 inset-e-4 my-auto size-5 text-success" aria-hidden />}
            </div>
            {governorError ? (
              <p id="joiners-governor-error" className="text-xs font-bold text-danger" role="alert">
                {governorError}
              </p>
            ) : found ? (
              <p className="text-xs font-bold text-success" role="status">
                {format(dict["retro.lookup.found"], { name: lookup.name ?? "" })}
              </p>
            ) : checking ? (
              <p className="text-xs font-semibold text-ink-faint" role="status">
                {dict["retro.lookup.checking"]}
              </p>
            ) : (
              <p id="joiners-governor-hint" className="text-xs font-semibold text-ink-faint">
                {dict["retro.governorId.hint"]}
              </p>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="joiners-name" className="label mb-0">
              {dict["retro.name"]}
            </label>
            <input
              id="joiners-name"
              name={FIELD.gameName}
              className={clsx("input", errors[FIELD.gameName] && "border-danger", nameLocked && "text-ink-muted")}
              value={gameName}
              onChange={(event) => setGameName(event.target.value)}
              readOnly={nameLocked}
              required={!nameLocked}
              maxLength={GAME_NAME_MAX}
              autoComplete="nickname"
              dir="auto"
              aria-invalid={errors[FIELD.gameName] ? true : undefined}
            />
            {errorText(errors[FIELD.gameName], GAME_NAME_MAX) && <p className="text-xs font-bold text-danger">{errorText(errors[FIELD.gameName], GAME_NAME_MAX)}</p>}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="joiners-alliance" className="label mb-0">
              {dict["retro.alliance"]}
            </label>
            <select
              id="joiners-alliance"
              name={FIELD.alliance}
              className={clsx("input select-chevron", errors[FIELD.alliance] && "border-danger", allianceLocked && "pointer-events-none text-ink-muted")}
              value={alliance}
              onChange={(event) => setAlliance(event.target.value)}
              required
              tabIndex={allianceLocked ? -1 : undefined}
              aria-readonly={allianceLocked || undefined}
              aria-invalid={errors[FIELD.alliance] ? true : undefined}
            >
              <option value="" disabled>
                {dict["retro.alliance.choose"]}
              </option>
              {alliances.map((a) => (
                <option key={a.tag} value={a.tag}>
                  [{a.tag}] {a.name}
                </option>
              ))}
              <option value={NO_ALLIANCE}>{dict["retro.alliance.none"]}</option>
            </select>
            {errorText(errors[FIELD.alliance]) && <p className="text-xs font-bold text-danger">{errorText(errors[FIELD.alliance])}</p>}
          </div>
        </div>
      </section>

      <section className={clsx("card space-y-4 p-5", errors[FIELD.hours] && "border-2 border-danger")} data-tour="joiners-hours" aria-labelledby="joiners-hours-title">
        <div>
          <h2 id="joiners-hours-title" className="text-lg font-extrabold text-ink">
            {dict["joiners.hours.title"]}
          </h2>
          <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["joiners.hours.hint"]}</p>
        </div>
        {!away && (
          <>
            <button type="button" className={clsx("btn-ghost btn-sm", whole && "border-primary text-ink")} aria-pressed={whole} onClick={() => {
                touch(FIELD.hours);
                setPicked(whole ? new Set() : new Set(hours.slots.map((slot) => slot.start)));
              }}>
              {whole && <Check className="size-4" aria-hidden />}
              <span>{dict["joiners.hours.all"]}</span>
            </button>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {hours.slots.map((slot) => {
                const local = localRange(slot);
                return (
                  <label key={slot.start} className={clsx(PILL, "flex-col gap-0.5")} data-hour={slot.start}>
                    <input type="checkbox" name={FIELD.hours} value={slot.start} className="sr-only" checked={picked.has(slot.start)} onChange={() => toggle(slot.start)} />
                    <span dir="ltr" className="tabular">
                      {slotLabel(slot)} UTC
                    </span>
                    {local && (
                      <span className="text-xs font-bold text-ink-faint">
                        {dict["joiners.hours.local"]}{" "}
                        <span dir="ltr" className="tabular">
                          {local}
                        </span>
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </>
        )}
        <label className={clsx(PILL_BASE, "justify-start gap-3 px-4 py-3 text-start hover:border-danger/50 has-checked:border-danger has-checked:bg-danger-soft")} data-tour="joiners-away">
          <input type="checkbox" name={FIELD.away} className="size-5 shrink-0 accent-(--danger)" checked={away} onChange={(event) => setAway(event.target.checked)} />
          <span className="min-w-0">
            <span className="block">{dict["joiners.away"]}</span>
            <span className="block text-xs font-semibold text-ink-muted">{dict["joiners.away.hint"]}</span>
          </span>
        </label>
        {away && (
          // Shown the moment it matters, in the player's language (the council's note on top is in one language only).
          <p className="flex items-start gap-2 rounded-2xl bg-gold-soft px-4 py-3 text-sm font-bold text-gold-ink" data-tour="joiners-shield">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{dict["joiners.away.shield"]}</span>
          </p>
        )}
        {errors[FIELD.hours] && (
          <p className="text-xs font-bold text-danger" role="alert">
            {dict["joiners.error.hours"]}
          </p>
        )}
      </section>

      {!away && (
        <section className="card space-y-4 p-5" data-tour="joiners-troops">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["joiners.troops.title"]}</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["joiners.troops.hint"]}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* The picks are hidden radio buttons, so they carry no `required`: the browser's own tooltip would point at an input nobody sees. A missing pick gets the card's message. */}
            {TROOP_TYPES.map((type) => {
              const error = errors[troopError(type)];
              return (
                <div
                  key={type}
                  className={clsx("relative min-w-0 space-y-3 overflow-hidden rounded-2xl p-4 pt-5", TROOP_CARD[type], error ? "ring-2 ring-danger" : "ring-1")}
                  data-troop={type}
                >
                  <span className={clsx("absolute inset-x-0 top-0 h-1.5", TROOP_BAR[type])} aria-hidden />
                  <h3 className="flex items-center gap-2 text-base font-extrabold text-ink">
                    {/* Icon on a neutral disc: the brown horse emoji disappears on the amber tint otherwise. */}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-sm ring-1 ring-line" aria-hidden>
                      {TROOP_ICONS[type]}
                    </span>
                    {dict[TROOP_KEYS[type]]}
                  </h3>
                  <fieldset className="min-w-0 space-y-1.5">
                    <legend className="text-xs font-black tracking-wider text-ink-muted uppercase">{dict["joiners.tier"]}</legend>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TIERS.map((tier) => (
                        <label key={tier} className={TROOP_PILL[type]}>
                          <input type="radio" name={FIELD.tier(type)} value={tier} className="sr-only" />
                          <span className="wrap-break-word">{tierLabel(tier, dict)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="min-w-0 space-y-1.5">
                    <legend className="text-xs font-black tracking-wider text-ink-muted uppercase">{dict["joiners.tg"]}</legend>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TG_LEVELS.map((tg) => (
                        <label key={tg} className={TROOP_PILL[type]}>
                          <input type="radio" name={FIELD.tg(type)} value={tg} className="sr-only" />
                          <span className="wrap-break-word">{tgLabel(tg, dict)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {error && (
                    <p className="text-xs font-bold text-danger" role="alert">
                      {dict["joiners.error.troops"]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!away && heroes.length > 0 && (
        <section className={clsx("card space-y-4 p-5", errors[FIELD.heroes] && "border-2 border-danger")} data-tour="joiners-heroes">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["joiners.heroes.title"]}</h2>
            <p className="mt-1 flex items-start gap-2 text-sm font-semibold text-ink-muted">
              <Flag className="mt-0.5 size-4 shrink-0 text-gold-strong" aria-hidden />
              {/* The two conditions stand out (`**…**` in the string, emphasisParts). */}
              <span>
                {emphasisParts(dict["joiners.heroes.hint"]).map((part, index) =>
                  part.strong ? (
                    <strong key={index} className="font-black text-gold-strong">
                      {part.text}
                    </strong>
                  ) : (
                    part.text
                  ),
                )}
              </span>
            </p>
          </div>
          {/* The battle plan's portraits (gold frame, the skill level on the corner), each a tick box. Tracks in rem, so the largest text size gets fewer columns. */}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
            {heroes.map((hero) => (
              <label key={hero.id} className={clsx(PILL, "flex-col justify-start gap-2 px-1.5 pt-4 pb-2.5")} data-hero={hero.id}>
                <input type="checkbox" name={FIELD.heroes} value={hero.id} className="peer sr-only" checked={ready.has(hero.id)} onChange={() => toggleHero(hero.id)} />
                <HeroPortrait iconUrl={hero.iconUrl} troopType={hero.troopType} skillLevel={SKILL_LEVEL} skillTitle={dict["kvk.skillLevel"]} />
                <span className="w-full text-xs/tight wrap-break-word" dir="auto">
                  {hero.name}
                </span>
                {/* The tick takes the start corner: the end corner is the skill badge's, as in the game. */}
                <span className="invisible absolute -inset-s-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-ink ring-2 ring-card peer-checked:visible" aria-hidden>
                  <Check className="size-3.5" />
                </span>
              </label>
            ))}
          </div>
          {/* An answer, not a gap: without it nobody could tell "none" from "skipped". Ticking it clears the heroes; ticking a hero clears it. */}
          <label className={clsx(PILL, "justify-start gap-3 px-4 py-3 text-start")} data-tour="joiners-no-heroes">
            <input
              type="checkbox"
              name={FIELD.noHeroes}
              className="size-5 shrink-0 accent-(--primary)"
              checked={noHeroes}
              onChange={(event) => {
                setNoHeroes(event.target.checked);
                if (event.target.checked) setReady(new Set());
              }}
            />
            <span className="min-w-0">{dict["joiners.heroes.none"]}</span>
          </label>
          {errors[FIELD.heroes] && (
            <p className="text-xs font-bold text-danger" role="alert">
              {dict["joiners.error.heroes"]}
            </p>
          )}
        </section>
      )}

      {!away && (
        <section className={clsx("card space-y-4 p-5", errors[FIELD.autoHelp] && "border-2 border-danger")} data-tour="joiners-auto-help">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["joiners.autoHelp.title"]}</h2>
            <p className="mt-1 flex items-start gap-2 text-sm font-semibold text-ink-muted">
              <HeartHandshake className="mt-0.5 size-4 shrink-0 text-gold-strong" aria-hidden />
              <span>
                {emphasisParts(dict["joiners.autoHelp.hint"]).map((part, index) =>
                  part.strong ? (
                    <strong key={index} className="font-black text-gold-strong">
                      {part.text}
                    </strong>
                  ) : (
                    part.text
                  ),
                )}
              </span>
            </p>
          </div>
          {/* Hidden radio buttons, so no `required` (see the troop picks): a missing pick gets the card's message. */}
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={dict["joiners.autoHelp.title"]}>
            {(["yes", "no"] as const).map((value) => (
              <label key={value} className={PILL} data-auto-help={value}>
                <input type="radio" name={FIELD.autoHelp} value={value} className="sr-only" />
                <span className="wrap-break-word">{dict[value === "yes" ? "joiners.autoHelp.yes" : "joiners.autoHelp.no"]}</span>
              </label>
            ))}
          </div>
          {errors[FIELD.autoHelp] && (
            <p className="text-xs font-bold text-danger" role="alert">
              {dict["joiners.error.autoHelp"]}
            </p>
          )}
        </section>
      )}

      {!away && (
        <section className={clsx("card space-y-3 p-5", errors[FIELD.march] && "border-2 border-danger")} data-tour="joiners-march">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["joiners.march.title"]}</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              {emphasisParts(dict["joiners.march.hint"]).map((part, index) =>
                part.strong ? (
                  <strong key={index} className="font-black text-gold-strong">
                    {part.text}
                  </strong>
                ) : (
                  part.text
                ),
              )}
            </p>
          </div>
          {/* Text with a numeric keypad: "150,000" and "150 000" are fine, and no `required`, so a missing number gets the card's message. */}
          <input
            name={FIELD.march}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={11}
            placeholder="150000"
            aria-label={dict["joiners.march.label"]}
            aria-invalid={errors[FIELD.march] ? true : undefined}
            className="input max-w-60 tabular"
            dir="ltr"
          />
          {errors[FIELD.march] && (
            <p className="text-xs font-bold text-danger" role="alert">
              {dict["joiners.error.march"]}
            </p>
          )}
          <div className="border-t border-line pt-3">
            <h3 className="text-sm font-extrabold text-ink">{dict["joiners.march.buff.title"]}</h3>
            <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["joiners.march.buff.hint"]}</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label={dict["joiners.march.buff.title"]}>
              {MARCH_BUFFS.map((buff) => (
                <label key={buff} className={PILL} data-march-buff={buff}>
                  <input type="radio" name={FIELD.marchBuff} value={buff} defaultChecked={buff === 0} className="sr-only" />
                  <span className="wrap-break-word">{dict[buff === 0 ? "joiners.march.buff.none" : "joiners.march.buff.yes"]}</span>
                </label>
              ))}
            </div>
          </div>
        </section>
      )}

      {!away && (
        <section className={clsx("card space-y-3 p-5", errors[FIELD.rally] && "border-2 border-danger")} data-tour="joiners-lead">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["joiners.lead.title"]}</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["joiners.lead.hint"]}</p>
          </div>
          <label className={clsx(PILL_BASE, "justify-start gap-3 px-4 py-3 text-start")}>
            <input type="checkbox" name={FIELD.lead} className="size-5 shrink-0 accent-(--primary)" checked={lead} onChange={(event) => setLead(event.target.checked)} />
            <span className="min-w-0 wrap-break-word">{dict["joiners.lead.tick"]}</span>
          </label>
          {lead && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink-muted">{dict["joiners.lead.capacity"]}</p>
              <input
                name={FIELD.rally}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={11}
                placeholder="1400000"
                aria-label={dict["joiners.lead.label"]}
                aria-invalid={errors[FIELD.rally] ? true : undefined}
                className="input max-w-60 tabular"
                dir="ltr"
              />
              {errors[FIELD.rally] && (
                <p className="text-xs font-bold text-danger" role="alert">
                  {dict["joiners.error.rally"]}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      <section className="card space-y-2 p-5" data-tour="joiners-note">
        <label htmlFor="joiners-note" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="text-lg font-extrabold text-ink">{dict["joiners.note.title"]}</span>
          <span className="chip bg-card-soft text-ink-faint">{dict["retro.optional"]}</span>
        </label>
        <p id="joiners-note-hint" className="text-sm font-semibold text-ink-muted">
          {format(dict["joiners.note.hint"], { max: NOTE_MAX })}
        </p>
        <textarea
          id="joiners-note"
          name={FIELD.note}
          className={clsx("input min-h-24", errors[FIELD.note] && "border-danger")}
          maxLength={NOTE_MAX}
          dir="auto"
          onChange={(event) => setNoteLength(event.target.value.length)}
          aria-describedby="joiners-note-hint"
          aria-invalid={errors[FIELD.note] ? true : undefined}
        />
        <p className={clsx("text-end text-xs font-bold tabular", noteLength >= NOTE_MAX ? "text-danger" : "text-ink-faint")} dir="ltr">
          {noteLength} / {NOTE_MAX}
        </p>
      </section>

      {notice && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-bold text-danger" suppressHydrationWarning>
          {notice}
        </p>
      )}

      {armed && !pending && (
        <p role="alert" className="rounded-2xl bg-gold-soft px-4 py-3 text-sm font-bold text-gold-ink">
          {dict["joiners.confirm.body"]}
        </p>
      )}

      <div className="flex flex-col items-stretch gap-x-2 gap-y-3 sm:flex-row sm:items-center sm:justify-end" data-tour="joiners-send">
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel} disabled={pending}>
            {dict["joiners.cancel"]}
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={pending || waiting || state.status === "closed"}>
          {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Send className="size-5 rtl:-scale-x-100" aria-hidden />}
          {/* Text in its own element: browser translation replaces bare text nodes, and React's icon swap must not depend on them. */}
          <span>{pending ? dict["retro.sending"] : armed ? dict["joiners.confirm.button"] : dict["joiners.submit"]}</span>
        </button>
      </div>
      {/* A click on the backdrop (the dialog itself, outside the card) closes it; Escape does by itself. */}
      <dialog
        ref={dialog}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border-0 bg-transparent p-0 text-ink backdrop:bg-black/60"
        aria-labelledby="joiners-confirm-title"
        data-tour="joiners-confirm"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div className="card space-y-4 p-5">
          <h3 id="joiners-confirm-title" className="text-lg font-extrabold wrap-break-word text-ink">
            {dict["joiners.confirm.title"]}
          </h3>
          <p className="text-sm font-semibold wrap-break-word text-ink-muted">{dict["joiners.confirm.body"]}</p>
          <div className="flex flex-col-reverse items-stretch gap-x-2 gap-y-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-ghost" onClick={closeDialog}>
              {dict["joiners.cancel"]}
            </button>
            <button type="button" className="btn-primary" onClick={confirmSend}>
              {dict["joiners.confirm.yes"]}
            </button>
          </div>
        </div>
      </dialog>
    </form>
  );
}
