// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { BadgeCheck, CircleCheck, LoaderCircle, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { format, type Dictionary } from "@/lib/i18n/dictionary";
import type { Buff, ScoringDay } from "@/lib/kvk/prep";
import { lookupMinistryGovernor, myMinistrySignups, submitMinistrySignup, withdrawMinistrySignup, type LookupState, type MySignup, type SubmitState } from "@/lib/ministry/actions";
import { FIELD, type SignupErrorCode } from "@/lib/ministry/form";
import { deviceUses12Hours, localSlotRange, localTimesLine } from "@/lib/ministry/local-time";
import { layoutOf } from "@/lib/ministry/times";
import type { LateOffer } from "@/lib/ministry/roster";
import { type Amounts, BUFF_FIELDS, MAX_SIGNUPS_PER_BROWSER, NO_AMOUNTS, type ResourceField, scoredInPoints, sectionScore, SLOT_MINUTES, slotLabel, slotRuns, speedupMinutes, splitSpeedup } from "@/lib/ministry/ministry";
import { GAME_NAME_MAX } from "@/lib/retro/config";
import { isGovernorId, NO_ALLIANCE, normalizeGovernorId } from "@/lib/retro/form";
import { formatLocalDateTime, formatUtcTime, MINUTE, splitDuration } from "@/lib/time";
import { ItemIcon } from "../kvk/ItemIcon";
import { formatDuration } from "../time/DurationLabel";
import { useNow } from "../time/useNow";
import { useDeviceKey } from "./device-key";
import { MinistryRoster, type RosterDay } from "./MinistryRoster";
import { BUFF_ICON, BUFF_IMAGES, RESOURCE_ICON, RESOURCE_IMAGES } from "./icons";
import { SlotPicker } from "./SlotPicker";
import { GOVERNOR_ID_PATTERN } from "@/lib/retro/governor-pattern";

/**
 * The player's side of the ministry sign-ups: the entries this browser made
 * (changed or withdrawn here until each day's deadline) and the form, one
 * card per buff day. The browser's key travels with its own sign-ups only.
 *
 * A day past its deadline whose roster still has free appointments stays in
 * the form for players without one that day (`late`): the same card, the
 * picker showing what is left, and the appointment is theirs on Save.
 */

/** One buff day as the gate hands it over: plain values, dates as milliseconds. */
export interface SectionView {
  day: ScoringDay;
  buffs: Buff[];
  /** 00:00 UTC of the day. */
  start: number;
  /** "Mon, 30 Nov": the day's date, formatted in UTC on the server. */
  date: string;
  deadline: number;
}

export interface RoundView {
  key: string;
  sections: SectionView[];
}

const RESOURCE_LABEL = { truegold: "prep.item.truegold", temperedTruegold: "prep.item.temperedTruegold", tgDust: "prep.item.tgDust" } as const satisfies Record<ResourceField, string>;

const IDLE: SubmitState = { status: "idle" };

type Common = { round: RoundView; alliances: Array<{ tag: string; name: string }>; kingdom: number; lookupEnabled: boolean; dict: Dictionary; locale: string };

/** The days on which this entry (or a new one) can still take a free appointment. */
function lateDaysFor(row: MySignup | undefined, free: LateOffer, sections: readonly SectionView[]): ScoringDay[] {
  if (row?.disabled) return [];
  return sections.map((section) => section.day).filter((day) => (free[day]?.length ?? 0) > 0 && typeof row?.appointments[day] !== "number");
}

export function MinistrySignup(props: Common & { openDays: ScoringDay[]; rosters: RosterDay[]; late: LateOffer }) {
  const { round, dict, rosters } = props;
  const deviceKey = useDeviceKey();
  const now = useNow(15_000);
  // The server's answer until the browser's clock takes over.
  const open = now ? round.sections.filter((section) => now.getTime() < section.deadline).map((section) => section.day) : props.openDays;
  // The free appointments of the days past their deadline: the server's list, less the half-hours that have started since.
  // A newer list from a save that found a time gone stands in until the page's own data is read again.
  const router = useRouter();
  const [newer, setNewer] = useState<LateOffer | null>(null);
  const offer = newer ?? props.late;
  const free: LateOffer = {};
  for (const section of round.sections) {
    const left = (offer[section.day] ?? []).filter((slot) => !now || section.start + slot * SLOT_MINUTES * MINUTE > now.getTime());
    if (left.length > 0) free[section.day] = left;
  }
  const [mine, setMine] = useState<MySignup[] | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [saved, setSaved] = useState<{ name: string; late: boolean } | null>(null);
  const [, startLoad] = useTransition();
  useEffect(() => {
    if (!deviceKey) return;
    startLoad(async () => {
      const rows = await myMinistrySignups(deviceKey);
      setMine(rows);
    });
  }, [deviceKey]);

  const entries = mine ?? [];
  const entry = editing && editing !== "new" ? entries.find((row) => row.governorId === editing) : undefined;
  const lateDays = lateDaysFor(entry, free, round.sections);
  const takesSignups = open.length > 0 || lateDaysFor(undefined, free, round.sections).length > 0;
  const showForm = (open.length > 0 || lateDays.length > 0) && (editing !== null || (mine !== null && entries.length === 0));

  // This browser's own appointments, to mark them on the roster.
  const own: Partial<Record<ScoringDay, number[]>> = {};
  for (const row of entries) {
    for (const { day } of rosters) {
      const slot = row.appointments[day];
      if (typeof slot === "number") own[day] = [...(own[day] ?? []), slot];
    }
  }

  return (
    <div className="space-y-6">
      {entries.length > 0 && (
        <section className="card space-y-4 p-5" data-tour="ministry-mine">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{dict["ministry.mine.title"]}</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["ministry.mine.hint"]}</p>
          </div>
          {saved && (
            <p className="flex items-start gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm font-bold text-success" role="status">
              <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span dir="auto">{format(dict[saved.late ? "ministry.saved.late" : "ministry.saved"], { name: saved.name })}</span>
            </p>
          )}
          <ul className="divide-y divide-line">
            {entries.map((row) => (
              <MineRow
                key={row.governorId}
                row={row}
                round={round}
                canChange={open.length > 0 || lateDaysFor(row, free, round.sections).length > 0}
                canWithdraw={open.length > 0 && !row.disabled && !round.sections.some((section) => (row.slots[section.day]?.length ?? 0) > 0 && !open.includes(section.day))}
                freeDays={lateDaysFor(row, free, round.sections)}
                now={now}
                locale={props.locale}
                deviceKey={deviceKey}
                dict={dict}
                onEdit={() => {
                  setSaved(null);
                  setEditing(row.governorId);
                }}
                onChanged={setMine}
              />
            ))}
          </ul>
          {takesSignups && editing === null && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setSaved(null);
                setEditing("new");
              }}
            >
              <Plus className="size-4" aria-hidden />
              <span>{dict["ministry.mine.another"]}</span>
            </button>
          )}
        </section>
      )}

      {showForm && deviceKey && (
        <SignupForm
          key={entry?.governorId ?? "new"}
          {...props}
          openDays={open}
          lateDays={lateDays}
          rosterDays={rosters.map((roster) => roster.day)}
          free={free}
          onOffer={setNewer}
          onMine={setMine}
          hydrated={now !== null}
          now={now}
          deviceKey={deviceKey}
          entry={entry}
          onCancel={entries.length > 0 ? () => setEditing(null) : undefined}
          onSaved={(rows, name, late) => {
            setMine(rows);
            setSaved({ name, late });
            if (late) {
              // The roster below and the free times come with the page: read them again, so the new appointment shows without a reload.
              setNewer(null);
              router.refresh();
            }
            setEditing(null);
          }}
        />
      )}
      {mine === null && (
        <div className="card h-40 animate-pulse bg-card-soft" aria-hidden />
      )}
      {rosters.length > 0 && <MinistryRoster days={rosters} own={own} lateDays={Object.keys(free).map(Number)} hydrated={now !== null} dict={dict} locale={props.locale} />}
      {!takesSignups && entries.length === 0 && mine !== null && (
        <p className="card px-5 py-8 text-center font-semibold text-ink-muted">{rosters.length > 0 ? dict["ministry.late.none.all"] : dict["ministry.error.closed"]}</p>
      )}
    </div>
  );

}

function MineRow({
  row,
  round,
  canChange,
  canWithdraw,
  freeDays,
  now,
  locale,
  deviceKey,
  dict,
  onEdit,
  onChanged,
}: {
  row: MySignup;
  round: RoundView;
  canChange: boolean;
  /** Only while none of the entry's days is past its deadline: after that a moderator removes it (the server says the same). */
  canWithdraw: boolean;
  /** The days past their deadline on which this entry can still take a free appointment. */
  freeDays: ScoringDay[];
  /** The browser's clock, null until the page runs there. */
  now: Date | null;
  locale: string;
  deviceKey: string | null;
  dict: Dictionary;
  onEdit: () => void;
  onChanged: (rows: MySignup[]) => void;
}) {
  const [armed, setArmed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [busy, start] = useTransition();
  const timer = useRef<number | null>(null);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);
  const withdraw = () => {
    if (!deviceKey) return;
    if (!armed) {
      setArmed(true);
      timer.current = window.setTimeout(() => setArmed(false), 4000);
      return;
    }
    setArmed(false);
    start(async () => {
      const result = await withdrawMinistrySignup(deviceKey, row.governorId);
      if (result.status === "locked") setLocked(true);
      if (result.mine) onChanged(result.mine);
    });
  };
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
        {row.disabled && <span className="chip bg-gold-soft text-gold-ink">{dict["ministry.mine.disabled"]}</span>}
      </p>
      {/* The council moved the buff days after this entry was saved: its times came along, the player looks them over. */}
      {row.moved && !row.disabled && (
        <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-bold text-gold-ink" data-tour="ministry-moved">
          {dict["ministry.mine.moved"]}
        </p>
      )}
      {/* One tile per buff day the account takes part in: the buff's picture, the day, the times picked and, once the day's roster is out, the appointment with its countdown. */}
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
        {round.sections
          .filter((section) => (row.slots[section.day]?.length ?? 0) > 0)
          .map((section) => (
            <li key={section.day} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-card-soft p-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex shrink-0 items-center gap-1">
                  {section.buffs.map((buff) => (
                    <ItemIcon key={buff} image={BUFF_IMAGES[buff]} emoji={BUFF_ICON[buff]} className="size-9" />
                  ))}
                </span>
                <p className="min-w-0">
                  <span className="block text-base/tight font-extrabold wrap-break-word text-ink">{section.buffs.map((buff) => dict[`prep.council.${buff}`]).join(" + ")}</span>
                  <span className="block text-sm font-semibold text-ink-muted">
                    {format(dict["prep.day"], { n: section.day })} · {section.date}
                  </span>
                </p>
              </div>
              <p className="text-sm font-semibold text-ink-muted">
                <span className="block text-xs font-extrabold">{dict["ministry.mine.times"]}</span>
                <span className="wrap-break-word text-ink tabular" dir="ltr">
                  {slotRuns(row.slots[section.day] ?? [])
                    .map(([first, length]) => slotLabel(first, length))
                    .join(", ")}{" "}
                  UTC
                </span>
                {/* The same times on the player's own clock, the way the picker showed them (after hydration only). */}
                {now && <LocalTimes dayStart={section.start} slots={row.slots[section.day] ?? []} locale={locale} dict={dict} />}
              </p>
              {row.appointments[section.day] !== undefined ? (
                <Appointment
                  slot={row.appointments[section.day] ?? null}
                  late={row.late.includes(section.day)}
                  canTake={freeDays.includes(section.day)}
                  dayStart={section.start}
                  now={now}
                  locale={locale}
                  dict={dict}
                />
              ) : (
                <>
                  {/* While the day takes sign-ups: said only when more times would help, by the assignment's own rules. */}
                  {row.standing[section.day] && <StandingNote dict={dict} />}
                  <p className="mt-auto text-xs font-semibold text-ink-faint">{dict["ministry.mine.pending"]}</p>
                </>
              )}
            </li>
          ))}
      </ul>
      {canChange && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
          <button type="button" className="btn-ghost btn-sm" onClick={onEdit}>
            <Pencil className="size-4" aria-hidden />
            <span>{dict["ministry.mine.edit"]}</span>
          </button>
          {canWithdraw && (
            <button type="button" className={clsx("btn-ghost btn-sm", armed ? "border-danger text-danger" : "text-danger")} onClick={withdraw} disabled={busy}>
              <Trash2 className="size-4" aria-hidden />
              <span>{armed ? dict["ministry.mine.withdraw.confirm"] : dict["ministry.mine.withdraw"]}</span>
            </button>
          )}
        </div>
      )}
      {locked && (
        <p className="text-xs font-bold text-danger" role="alert">
          {dict["ministry.mine.locked"]}
        </p>
      )}
    </li>
  );
}
/**
 * Shown on a day that still takes sign-ups when every time the entry picked would go to someone else right now and
 * other times would get it an appointment. Always with the line that this is how it looks now, not the result.
 */
function StandingNote({ dict }: { dict: Dictionary }) {
  return (
    <div className="space-y-1 rounded-xl bg-gold-soft px-3 py-2 text-gold-ink" data-standing="moreTimes">
      <p className="text-xs font-extrabold wrap-break-word">{dict["ministry.standing.title"]}</p>
      <p className="text-sm font-bold wrap-break-word">{format(dict["ministry.standing.moreTimes"], { button: dict["ministry.mine.edit"] })}</p>
      <p className="text-xs font-semibold wrap-break-word">{dict["ministry.standing.note"]}</p>
    </div>
  );
}

/** "2 days 5 hrs", "5 hrs 13 min", "13 min": how long until something starts, in the words the countdowns of the site use. */
function untilLabel(ms: number, dict: Dictionary): string {
  const { days, hours, minutes } = splitDuration(ms);
  if (days > 0) return `${days} ${dict[days === 1 ? "common.day" : "common.days"]} ${hours} ${dict["common.hours"]}`;
  if (hours > 0) return `${hours} ${dict["common.hours"]} ${minutes} ${dict["common.minutes"]}`;
  return `${Math.max(1, minutes)} ${dict["common.minutes"]}`;
}

/** "My time: Sun 7:00 – 8:00 PM": the picked times on the device's clock, or nothing where the browser can't say. */
function LocalTimes({ dayStart, slots, locale, dict }: { dayStart: number; slots: readonly number[]; locale: string; dict: Dictionary }) {
  const line = localTimesLine(dayStart, slots, locale, deviceUses12Hours());
  if (!line) return null;
  return (
    <span className="mt-1 block text-xs font-bold wrap-break-word" data-local-times>
      {dict["ministry.slots.local"]}: <span className="tabular">{line}</span>
    </span>
  );
}

/** The player's appointment on a day whose roster is out: its half-hour in UTC and in their own time with a countdown, or that they got none. */
function Appointment({
  slot,
  late,
  canTake,
  dayStart,
  now,
  locale,
  dict,
}: {
  slot: number | null;
  /** The player took this one themselves after the deadline. */
  late: boolean;
  /** No appointment, and the day still has free ones to take. */
  canTake: boolean;
  dayStart: number;
  now: Date | null;
  locale: string;
  dict: Dictionary;
}) {
  if (slot === null) {
    return (
      <p className="mt-auto rounded-xl bg-gold-soft px-3 py-2 text-sm font-bold text-gold-ink">
        {canTake ? format(dict["ministry.mine.noAppointment.free"], { button: dict["ministry.mine.edit"] }) : dict["ministry.mine.noAppointment"]}
      </p>
    );
  }
  const from = dayStart + slot * SLOT_MINUTES * MINUTE;
  const to = from + SLOT_MINUTES * MINUTE;
  let local: string | null = null;
  if (now) {
    try {
      // Written the way the device writes times: "5:00 – 5:30 PM" on a twelve-hour device.
      const range = localSlotRange(dayStart, slot, 1, locale, deviceUses12Hours());
      local = range ? `${new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(from))} \u2066${range.replace("–", "\u2060–\u2060")}\u2069` : null;
    } catch {
      local = null;
    }
  }
  // Inside a sentence of any direction the half-hour stays left to right and in one piece (Arabic showed "12:30–12:00").
  const whole = (range: string) => `\u2066${range.replace("–", "\u2060–\u2060")}\u2069`;
  const at = now?.getTime();
  const over = at !== undefined && at >= to;
  return (
    <div className={clsx("mt-auto space-y-1 rounded-xl px-3 py-2", over ? "bg-card text-ink-muted" : "bg-success-soft text-success")} data-appointment={slot}>
      <p className="text-sm font-extrabold wrap-break-word">{format(dict["ministry.mine.appointment"], { time: whole(slotLabel(slot)) })}</p>
      {local && (
        <p className="text-xs font-bold wrap-break-word">
          {format(dict["ministry.mine.appointment.local"], { time: local })}
        </p>
      )}
      {at !== undefined && (
        <p className="text-sm font-black tabular" role="timer">
          {over ? dict["time.ended"] : at >= from ? dict["time.live"] : `${dict["time.startsIn"]} ${untilLabel(from - at, dict)}`}
        </p>
      )}
      {late && !over && <p className="text-xs font-bold wrap-break-word">{dict["ministry.mine.late"]}</p>}
    </div>
  );
}

/** Digits of a typed amount (spaces and separators dropped), as a number; anything else 0. */
function typed(value: string | undefined): number {
  const digits = (value ?? "").replace(/[\s,.'_]/g, "");
  return /^\d{1,12}$/.test(digits) ? Number(digits) : 0;
}

function initialValues(entry: MySignup | undefined): Record<string, string> {
  if (!entry) return {};
  const show = (n: number) => (n > 0 ? String(n) : "");
  const values: Record<string, string> = { truegold: show(entry.amounts.truegold), temperedTruegold: show(entry.amounts.temperedTruegold), tgDust: show(entry.amounts.tgDust) };
  for (const buff of ["construction", "research", "training"] as const) {
    const { days, hours } = splitSpeedup(entry.amounts[BUFF_FIELDS[buff].speedups]);
    values[FIELD.days(buff)] = show(days);
    values[FIELD.hours(buff)] = show(hours);
  }
  return values;
}

function SignupForm({
  round,
  alliances,
  kingdom,
  lookupEnabled,
  dict,
  locale,
  openDays,
  lateDays,
  rosterDays,
  free,
  onOffer,
  onMine,
  hydrated,
  now,
  deviceKey,
  entry,
  onCancel,
  onSaved,
}: Common & {
  openDays: ScoringDay[];
  /** Days past their deadline on which this entry can take one of the free appointments. */
  lateDays: ScoringDay[];
  /** The days whose roster is out. */
  rosterDays: ScoringDay[];
  /** The free half-hours of those days. */
  free: LateOffer;
  /** The server's newer list of free appointments (someone was quicker). */
  onOffer: (offer: LateOffer) => void;
  /** This browser's entries after a save that stored the entry but found the appointment gone. */
  onMine: (rows: MySignup[]) => void;
  hydrated: boolean;
  now: Date | null;
  deviceKey: string;
  /** The sign-up being changed; none for a new one. */
  entry?: MySignup;
  onCancel?: () => void;
  onSaved: (rows: MySignup[], name: string, late: boolean) => void;
}) {
  const [state, setState] = useState<SubmitState>(IDLE);
  const [pending, startSubmit] = useTransition();
  // A time taken after the deadline can't be given back here, so that save asks first: a popup with what it means and
  // Yes or Cancel. Where the browser has no `<dialog>` with `showModal`, the warning shows above the button and a second
  // tap takes the time (`confirmed`: the late days and times it was shown for; another pick asks again).
  const dialog = useRef<HTMLDialogElement>(null);
  const waitingData = useRef<FormData | null>(null);
  const [confirmed, setConfirmed] = useState<string | null>(null);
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
    const taking = lateDays.filter((day) => data.get(FIELD.join(day)) === "on").map((day) => `${day}:${data.getAll(FIELD.slots(day)).join(",")}`).join("|");
    if (taking && taking !== confirmed) {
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
      setConfirmed(taking);
      return;
    }
    send(data);
  };
  const send = (data: FormData) => {
    setConfirmed(null);
    startSubmit(async () => {
      const result = await submitMinistrySignup(IDLE, data);
      setState(result);
      if (result.free) onOffer(result.free);
      if (result.status !== "ok" && result.mine) onMine(result.mine);
      if (result.status === "ok") onSaved(result.mine ?? [], String(data.get(FIELD.gameName) ?? ""), result.tookLate === true);
    });
  };
  const confirmLate = () => {
    const data = waitingData.current;
    waitingData.current = null;
    closeDialog();
    if (data) send(data);
  };

  // Governor ID check while typing, as on the feedback form: silent when MightPulse can't answer, retried when it is still fetching.
  const [lookup, setLookup] = useState<LookupState>({ status: "idle" });
  const currentId = useRef("");
  const [gameName, setGameName] = useState(entry?.gameName ?? "");
  const knownAlliance = (tag: string | null | undefined) => (tag && alliances.some((a) => a.tag === tag) ? tag : null);
  const [alliance, setAlliance] = useState(entry ? (knownAlliance(entry.allianceTag) ?? NO_ALLIANCE) : "");
  const [checking, startLookup] = useTransition();
  const check = (raw: string, attempt = 0) => {
    const id = normalizeGovernorId(raw);
    if (entry || !lookupEnabled || !isGovernorId(id)) return;
    if (attempt === 0 && id === currentId.current) return;
    currentId.current = id;
    startLookup(async () => {
      const result = await lookupMinistryGovernor(id);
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
  const nameLocked = found || Boolean(entry?.verified);
  const allianceLocked = (found && knownAlliance(lookup.allianceTag) !== null) || Boolean(entry?.verified && knownAlliance(entry.allianceTag));

  const [values, setValues] = useState<Record<string, string>>(() => initialValues(entry));
  // A day past its deadline starts switched off and without times: the player joins it for a free appointment on purpose.
  const [joinedDays, setJoinedDays] = useState<ReadonlySet<ScoringDay>>(
    () => new Set(round.sections.filter((section) => openDays.includes(section.day) && (entry?.slots[section.day]?.length ?? 0) > 0).map((section) => section.day)),
  );
  const [slots, setSlots] = useState<Partial<Record<ScoringDay, ReadonlySet<number>>>>(() =>
    Object.fromEntries(round.sections.map((section) => [section.day, new Set(openDays.includes(section.day) ? (entry?.order[section.day] ?? entry?.slots[section.day] ?? []) : [])])),
  );
  const amounts: Amounts = {
    ...NO_AMOUNTS,
    truegold: typed(values.truegold),
    temperedTruegold: typed(values.temperedTruegold),
    tgDust: typed(values.tgDust),
    constructionMinutes: speedupMinutes(typed(values[FIELD.days("construction")]), typed(values[FIELD.hours("construction")])),
    researchMinutes: speedupMinutes(typed(values[FIELD.days("research")]), typed(values[FIELD.hours("research")])),
    trainingMinutes: speedupMinutes(typed(values[FIELD.days("training")]), typed(values[FIELD.hours("training")])),
  };
  const number = (n: number) => {
    try {
      return new Intl.NumberFormat(locale).format(n);
    } catch {
      return String(n);
    }
  };

  /** "140 days 12 hrs", in the page's words. */
  const speedupText = (minutes: number) => {
    const { days, hours } = splitSpeedup(minutes);
    return `${number(days)} ${dict[days === 1 ? "common.day" : "common.days"]} ${hours} ${dict["common.hours"]}`;
  };

  // What the form would take late right now, in the form the submit reads it: the warning stands while it is the one that was shown.
  const takingNow = lateDays
    .filter((day) => joinedDays.has(day))
    .map((day) => `${day}:${[...(slots[day] ?? [])].sort((a, b) => a - b).join(",")}`)
    .join("|");
  const confirming = confirmed !== null && confirmed === takingNow;

  const waitMs = state.status === "throttled" && state.retryAt && now ? Math.max(0, state.retryAt - now.getTime()) : 0;
  const waiting = state.status === "throttled" && (now === null || waitMs > 0);
  const errors = state.status === "invalid" ? (state.errors ?? {}) : {};
  const errorText = (code: SignupErrorCode | undefined): string | null => {
    if (!code) return null;
    if (code === "tooLong") return format(dict["retro.error.tooLong"], { max: GAME_NAME_MAX });
    if (code === "required" || code === "invalid") return dict[`retro.error.${code}`];
    return dict[`ministry.error.${code}`];
  };
  const governorError = state.status === "unknownGovernor" || lookup.status === "unknown" ? format(dict["retro.lookup.unknown"], { kingdom }) : errorText(errors[FIELD.governorId]);
  const notice =
    state.status === "invalid"
      ? errors[FIELD.sections]
        ? dict["ministry.error.sections"]
        : dict["retro.error.fix"]
      : state.status === "taken"
        ? dict["ministry.error.taken"]
        : state.status === "closed"
          ? dict["ministry.error.closed"]
          : state.status === "moved"
            ? dict["ministry.error.moved"]
            : state.status === "full"
              ? dict["ministry.error.full"]
              : state.status === "deviceLimit"
                ? format(dict["ministry.error.deviceLimit"], { count: MAX_SIGNUPS_PER_BROWSER })
                : state.status === "unknownGovernor"
                ? format(dict["retro.lookup.unknown"], { kingdom })
                : waiting
                  ? format(dict["retro.error.throttled"], { time: now ? formatDuration(waitMs, dict, true) : "…" })
                  : state.status === "unavailable"
                    ? dict["retro.error.unavailable"]
                    : null;

  const field = (name: string) => ({
    name,
    value: values[name] ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setValues((previous) => ({ ...previous, [name]: event.target.value })),
    inputMode: "numeric" as const,
    autoComplete: "off",
    dir: "ltr" as const,
    placeholder: "0",
  });

  return (
    <form onSubmit={submit} className="space-y-6">
      <input type="hidden" name={FIELD.round} value={round.key} />
      <input type="hidden" name={FIELD.layout} value={layoutOf(round.sections)} />
      <input type="hidden" name={FIELD.locale} value={locale} />
      <input type="hidden" name={FIELD.deviceKey} value={deviceKey} />
      {found && lookup.token && <input type="hidden" name={FIELD.token} value={lookup.token} />}
      {/* Honeypot: people never see it, bots fill it. */}
      <div className="hidden" aria-hidden>
        <label>
          Website <input type="text" name={FIELD.honeypot} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <section className="card space-y-4 p-5" data-tour="ministry-you">
        <h2 className="text-lg font-extrabold text-ink">{dict["ministry.you"]}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
            <label htmlFor="ministry-governor" className="label mb-0">
              {dict["retro.governorId"]} <span className="chip ms-1 bg-gold-soft text-gold-ink">{dict["retro.required"]}</span>
            </label>
            <div className="relative">
              <input
                id="ministry-governor"
                name={FIELD.governorId}
                className={clsx("input pe-12", governorError && "border-danger", entry && "text-ink-muted")}
                inputMode="numeric"
                autoComplete="off"
                pattern={GOVERNOR_ID_PATTERN}
                required
                maxLength={20}
                dir="ltr"
                defaultValue={entry?.governorId}
                readOnly={Boolean(entry)}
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
                aria-describedby={governorError ? "ministry-governor-error" : "ministry-governor-hint"}
              />
              {checking && <LoaderCircle className="absolute inset-y-0 inset-e-4 my-auto size-5 animate-spin text-ink-faint" aria-hidden />}
              {(found || entry?.verified) && !checking && <BadgeCheck className="absolute inset-y-0 inset-e-4 my-auto size-5 text-success" aria-hidden />}
            </div>
            {governorError ? (
              <p id="ministry-governor-error" className="text-xs font-bold text-danger" role="alert">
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
              <p id="ministry-governor-hint" className="text-xs font-semibold text-ink-faint">
                {dict["ministry.governorId.hint"]}
              </p>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="ministry-name" className="label mb-0">
              {dict["retro.name"]}
            </label>
            <input
              id="ministry-name"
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
            {errorText(errors[FIELD.gameName]) && <p className="text-xs font-bold text-danger">{errorText(errors[FIELD.gameName])}</p>}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="ministry-alliance" className="label mb-0">
              {dict["retro.alliance"]}
            </label>
            <select
              id="ministry-alliance"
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

      {round.sections.map((section) => {
        const takes = openDays.includes(section.day);
        // Past its deadline, with appointments nobody holds: the card stays, for one of those.
        const late = !takes && lateDays.includes(section.day);
        const open = takes || late;
        const left = late ? new Set(free[section.day] ?? []) : undefined;
        const on = joinedDays.has(section.day);
        const picked = slots[section.day] ?? new Set<number>();
        const id = `ministry-day-${section.day}`;
        const joinError = errorText(errors[FIELD.join(section.day)]);
        return (
          <section key={section.day} className={clsx("card space-y-4 p-5", on && open && "border-2 border-primary/50")} data-tour="ministry-day" aria-labelledby={`${id}-title`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex shrink-0 items-center gap-1">
                {section.buffs.map((buff) => (
                  <ItemIcon key={buff} image={BUFF_IMAGES[buff]} emoji={BUFF_ICON[buff]} className="size-9" />
                ))}
              </span>
              <div className="min-w-0 flex-1 basis-40">
                <h3 id={`${id}-title`} className="text-lg/tight font-extrabold wrap-break-word text-ink">
                  {section.buffs.map((buff) => dict[`prep.council.${buff}`]).join(" + ")}
                </h3>
                <p className="text-sm font-semibold text-ink-muted">
                  {format(dict["prep.day"], { n: section.day })} · {section.date}
                </p>
              </div>
              {open && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() =>
                    setJoinedDays((previous) => {
                      const next = new Set(previous);
                      if (next.has(section.day)) next.delete(section.day);
                      else next.add(section.day);
                      return next;
                    })
                  }
                  className="flex min-h-11 items-center gap-2 rounded-2xl px-1 text-sm font-extrabold text-ink"
                >
                  <span>{dict["ministry.join"]}</span>
                  <span className={clsx("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-primary" : "bg-line")} aria-hidden>
                    <span className={clsx("absolute inset-y-1 size-5 rounded-full bg-white shadow-sm transition-[inset-inline-start]", on ? "inset-s-6" : "inset-s-1")} />
                  </span>
                </button>
              )}
            </div>
            <DeadlineLine deadline={section.deadline} open={takes} hydrated={hydrated} dict={dict} locale={locale} />
            {late && (
              <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm font-bold text-success" data-tour="ministry-late">
                {dict["ministry.late.note"]}
              </p>
            )}

            {!open && (
              <p className="rounded-2xl bg-card-soft px-4 py-3 text-sm font-semibold text-ink-muted" data-day-closed>
                {/* The roster is out, this account has no appointment on it and nothing is left to pick: say so, and whom to ask. */}
                {rosterDays.includes(section.day) && !entry?.disabled && typeof entry?.appointments[section.day] !== "number" ? dict["ministry.late.none"] : dict["ministry.closedDay"]}
              </p>
            )}

            {open && on && (
              <>
                <input type="hidden" name={FIELD.join(section.day)} value="on" />
                {/* In the order they were picked: the first is the time the player wants most. */}
                {picked.size > 0 && <input type="hidden" name={FIELD.slots(section.day)} value={[...picked].join(",")} />}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {section.buffs.flatMap((buff) => [
                    ...BUFF_FIELDS[buff].resources.map((resource) => (
                      <div key={resource} className="flex min-w-0 flex-col gap-1">
                        <label htmlFor={`${id}-${resource}`} className="label mb-0 flex items-center gap-1.5">
                          <ItemIcon image={RESOURCE_IMAGES[resource]} emoji={RESOURCE_ICON[resource]} className="size-5" />
                          <span className="wrap-break-word">{dict[RESOURCE_LABEL[resource]]}</span>
                        </label>
                        <input id={`${id}-${resource}`} className={clsx("input", errors[resource] && "border-danger")} maxLength={12} {...field(resource)} aria-invalid={errors[resource] ? true : undefined} />
                        {errorText(errors[resource]) && <p className="text-xs font-bold text-danger">{errorText(errors[resource])}</p>}
                      </div>
                    )),
                    <fieldset key={`${buff}-speedups`} className="flex min-w-0 flex-col gap-1 sm:col-span-2">
                      <legend className="label mb-1 flex items-center gap-1.5">
                        <ItemIcon image={BUFF_IMAGES[buff]} emoji={BUFF_ICON[buff]} className="size-5" />
                        <span className="wrap-break-word">{dict[`ministry.speedups.${buff}`]}</span>
                      </legend>
                      <div className="grid grid-cols-2 gap-3">
                        {([FIELD.days(buff), FIELD.hours(buff)] as const).map((name, index) => (
                          <label key={name} className="flex min-w-0 items-center gap-2">
                            <input className={clsx("input", errors[name] && "border-danger")} maxLength={index === 0 ? 4 : 2} {...field(name)} aria-invalid={errors[name] ? true : undefined} />
                            <span className="shrink-0 text-sm font-bold text-ink-muted">{index === 0 ? dict["common.days"] : dict["common.hours"]}</span>
                          </label>
                        ))}
                      </div>
                      {(errors[FIELD.days(buff)] || errors[FIELD.hours(buff)]) && (
                        <p className="text-xs font-bold text-danger">{errorText(errors[FIELD.days(buff)] ?? errors[FIELD.hours(buff)])}</p>
                      )}
                    </fieldset>,
                  ])}
                </div>
                <p className="text-xs font-semibold wrap-break-word text-ink-muted">{dict["ministry.speedups.hint"]}</p>
                <p className={clsx("rounded-2xl px-4 py-3 text-sm font-extrabold", joinError ? "bg-danger-soft text-danger" : "bg-gold-soft text-gold-ink")} role={joinError ? "alert" : undefined}>
                  {joinError ??
                    (scoredInPoints(section)
                      ? format(dict["ministry.score"], { points: number(sectionScore(section, amounts)) })
                      : format(dict["ministry.rank.speedups"], { time: speedupText(amounts.trainingMinutes) }))}
                </p>
                <SlotPicker
                  id={id}
                  dayStart={section.start}
                  picked={picked}
                  onChange={(next) => setSlots((previous) => ({ ...previous, [section.day]: next }))}
                  hydrated={hydrated}
                  error={errorText(errors[FIELD.slots(section.day)])}
                  free={left}
                  freeLabel={(count) => format(dict["ministry.late.free"], { count })}
                  labels={{
                    title: dict["ministry.slots.title"],
                    hint: late ? dict["ministry.late.hint"] : dict["ministry.slots.hint"],
                    more: late ? dict["ministry.late.more"] : dict["ministry.slots.more"],
                    picked: dict["ministry.slots.picked"],
                    showAll: dict["ministry.slots.order.all"],
                    showFewer: dict["ministry.slots.order.fewer"],
                    utc: dict["ministry.slots.utc"],
                    local: dict["ministry.slots.local"],
                    all: dict["ministry.slots.all"],
                    clear: dict["ministry.slots.clear"],
                    order: dict["ministry.slots.order"],
                    orderHint: dict["ministry.slots.order.hint"],
                    up: dict["ministry.slots.order.up"],
                    down: dict["ministry.slots.order.down"],
                    remove: dict["ministry.slots.order.remove"],
                  }}
                  locale={locale}
                  startIn="local"
                  tour="ministry-slots"
                />
              </>
            )}
          </section>
        );
      })}

      {notice && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-bold text-danger" suppressHydrationWarning>
          {notice}
        </p>
      )}

      {/* Before the first save: the sign-up can be changed later, and where that works. */}
      {!entry && <p className="text-sm font-semibold wrap-break-word text-ink-muted" data-tour="ministry-change-note">{dict["ministry.submit.hint"]}</p>}

      {confirming && !pending && (
        <p role="alert" className="rounded-2xl bg-gold-soft px-4 py-3 text-sm font-bold text-gold-ink" data-late-confirm>
          {dict["ministry.late.confirm"]}
        </p>
      )}

      <div className="flex flex-col items-stretch gap-x-2 gap-y-3 sm:flex-row sm:items-center sm:justify-end" data-tour="ministry-send">
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel} disabled={pending}>
            {dict["ministry.cancel"]}
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={pending || waiting || state.status === "closed" || state.status === "full"}>
          {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Send className="size-5 rtl:-scale-x-100" aria-hidden />}
          <span>{pending ? dict["ministry.sending"] : confirming ? dict["ministry.late.confirm.button"] : entry ? dict["ministry.save"] : dict["ministry.submit"]}</span>
        </button>
      </div>

      {/* A click on the backdrop (the dialog itself, outside the card) closes it; Escape does by itself. */}
      <dialog
        ref={dialog}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border-0 bg-transparent p-0 text-ink backdrop:bg-black/60"
        aria-labelledby="ministry-late-confirm-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div className="card space-y-4 p-5">
          <h3 id="ministry-late-confirm-title" className="text-lg font-extrabold wrap-break-word text-ink">
            {dict["ministry.late.confirm.title"]}
          </h3>
          <p className="text-sm font-semibold wrap-break-word text-ink-muted">{dict["ministry.late.confirm"]}</p>
          <div className="flex flex-col-reverse items-stretch gap-x-2 gap-y-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-ghost" onClick={closeDialog}>
              {dict["ministry.cancel"]}
            </button>
            <button type="button" className="btn-primary" onClick={confirmLate}>
              {dict["ministry.late.confirm.yes"]}
            </button>
          </div>
        </div>
      </dialog>
    </form>
  );
}

/** "Sign up until Sat 28 Nov, 01:00" on the visitor's clock (UTC until the page runs in the browser), or that the day is closed. */
export function DeadlineLine({ deadline, open, hydrated, dict, locale }: { deadline: number; open: boolean; hydrated: boolean; dict: Dictionary; locale: string }) {
  if (!open) return <p className="chip bg-card-soft text-ink-muted">{dict["ministry.deadline.passed"]}</p>;
  const at = new Date(deadline);
  let time: string;
  try {
    time = hydrated ? formatLocalDateTime(at, locale) : `${new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(at)}, ${formatUtcTime(at)}`;
  } catch {
    time = `${at.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  }
  return (
    <p className="chip bg-gold-soft text-gold-ink" suppressHydrationWarning>
      {format(dict["ministry.deadline"], { time })}
    </p>
  );
}
