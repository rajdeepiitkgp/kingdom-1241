// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { ChevronDown, ChevronUp, Shield, Swords } from "lucide-react";
import { useActionState, useRef, useState, useTransition } from "react";
import { useConfirmedSubmit } from "@/components/admin/ConfirmDialog";
import { useSubmitInTransition } from "@/components/ui/useSubmitInTransition";
import { type ActionState, IDLE_STATE } from "@/lib/admin/action-state";
import { addGroupsFromLeaders, autoPlaceGroups, confirmSurveyLeaders, changeGroupPlayer, type LeaderLookup, lookupGroupLeader, saveGroupHeroes, moveBattleGroup, placeGroupPlayers, publishBattleGroups,
  saveGroupNumbers, removeBattleGroup, saveBattleGroup, shareGroupTroops } from "@/lib/admin/joiner-groups-actions";
import type { TroopType } from "@/lib/data/types";
import {
  AUTO_DEFAULTS,
  AUTO_PER_PLAYER,
  AUTO_RESERVE_PLACES,
  AUTO_PER_GROUP,
  GROUP_JOINERS,
  AUTO_RESERVES,
  type BattleGroup,
  countSum,
  countText,
  GROUP_NAME_MAX,
  GROUP_NOTE_MAX,
  groupKindText,
  hasMinimum,
  heroChoices,
  heroGaps,
  type HeroNeeds,
  HERO_SLOTS,
  hourCover,
  hourTroops,
  type HourTroops,
  MAX_HAND_NAMES,
  memberLabel,
  ONLY_CHOICES,
  RATIO_TOLERANCE,
  ratioText,
  TEAM_TAG,
  type TroopCount,
  type TroopKind,
  type TroopRatio,
  troopsText,
  troopTotals,
} from "@/lib/joiners/groups";
import { isGovernorId, normalizeGovernorId } from "@/lib/retro/form";
import { type HourSlot, hourRuns, matchesFilter, NO_FILTER, slotLabel, type SurveyFilter, TG_LEVELS, type TgLevel, tgName, type Tier, TIER_NAME, TIERS, TROOP_TYPES, type Troops } from "@/lib/joiners/survey";
import { TROOP_ICONS } from "../kvk/HeroAvatar";
import { TROOP_PILL } from "../kvk/TroopRatioBar";
import { CopyText } from "./MinistryAdmin";
import { SubmitButton } from "./SubmitButton";
import { EmptyRow, Field, Notice } from "./ui";

/** The client parts of the admin battle-groups page: the groups, and the forms that fill them. */


const TROOP_NAME: Record<TroopType, string> = { infantry: "Infantry", cavalry: "Cavalry", archers: "Archers" };

/** Three percentages, infantry, cavalry and archers; all empty means "no ratio". */
function RatioFields({ id, prefix, label, hint, value, error, tour }: { id: string; prefix: string; label: string; hint: string; value?: TroopRatio | null; error?: string; tour?: string }) {
  return (
    <fieldset className="min-w-0" data-tour={tour}>
      <legend className="label">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {TROOP_TYPES.map((type) => (
          <label key={type} className="flex items-center gap-1.5 rounded-xl bg-card-soft px-2.5 py-1.5 text-sm font-bold text-ink ring-1 ring-line">
            <span aria-hidden>{TROOP_ICONS[type]}</span>
            {TROOP_NAME[type]}
            <input
              id={`${id}-${type}`}
              name={`${prefix}${type[0].toUpperCase()}${type.slice(1)}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              className="input w-20 px-2 py-1 text-center tabular"
              defaultValue={value ? value[type] : ""}
              dir="ltr"
            />
            %
          </label>
        ))}
      </div>
      {error ? <p className="mt-1 text-xs font-bold text-danger">{error}</p> : <p className="mt-1 text-xs text-ink-faint">{hint}</p>}
    </fieldset>
  );
}

/** Three numbers of troops, infantry, cavalry and archers; all empty means "no numbers". Typed as text, so 120,000 is fine. */
function TroopFields({ id, prefix, label, hint, value, error, tour }: { id: string; prefix: string; label: string; hint: string; value?: TroopCount | null; error?: string; tour?: string }) {
  return (
    <fieldset className="min-w-0" data-tour={tour}>
      <legend className="label">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {TROOP_TYPES.map((type) => (
          <label key={type} className="flex items-center gap-1.5 rounded-xl bg-card-soft px-2.5 py-1.5 text-sm font-bold text-ink ring-1 ring-line">
            <span aria-hidden>{TROOP_ICONS[type]}</span>
            {TROOP_NAME[type]}
            <input id={`${id}-${type}`} name={`${prefix}${type[0].toUpperCase()}${type.slice(1)}`} type="text" inputMode="numeric" maxLength={11} className="input w-28 px-2 py-1 text-center tabular" defaultValue={value && value[type] > 0 ? troopsText(value[type]) : ""} dir="ltr" />
          </label>
        ))}
      </div>
      {error ? <p className="mt-1 text-xs font-bold text-danger">{error}</p> : <p className="mt-1 text-xs text-ink-faint">{hint}</p>}
    </fieldset>
  );
}

/** Numbers of troops as the council reads them: infantry, cavalry and archers in that order, each in its colour, a 0 dimmed. */
function CountChip({ count, className }: { count: TroopCount; className?: string }) {
  return (
    <span className={clsx("inline-flex flex-wrap items-center gap-1 align-middle text-xs font-black tabular", className)} dir="ltr">
      {TROOP_TYPES.map((type) => (
        <span key={type} className={clsx("rounded-md px-1.5 py-0.5 whitespace-nowrap text-ink ring-1", TROOP_PILL[type], count[type] === 0 && "opacity-50")} title={TROOP_NAME[type]}>
          <span aria-hidden>{TROOP_ICONS[type]}</span> {troopsText(count[type])}
        </span>
      ))}
    </span>
  );
}

/**
 * A group's numbers added up, held against its ratio: per troop type what the players send, what the ratio
 * asks for at this total, and the gap. Drawn once a player has numbers.
 */
function TroopSums({ group, hourly }: { group: BattleGroup; hourly: HourTroops[] }) {
  const totals = troopTotals(group);
  if (totals.total === 0) return null;
  // Not everyone plays every hour, so the numbers of all players may add up to more than the group holds: it is
  // too much only when even the emptiest hour is above the capacity.
  const tooMuch = hourly.length > 0 ? hourly.every((hour) => hour.troops > (group.capacity ?? 0)) : totals.full;
  const gap = (amount: number) => (amount === 0 ? "✓" : `${amount > 0 ? "+" : "−"}${troopsText(Math.abs(amount))}`);
  return (
    <div className="space-y-1.5 rounded-xl bg-card px-3 py-2 ring-1 ring-line" data-tour="groups-admin-sums" data-group-sums>
      <div className="overflow-x-auto">
        <table className="w-full min-w-72 text-start text-xs tabular">
          <thead className="text-ink-faint">
            <tr>
              <th className="py-0.5 pe-3 text-start font-black">Troops</th>
              <th className="py-0.5 pe-3 text-end font-black">{group.leader ? "Leader + joiners" : "Joiners send"}</th>
              <th className="py-0.5 pe-3 text-end font-black">Share</th>
              {totals.target && <th className="py-0.5 pe-3 text-end font-black">Ratio asks</th>}
              {totals.target && <th className="py-0.5 text-end font-black">Gap</th>}
            </tr>
          </thead>
          <tbody className="font-bold text-ink">
            {TROOP_TYPES.map((type) => {
              const off = totals.target ? totals.sent[type] - totals.target[type] : 0;
              return (
                <tr key={type}>
                  <td className="py-0.5 pe-3">
                    <span aria-hidden>{TROOP_ICONS[type]}</span> {TROOP_NAME[type]}
                  </td>
                  <td className="py-0.5 pe-3 text-end" dir="ltr">
                    {troopsText(totals.sent[type])}
                  </td>
                  <td className="py-0.5 pe-3 text-end" dir="ltr">
                    {totals.share?.[type]}%
                  </td>
                  {totals.target && (
                    <td className="py-0.5 pe-3 text-end text-ink-muted" dir="ltr">
                      {troopsText(totals.target[type])}
                    </td>
                  )}
                  {totals.target && (
                    <td className={clsx("py-0.5 text-end", off === 0 ? "text-success" : Math.abs(off) <= totals.tolerance ? "text-gold-ink" : "text-danger")} dir="ltr" title={off !== 0 && Math.abs(off) <= totals.tolerance ? `Within ${RATIO_TOLERANCE}% of the rally: fine` : undefined}>
                      {gap(off)}
                    </td>
                  )}
                </tr>
              );
            })}
            <tr className="border-t border-line font-black">
              <td className="py-0.5 pe-3">All</td>
              <td className="py-0.5 pe-3 text-end" dir="ltr">
                {troopsText(totals.total)}
              </td>
              <td colSpan={totals.target ? 3 : 1} className="py-0.5 text-end text-ink-muted" dir="ltr">
                {group.capacity ? `of ${troopsText(group.capacity)}` : ""}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {tooMuch && <p className="text-xs font-bold text-danger">More than the rally or garrison holds ({troopsText(group.capacity ?? 0)}).</p>}
      {totals.full && !tooMuch && (
        <p className="text-xs font-semibold text-ink-muted">
          All players together send more than the group holds ({troopsText(group.capacity ?? 0)}), because not everyone plays every hour: see the troops per hour.
        </p>
      )}
      {totals.over > 0 && (
        <p className="text-xs font-bold text-danger">
          {totals.over} player{totals.over === 1 ? " sends" : "s send"} more than the most one player sends ({troopsText(group.maxEach ?? 0)}).
        </p>
      )}
      {totals.missing > 0 && (
        <p className="text-xs font-bold text-gold-ink">
          {totals.missing} player{totals.missing === 1 ? " has" : "s have"} no numbers yet.
        </p>
      )}
    </div>
  );
}

/** A ratio as the council reads it: infantry, cavalry and archers in that order, each in its colour, a 0 dimmed. */
function RatioChip({ ratio, className }: { ratio: TroopRatio; className?: string }) {
  return (
    <span className={clsx("inline-flex shrink-0 flex-wrap items-center gap-1 align-middle text-xs font-black tabular", className)} dir="ltr">
      {TROOP_TYPES.map((type) => (
        <span key={type} className={clsx("rounded-md px-1.5 py-0.5 whitespace-nowrap text-ink ring-1", TROOP_PILL[type], ratio[type] === 0 && "opacity-50")} title={TROOP_NAME[type]}>
          <span aria-hidden>{TROOP_ICONS[type]}</span> {ratio[type]}%
        </span>
      ))}
    </span>
  );
}

const onlyWords = (only: readonly TroopKind[]): string => only.map((type) => TROOP_NAME[type].toLowerCase()).join(" and ");

/** Which troop types a player may send: `keep` adds "as it is" for the form that changes one place. */
function OnlySelect({ id, keep }: { id: string; keep?: boolean }) {
  return (
    <select id={id} name="only" className="input select-chevron" defaultValue={keep ? "" : "all"}>
      {keep && <option value="">As it is</option>}
      <option value="all">All three troop types</option>
      {ONLY_CHOICES.map((choice) => (
        <option key={choice.join(",")} value={choice.join(",")}>
          Only {onlyWords(choice)}
        </option>
      ))}
    </select>
  );
}

function Hidden({ planId, locale }: { planId: string; locale: string }) {
  return (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="plan" value={planId} />
    </>
  );
}

/** "Castle rally" in the kind's colour, and the battle alliance next to it. */
function KindChip({ group }: { group: BattleGroup }) {
  const Icon = group.kind === "rally" ? Swords : Shield;
  return (
    <>
      {group.team && <span className="chip bg-gold-soft text-gold-ink">{TEAM_TAG[group.team]}</span>}
      <span className={clsx("chip", group.kind === "rally" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}>
        <Icon className="size-3.5" aria-hidden />
        {groupKindText({ ...group, team: null })}
      </span>
    </>
  );
}

/** Published or hidden, the switch between them, and the groups as text for the game chat. */
export function PublishBar({ planId, locale, published, placed, chat }: { planId: string; locale: string; published: boolean; placed: number; chat: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(publishBattleGroups, IDLE_STATE);
  return (
    <div className="space-y-3" data-tour="groups-admin-publish">
      <p className={clsx("rounded-xl px-3 py-2 text-sm font-bold", published ? "bg-success-soft text-success" : "bg-gold-soft text-gold-ink")}>
        {published
          ? "Published: players with the battle plan unlocked see these groups, and every change you make here shows to them at once."
          : "Hidden: only the council sees these groups. Publish them when they are ready."}
      </p>
      <form action={action} className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <Hidden planId={planId} locale={locale} />
        <input type="hidden" name="published" value={published ? "no" : "yes"} />
        <button type="submit" className={published ? "btn-ghost btn-sm" : "btn-primary btn-sm"} disabled={pending || (!published && placed === 0)}>
          {pending ? "Saving…" : published ? "Hide from players" : "Publish to players"}
        </button>
        {chat && <CopyText text={chat} label="Copy for game chat" />}
        <Notice state={state} />
      </form>
    </div>
  );
}

/** Whole thousands or every march to the troop, for the numbers of every group of the battle. */
export function NumbersForm({ planId, locale, exact }: { planId: string; locale: string; exact: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveGroupNumbers, IDLE_STATE);
  return (
    <form action={action} key={String(exact)} className="space-y-2 rounded-xl bg-card-soft p-3 ring-1 ring-line" data-tour="groups-admin-exact">
      <Hidden planId={planId} locale={locale} />
      <label className="flex items-start gap-2 text-sm font-bold text-ink">
        <input type="checkbox" name="exact" defaultChecked={exact} className="mt-0.5 size-4 shrink-0" />
        <span>
          Use each player&apos;s full deployment capacity (exact numbers)
          <span className="block text-xs font-semibold text-ink-muted">
            Off: numbers are rounded down to whole thousands (163,450 becomes 163,000), easy to read in the chat. On: a player sends all they can, to the troop, so nothing of a march is left unused and a rally may need one joiner fewer; players set the formation up beforehand. Applies the next time numbers are worked out.
          </span>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <button type="submit" className="btn-ghost btn-sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}

/** The kind, name and note of a group: the add form, and the edit form of one group. */
function GroupFields({ id, group, errors, heroes = [] }: { id: string; group?: BattleGroup; errors?: Record<string, string>; /** The hero catalogue, for a group's own joiner heroes. */ heroes?: Array<{ id: string; name: string }> }) {
  // The leader's Governor ID is looked up for the name and alliance, like a ministry entry a moderator adds. Nothing is blocked.
  const nameInput = useRef<HTMLInputElement>(null);
  const [looked, setLooked] = useState<{ id: string; result: LeaderLookup } | null>(null);
  const [looking, startLookup] = useTransition();
  const lookUp = (raw: string) => {
    const governor = normalizeGovernorId(raw);
    if (!isGovernorId(governor) || looked?.id === governor) return;
    startLookup(async () => {
      const result = await lookupGroupLeader(governor);
      setLooked({ id: governor, result });
      // A name the council typed already stays; an empty field takes the leader's.
      if (result.status === "found" && nameInput.current && !nameInput.current.value.trim()) nameInput.current.value = `${result.allianceTag ? `[${result.allianceTag}] ` : ""}${result.name ?? ""}`.slice(0, GROUP_NAME_MAX);
    });
  };
  const found = looked?.result.status === "found" ? `${looked.result.allianceTag ? `[${looked.result.allianceTag}] ` : ""}${looked.result.name}` : null;
  const lookupNote = looking
    ? "Looking the ID up…"
    : found
      ? `${found}. ${looked?.result.answered ? "They answered the survey: saving ties the group to their answer, fills what you left empty from it, and never places them in their own group." : "No survey answer with this ID yet, so the group isn't tied to a player."}`
      : looked?.result.status === "unknown"
        ? "MightPulse doesn't know this ID, and no survey answer has it. Check the number, or just type the name."
        : looked?.result.status === "elsewhere"
          ? "MightPulse has this ID in another kingdom. Check the number."
          : looked
            ? "No answer from MightPulse right now, and no survey answer has this ID. Type the name."
            : null;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Field label="Rally or garrison" htmlFor={`${id}-kind`} error={errors?.kind}>
        <select id={`${id}-kind`} name="kind" className="input select-chevron" defaultValue={group?.kind ?? "rally"}>
          <option value="rally">Rally</option>
          <option value="garrison">Garrison</option>
        </select>
      </Field>
      <Field label="Where" htmlFor={`${id}-place`}>
        <select id={`${id}-place`} name="place" className="input select-chevron" defaultValue={group?.place ?? ""}>
          <option value="">Not said</option>
          <option value="castle">Castle</option>
          <option value="turret">Turret</option>
        </select>
      </Field>
      <Field label="Battle alliance" htmlFor={`${id}-team`}>
        <select id={`${id}-team`} name="team" className="input select-chevron" defaultValue={group?.team ?? ""}>
          <option value="">Not said</option>
          <option value="kvk">[KvK]</option>
          <option value="tmp">[TMP]</option>
        </select>
      </Field>
      <Field label="Name" htmlFor={`${id}-name`} error={errors?.name} hint="Usually the rally leader; for a turret, say which one." className="md:col-span-3">
        <input ref={nameInput} id={`${id}-name`} name="name" className="input" maxLength={GROUP_NAME_MAX} defaultValue={group?.name ?? ""} required dir="auto" />
      </Field>
      <Field
        label="Leader's Governor ID (optional)"
        htmlFor={`${id}-governor`}
        // A lookup that has answered since replaces the message of the last save.
        error={looked || looking ? undefined : errors?.leaderGovernor}
        hint={lookupNote ?? (group?.leaderId ? "This group is tied to its leader's survey answer already. Type an ID only to tie it to another player." : "Digits only. It fills in the name, and ties the group to the leader's survey answer if they gave one. The ID itself isn't kept.")}
        className="md:col-span-3"
        tour="groups-admin-governor"
      >
        <input id={`${id}-governor`} name="leaderGovernor" className="input max-w-60 tabular" inputMode="numeric" dir="ltr" autoComplete="off" maxLength={20} onBlur={(event) => lookUp(event.currentTarget.value)} onChange={() => setLooked(null)} />
      </Field>
      <Field label="Note (optional)" htmlFor={`${id}-note`} error={errors?.note} hint="One short line players see under the name, such as when the rally starts. It is shown as written, not translated." className="md:col-span-3">
        <input id={`${id}-note`} name="note" className="input" maxLength={GROUP_NOTE_MAX} defaultValue={group?.note ?? ""} dir="auto" />
      </Field>
      <div className="md:col-span-3">
        <RatioFields
          id={`${id}-ratio`}
          prefix="ratio"
          label="Troop ratio of the whole group (optional)"
          hint="What the rally or garrison should add up to, such as 50, 20 and 30. Players see it on the group's card. Leave all three empty for none."
          value={group?.ratio}
          error={errors?.ratio}
        />
      </div>
      <div className="md:col-span-3">
        <RatioFields
          id={`${id}-hold`}
          prefix="hold"
          label="Troop ratio for the defence afterwards (optional)"
          hint="For a rally whose players stay to defend what it took: the same players and capacity, another ratio. Work out the numbers then gives everyone a second set of troops, and players see both. Leave empty for none."
          value={group?.holdRatio}
          error={errors?.hold}
          tour="groups-admin-hold"
        />
      </div>
      {heroes.length > 0 && (
        <div className="space-y-2 md:col-span-3" data-tour="groups-admin-own-heroes">
          <p className="label">This group&apos;s own joiner heroes (optional)</p>
          {(
            [
              ["ownRally", "In its attack", group?.heroNeeds?.rally ?? []],
              ["ownGarrison", "In its defence", group?.heroNeeds?.garrison ?? []],
            ] as const
          ).map(([name, label, picked]) => (
            <div key={name} className="grid grid-cols-2 items-center gap-2 md:grid-cols-5">
              <span className="col-span-2 text-xs font-bold text-ink-muted md:col-span-1">{label}</span>
              {Array.from({ length: HERO_SLOTS }, (_, at) => (
                <select key={at} name={name} className="input select-chevron" defaultValue={picked[at] ?? ""} aria-label={`${label}, hero ${at + 1}`}>
                  <option value="">{at === 0 ? "As the battle's" : "No hero"}</option>
                  {heroes.map((hero) => (
                    <option key={hero.id} value={hero.id}>
                      {hero.name}
                    </option>
                  ))}
                </select>
              ))}
            </div>
          ))}
          <p className="text-xs text-ink-faint">Leave a line empty and the group follows the battle&apos;s joiner heroes (Leaders tab). Fill it in when this group should bring others, such as the rare defence heroes only the top rallies can have.</p>
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 md:col-span-3 md:grid-cols-2" data-tour="groups-admin-minimum">
        <Field label="Only troops of at least this tier (optional)" htmlFor={`${id}-min-tier`} hint="For the top rallies: with T11 and TG8, only players with such troops are placed automatically, and each sends only the troop types that meet it.">
          <select id={`${id}-min-tier`} name="minTier" className="input select-chevron" defaultValue={group?.minTier ?? "below"}>
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier === "below" ? "Any tier" : `${TIER_NAME[tier]} or better`}
              </option>
            ))}
          </select>
        </Field>
        <Field label="And at least this Truegold level (optional)" htmlFor={`${id}-min-tg`} hint="Leave both on Any and the group takes the best players there are, top of the list first.">
          <select id={`${id}-min-tg`} name="minTg" className="input select-chevron" defaultValue={group?.minTg ?? 0}>
            {TG_LEVELS.map((tg) => (
              <option key={tg} value={tg}>
                {tg === 0 ? "Any Truegold level" : `${tgName(tg)} or better`}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 md:col-span-3 md:grid-cols-2" data-tour="groups-admin-numbers">
        <Field
          label="Troops the rally or garrison holds (optional)"
          htmlFor={`${id}-capacity`}
          error={errors?.capacity}
          hint="The whole capacity, the leader's own troops included, such as 1,400,000. A rally made from the survey has what its leader typed."
        >
          <input id={`${id}-capacity`} name="capacity" type="text" inputMode="numeric" maxLength={11} className="input tabular" defaultValue={group?.capacity ? troopsText(group.capacity) : ""} dir="ltr" />
        </Field>
        <Field label="Most one joiner sends (optional)" htmlFor={`${id}-max`} error={errors?.maxEach} hint="Such as 150,000. Nobody is asked for more than this, or than the capacity they gave in the survey.">
          <input id={`${id}-max`} name="maxEach" type="text" inputMode="numeric" maxLength={11} className="input tabular" defaultValue={group?.maxEach ? troopsText(group.maxEach) : ""} dir="ltr" />
        </Field>
        <Field
          label="The leader's deployment capacity (optional)"
          htmlFor={`${id}-leader-march`}
          error={errors?.leaderMarch}
          hint="Without a buff, such as 250,000. With it and a ratio, the leader's troops below are filled in for you when you leave them empty."
        >
          <input id={`${id}-leader-march`} name="leaderMarch" type="text" inputMode="numeric" maxLength={11} className="input tabular" defaultValue={group?.leaderMarch ? troopsText(group.leaderMarch) : ""} dir="ltr" />
        </Field>
        <label className="flex items-center gap-2 self-center text-sm font-bold text-ink">
          <input type="checkbox" name="leaderBuff" value="yes" defaultChecked={group?.leaderBuff ?? false} className="size-4 accent-primary" />
          The leader uses the +20% buff (Deployment Capacity Boost II, 12 hours)
        </label>
        <div className="md:col-span-2">
          <TroopFields
            id={`${id}-leader`}
            prefix="leader"
            label="The leader's own troops in it (optional)"
            hint="What the rally leader sends themselves. Empty, with the capacity above and a ratio, they are suggested at the group's ratio; type them to change, or clear all three to have them suggested again. The joiners share the rest, and the ratio counts the leader's troops too."
            value={group?.leader}
            error={errors?.leader}
          />
        </div>
      </div>
    </div>
  );
}

export function AddGroupForm({ planId, locale, leaders, count, heroes }: { planId: string; locale: string; /** Rallies on the plan's leader page. */ leaders: number; count: number; heroes: Array<{ id: string; name: string }> }) {
  const [state, action] = useActionState<ActionState, FormData>(saveBattleGroup, IDLE_STATE);
  const [fromLeaders, leadersAction, leadersPending] = useActionState<ActionState, FormData>(addGroupsFromLeaders, IDLE_STATE);
  return (
    <div className="space-y-4">
      {/* Drawn anew after each add, so the fields clear. */}
      <form key={count} action={action} className="space-y-3" data-tour="groups-admin-add">
        <Hidden planId={planId} locale={locale} />
        <GroupFields id="new-group" errors={state.errors} heroes={heroes} />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Add group</SubmitButton>
          <Notice state={state} />
        </div>
      </form>
      {leaders > 0 && (
        <form action={leadersAction} className="flex flex-wrap items-center gap-3 border-t border-line pt-4" data-tour="groups-admin-leaders">
          <Hidden planId={planId} locale={locale} />
          <button type="submit" className="btn-ghost btn-sm" disabled={leadersPending}>
            {leadersPending ? "Adding…" : `Add a group for each rally leader of the plan (${leaders})`}
          </button>
          <Notice state={fromLeaders} />
        </form>
      )}
    </div>
  );
}

/** The joiner heroes every attack and every defence should have: four places each, a hero may be picked more than once. */
export function HeroNeedsForm({ planId, locale, needs, heroes, version }: { planId: string; locale: string; needs?: HeroNeeds; heroes: Array<{ id: string; name: string }>; version: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveGroupHeroes, IDLE_STATE);
  if (heroes.length === 0) return <EmptyRow>The hero catalogue is empty. Add heroes on the battle plan&apos;s hero page first.</EmptyRow>;
  const rows = [
    { name: "rally", label: "In an attack (rally)", picked: needs?.rally ?? [] },
    { name: "garrison", label: "In a defence (garrison, or after a rally that succeeded)", picked: needs?.garrison ?? [] },
  ];
  return (
    <form key={version} action={action} className="space-y-4">
      <Hidden planId={planId} locale={locale} />
      {rows.map((row) => (
        <fieldset key={row.name} className="min-w-0 space-y-2">
          <legend className="label">{row.label}</legend>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {Array.from({ length: HERO_SLOTS }, (_, at) => (
              <select key={at} name={row.name} className="input select-chevron" defaultValue={row.picked[at] ?? ""} aria-label={`${row.label}, hero ${at + 1}`}>
                <option value="">No hero</option>
                {heroes.map((hero) => (
                  <option key={hero.id} value={hero.id}>
                    {hero.name}
                  </option>
                ))}
              </select>
            ))}
          </div>
        </fieldset>
      ))}
      <p className="text-xs text-ink-faint">
        The game counts the first hero of a rally&apos;s four best joiners. Pick the same hero twice for &quot;2 Chenko, 2 Amane&quot;. In every group one regular player per hero is told to put it first: a hero the survey asks about goes to a player who ticked it, any other hero
        to anyone. The other players send what they like.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save the joiner heroes"}
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}

/** A player who said in the survey that they can lead a rally, for the council's list. */
export interface LeaderRow {
  id: string;
  name: string;
  allianceTag: string | null;
  /** The troops their rally holds in the battle, as they typed it. */
  rally: number;
  /** Their own deployment capacity with the buff they plan. */
  march: number | null;
  /** The rally made for them, if any. */
  group: string | null;
  /** The council said this player doesn't lead. */
  declined: boolean;
}

/** The survey's rally leaders: the council ticks who really leads; a rally is made for each ticked one. */
export function SurveyLeadersForm({ planId, locale, leaders, version }: { planId: string; locale: string; leaders: LeaderRow[]; version: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(confirmSurveyLeaders, IDLE_STATE);
  if (leaders.length === 0) return <EmptyRow>No player has ticked &quot;I can lead a rally&quot; in the survey yet.</EmptyRow>;
  return (
    <form key={version} action={action} className="space-y-3">
      <Hidden planId={planId} locale={locale} />
      <ul className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
        {leaders.map((row) => (
          <li key={row.id}>
            <label className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl bg-card-soft px-3 py-2 text-sm ring-1 ring-line has-checked:ring-2 has-checked:ring-gold">
              {row.group ? (
                // A rally that exists stays: the tick is sent, and removing the group is the way back.
                <>
                  <input type="checkbox" checked disabled readOnly className="mt-0.5 size-4 shrink-0 accent-primary" aria-label={`${row.name} leads a rally`} />
                  <input type="hidden" name="lead" value={row.id} />
                </>
              ) : (
                <input type="checkbox" name="lead" value={row.id} defaultChecked={!row.declined} className="mt-0.5 size-4 shrink-0 accent-primary" />
              )}
              <span className="min-w-0 space-y-0.5">
                <span className="block font-extrabold wrap-break-word text-ink" dir="auto">
                  {row.allianceTag ? `[${row.allianceTag}] ` : ""}
                  {row.name}
                </span>
                <span className="block font-semibold text-ink-muted">
                  Rally holds <span dir="ltr">{troopsText(row.rally)}</span>
                  {row.march ? (
                    <>
                      {" "}
                      · own troops <span dir="ltr">{troopsText(row.march)}</span>
                    </>
                  ) : null}
                </span>
                <span className={clsx("block text-xs font-bold", row.group ? "text-success" : row.declined ? "text-ink-faint" : "text-gold-ink")}>{row.group ? "Has a rally in the list" : row.declined ? "Doesn't lead: a joiner only" : "No rally yet"}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-faint">
        Ticked players get a rally with the capacity they typed, biggest first; move it with the arrows and give it a ratio on the Groups tab. Unticked players stay joiners. To take a rally back, remove its group. A leader is never placed in their own rally, but may join
        others.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save who leads a rally"}
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}

export interface PlayerRow {
  id: string;
  name: string;
  allianceTag: string | null;
  hours: number[];
  troops: Troops;
  heroes: string[];
  autoHelp: boolean;
  /** Troops the player can send in one rally, with the buff they plan to use; null when the answer is from before the question. */
  march: number | null;
  /** In how many groups the player is already. */
  groups: number;
}

const tierShort = (tier: Tier): string => (tier === "below" ? "<T10" : TIER_NAME[tier]);
/** "🛡️ T11 TG8 · 🐎 T10 · 🏹 <T10": every troop type, so a moderator sees what the player has best. */
const troopsLine = (troops: Troops): string => TROOP_TYPES.map((type) => `${TROOP_ICONS[type]} ${tierShort(troops[type].tier)}${troops[type].tg ? ` ${tgName(troops[type].tg)}` : ""}`).join(" · ");

/**
 * Ticks survey answers and takes names typed by hand into one group. The list narrows by troop type, tier,
 * Truegold level and hour (the survey's own filter, in the browser); a tick stays while its row is filtered away.
 */
export function PlaceForm({ planId, locale, groups, players, slots, version }: { planId: string; locale: string; groups: BattleGroup[]; players: PlayerRow[]; slots: HourSlot[]; /** Changes after every placing, so the form starts clean. */ version: string }) {
  // The answer outlives the fields, which start clean after a placing.
  const [state, action] = useActionState<ActionState, FormData>(placeGroupPlayers, IDLE_STATE);
  if (groups.length === 0) return <EmptyRow>Add a group first.</EmptyRow>;
  return <PlaceFields key={version} planId={planId} locale={locale} groups={groups} players={players} slots={slots} state={state} action={action} />;
}

function PlaceFields({ planId, locale, groups, players, slots, state, action }: { planId: string; locale: string; groups: BattleGroup[]; players: PlayerRow[]; slots: HourSlot[]; state: ActionState; action: (data: FormData) => void }) {
  const submit = useSubmitInTransition(action);
  const [filter, setFilter] = useState<SurveyFilter>(NO_FILTER);
  const [freeOnly, setFreeOnly] = useState(true);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const set = (patch: Partial<SurveyFilter>) => setFilter((current) => ({ ...current, ...patch }));
  const shown = players.filter((row) => (!freeOnly || row.groups === 0) && matchesFilter(row, filter));
  const tick = (ids: string[], on: boolean) =>
    setTicked((current) => {
      const next = new Set(current);
      for (const id of ids) if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  return (
    <form action={action} onSubmit={submit} className="space-y-4">
      <Hidden planId={planId} locale={locale} />
      {[...ticked].map((id) => (
        <input key={id} type="hidden" name="response" value={id} />
      ))}
      <Field label="Group" htmlFor="place-group" tour="groups-admin-place-group">
        <select id="place-group" name="group" className="input select-chevron" required>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {groupKindText(group)} · {group.name} ({group.members.length}){group.ratio ? ` · ${ratioText(group.ratio)}` : ""}
            </option>
          ))}
        </select>
      </Field>
      <fieldset className="min-w-0 space-y-2" data-tour="groups-admin-place-survey">
        <legend className="label">From the joiner survey</legend>
        {players.length === 0 ? (
          <EmptyRow>No survey answer of a player who can play yet. Type names below instead.</EmptyRow>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4" data-tour="groups-admin-place-filter">
              <select className="input min-w-0 select-chevron" aria-label="Troop type" value={filter.troop ?? ""} onChange={(event) => set({ troop: (event.target.value || null) as TroopType | null })}>
                <option value="">Any troop type</option>
                {TROOP_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TROOP_NAME[type]}
                  </option>
                ))}
              </select>
              <select className="input min-w-0 select-chevron" aria-label="Tier at least" value={filter.minTier} onChange={(event) => set({ minTier: event.target.value as Tier })}>
                {TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier === "below" ? "Any tier" : `${TIER_NAME[tier]} or better`}
                  </option>
                ))}
              </select>
              <select className="input min-w-0 select-chevron" aria-label="Truegold level at least" value={filter.minTg} onChange={(event) => set({ minTg: Number(event.target.value) as TgLevel })}>
                {TG_LEVELS.map((tg) => (
                  <option key={tg} value={tg}>
                    {tg === 0 ? "Any Truegold level" : `${tgName(tg)} or better`}
                  </option>
                ))}
              </select>
              <select className="input min-w-0 select-chevron" aria-label="Hour" value={filter.hour ?? ""} onChange={(event) => set({ hour: event.target.value === "" ? null : Number(event.target.value) })}>
                <option value="">Any hour</option>
                {slots.map((slot) => (
                  <option key={slot.start} value={slot.start}>
                    {slotLabel(slot)} UTC
                  </option>
                ))}
              </select>
              <input type="search" className="input col-span-2 min-w-0" placeholder="Find a name" aria-label="Find a name" value={filter.name} onChange={(event) => set({ name: event.target.value })} />
              <label className="col-span-2 flex items-center gap-2 text-sm font-bold text-ink">
                <input type="checkbox" className="size-4 accent-primary" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} />
                Only players who are in no group yet
              </label>
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-ink-muted">
              <span role="status">
                {shown.length} of {players.length} shown · {ticked.size} ticked
              </span>
              <button type="button" className="btn-ghost btn-sm" disabled={shown.length === 0} onClick={() => tick(shown.map((row) => row.id), true)}>
                Tick all shown
              </button>
              <button type="button" className="btn-ghost btn-sm" disabled={ticked.size === 0} onClick={() => setTicked(new Set())}>
                Untick all
              </button>
            </p>
            <p className="text-xs text-ink-faint">With a troop type picked, that type has to meet both the tier and the Truegold level; without one, any single type has to.</p>
            {shown.length === 0 ? (
              <EmptyRow>Nobody matches.</EmptyRow>
            ) : (
              <ul className="grid max-h-112 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl bg-card-soft p-2 md:grid-cols-2">
                {shown.map((row) => {
                  const { whole, runs } = hourRuns(row.hours, slots);
                  return (
                    <li key={row.id}>
                      <label className="flex min-w-0 cursor-pointer items-start gap-2 rounded-lg bg-card px-3 py-2 ring-1 ring-line has-checked:ring-2 has-checked:ring-primary">
                        <input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={ticked.has(row.id)} onChange={(event) => tick([row.id], event.target.checked)} />
                        <span className="min-w-0">
                          <span className="block text-sm font-extrabold wrap-break-word text-ink" dir="auto">
                            {row.allianceTag ? `[${row.allianceTag}] ` : ""}
                            {row.name}
                            {row.groups > 0 && <span className="ms-2 text-xs font-bold text-gold-strong">in {row.groups} group{row.groups === 1 ? "" : "s"}</span>}
                          </span>
                          <span className="block text-xs text-ink-muted" dir="ltr">
                            {troopsLine(row.troops)}
                            {row.march ? ` · sends up to ${troopsText(row.march)}` : ""}
                          </span>
                          <span className="block text-xs text-ink-faint">{whole ? "The whole battle" : `${runs.join(", ")} UTC`}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </fieldset>
      <Field
        label="Add by hand"
        htmlFor="place-names"
        error={state.errors?.names}
        hint={`For players who answered in the game chat: one name per line, with the alliance in front if you like ([NAM] Name). Up to ${MAX_HAND_NAMES} at a time.`}
        tour="groups-admin-place-hand"
      >
        <textarea id="place-names" name="names" rows={3} className="input" dir="auto" />
      </Field>
      <RatioFields
        id="place-send"
        prefix="send"
        label="What these players send (optional)"
        hint="Only when they should send something else than the group's ratio: 0, 0 and 100 for archers only. It shows next to each of these players' names. Leave empty and they send the group's ratio."
        error={state.errors?.send}
        tour="groups-admin-place-send"
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2" data-tour="groups-admin-place-only">
        <Field label="Troop types these players send" htmlFor="place-only" hint="Such as only infantry from a player whose infantry is T11 TG8. Work out the numbers keeps to it.">
          <OnlySelect id="place-only" />
        </Field>
        <label className="flex items-center gap-2 self-center text-sm font-bold text-ink">
          <input type="checkbox" name="reserve" value="yes" className="size-4 accent-primary" />
          As reserves: they step in when someone is missing, and aren&apos;t counted in the group&apos;s totals
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>Put into the group</SubmitButton>
        <Notice state={state} />
      </div>
    </form>
  );
}

/** One form for the whole page: one place of a player goes to another group or away, or gets its own "what to send". */
export function ChangePlayerForm({ planId, locale, groups, version, needs, heroes }: { planId: string; locale: string; groups: BattleGroup[]; version: string; needs?: HeroNeeds; heroes: Record<string, string> }) {
  const choices = heroChoices({ published: false, skip: [], groups, heroes: needs });
  const [state, action] = useActionState<ActionState, FormData>(changeGroupPlayer, IDLE_STATE);
  if (!groups.some((group) => group.members.length > 0)) return <EmptyRow>No player is in a group yet.</EmptyRow>;
  return (
    <form key={version} action={action} className="space-y-3">
      <Hidden planId={planId} locale={locale} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Player, in this group" htmlFor="move-member">
          <select id="move-member" name="member" className="input select-chevron" required>
            {groups.map((group) => (
              <optgroup key={group.id} label={`${groupKindText(group)} · ${group.name}`}>
                {group.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {memberLabel(member)}
                    {member.reserve ? " · reserve" : ""}
                    {member.only ? ` · only ${onlyWords(member.only)}` : ""}
                    {member.troops ? ` · ${countText(member.troops)}` : member.send ? ` · ${ratioText(member.send)}` : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label="Goes to" htmlFor="move-to">
          <select id="move-to" name="to" className="input select-chevron">
            <option value="">Stays in this group</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {groupKindText(group)} · {group.name}
              </option>
            ))}
            <option value="out">Out of this group</option>
          </select>
        </Field>
      </div>
      <TroopFields
        id="move-troops"
        prefix="troops"
        label="Troops the player sends there (optional)"
        hint="Numbers of troops, such as 100,000 infantry and 20,000 archers; an empty field next to a number is 0. The group's card adds everyone's numbers up and holds them against its ratio. Leave all empty to keep what they have."
        error={state.errors?.troops}
      />
      <RatioFields id="move-send" prefix="send" label="Or as a ratio (optional)" hint="Three percentages when you give no numbers. Players are shown the numbers when a player has both." error={state.errors?.send} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Troop types the player sends there" htmlFor="move-only" hint="Work out the numbers keeps to it: press it again on the group's card afterwards.">
          <OnlySelect id="move-only" keep />
        </Field>
        <Field label="Regular place or reserve" htmlFor="move-role" hint="A reserve steps in when someone is missing or there is room left. Work out the numbers tells them what to bring then; it isn't counted in the totals.">
          <select id="move-role" name="role" className="input select-chevron" defaultValue="">
            <option value="">As it is</option>
            <option value="regular">Regular place</option>
            <option value="reserve">Reserve</option>
          </select>
        </Field>
      </div>
      {choices.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(["hero", "holdHero"] as const).map((field) => (
            <Field key={field} label={field === "hero" ? "First hero" : "First hero for the defence afterwards"} htmlFor={`move-${field}`} hint={field === "hero" ? "The hero this player puts first in their march. Work out the numbers and automatic placing pick the players again." : "Only for a rally with a defence ratio."}>
              <select id={`move-${field}`} name={field} className="input select-chevron" defaultValue="">
                <option value="">As it is</option>
                <option value="none">None</option>
                {choices.map((id) => (
                  <option key={id} value={id}>
                    {heroes[id] ?? id}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
      )}
      <label className="flex items-center gap-2 text-sm font-bold text-ink">
        <input type="checkbox" name="plain" value="yes" className="size-4 accent-primary" />
        Nothing of their own any more: the player sends the group&apos;s ratio
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>Save</SubmitButton>
        <Notice state={state} />
      </div>
    </form>
  );
}

/**
 * Spreads the survey's players over the groups in one go, and keeps the list of players it leaves out (joiners
 * who lead a rally themselves). Groups are filled in the order of the list; the numbers are worked out after.
 */
export function AutoPlaceForm({ planId, locale, players, skip, sized, placed, version }: { planId: string; locale: string; players: PlayerRow[]; skip: string[]; /** Groups that say how many troops they hold. */ sized: number; /** Survey players in groups now. */ placed: number; version: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(autoPlaceGroups, IDLE_STATE);
  const { guard, element } = useConfirmedSubmit();
  const [find, setFind] = useState("");
  if (players.length === 0) return <EmptyRow>No survey answer of a player who can play yet.</EmptyRow>;
  if (sized === 0) return <EmptyRow>Say how many troops a group holds first (Edit or remove on its card): without it the site can&apos;t tell when a group is full.</EmptyRow>;
  const wanted = find.trim().toLowerCase();
  return (
    <form
      key={version}
      action={action}
      onSubmit={(event) => guard(event, "Place the survey's players automatically?", "Place", placed > 0 ? "Players already in a group keep their place unless you ticked the fresh start. The numbers of every group with a ratio are worked out again, also ones typed by hand." : "The numbers of every group with a ratio are worked out too.")}
      className="space-y-4"
    >
      <Hidden planId={planId} locale={locale} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Players a group is planned for" htmlFor="auto-rally" hint={`At most. The game lets ${GROUP_JOINERS + 1} into a rally or garrison with its leader, so leave room for the reserves. Fewer are placed when fewer fill it.`}>
          <select id="auto-rally" name="perGroup" className="input select-chevron" defaultValue={String(AUTO_DEFAULTS.perGroup)}>
            {AUTO_PER_GROUP.map((amount) => (
              <option key={amount} value={amount}>
                {amount}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Groups one player is a regular in" htmlFor="auto-per" hint="Their main group. A player joins one rally at a time, but rallies take turns, so you can allow more than one.">
          <select id="auto-per" name="perPlayer" className="input select-chevron" defaultValue={String(AUTO_DEFAULTS.perPlayer)}>
            {AUTO_PER_PLAYER.map((amount) => (
              <option key={amount} value={amount}>
                {amount}
              </option>
            ))}
          </select>
        </Field>
        <Field label="More groups a player is a reserve in" htmlFor="auto-standby" hint="On top of their regular group, so a player is in three groups at most with 1 and 2.">
          <select id="auto-standby" name="reservePlaces" className="input select-chevron" defaultValue={String(AUTO_DEFAULTS.reservePlaces)}>
            {AUTO_RESERVE_PLACES.map((amount) => (
              <option key={amount} value={amount}>
                {amount}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Reserves per group" htmlFor="auto-reserves" hint="Extra players for the hours a group is weakest in. They step in when someone is missing, and fill the room a leader's 2-hour pet buff adds.">
          <select id="auto-reserves" name="reserves" className="input select-chevron" defaultValue={String(AUTO_DEFAULTS.reserves)}>
            {AUTO_RESERVES.map((amount) => (
              <option key={amount} value={amount}>
                {amount}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-bold text-ink">
        <input type="checkbox" name="fresh" value="yes" className="size-4 accent-primary" />
        Fresh start: take every survey player out of the groups first (names added by hand stay)
      </label>
      <fieldset className="min-w-0 space-y-2" data-tour="groups-admin-skip">
        <legend className="label">Leave out (they lead a rally themselves)</legend>
        <input type="search" className="input" placeholder="Find a name" aria-label="Find a name to leave out" value={find} onChange={(event) => setFind(event.target.value)} />
        <ul className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl bg-card-soft p-2 md:grid-cols-3">
          {players.map((row) => (
            // Filtered rows stay in the form (hidden), so their ticks are sent.
            <li key={row.id} hidden={wanted !== "" && !`${row.allianceTag ? `[${row.allianceTag}] ` : ""}${row.name}`.toLowerCase().includes(wanted)}>
              <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg bg-card px-3 py-1.5 text-sm font-bold wrap-break-word text-ink ring-1 ring-line has-checked:ring-2 has-checked:ring-gold" dir="auto">
                <input type="checkbox" name="skip" value={row.id} className="size-4 shrink-0 accent-primary" defaultChecked={skip.includes(row.id)} />
                <span className="min-w-0">
                  {row.allianceTag ? `[${row.allianceTag}] ` : ""}
                  {row.name}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-faint">Ticked players are never placed automatically; you can still put them into a group by hand. The ticks are saved when you press the button.</p>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Placing…" : "Place players automatically"}
        </button>
        <Notice state={state} />
      </div>
      {element}
    </form>
  );
}

/** The groups as the council's working list: order arrows, the players, Edit and Remove. */
export function GroupList({ planId, locale, groups, hours, slots, needs, heroes }: { planId: string; locale: string; groups: BattleGroup[]; /** The hours each survey answer can play, by its id. */ hours: Record<string, number[]>; slots: HourSlot[]; /** The battle's joiner heroes. */ needs?: HeroNeeds; /** Hero names by id. */ heroes: Record<string, string> }) {
  const known = new Map(Object.entries(hours));
  if (groups.length === 0) return <EmptyRow>No groups yet. Add the first one below.</EmptyRow>;
  return (
    <ul className="space-y-3">
      {groups.map((group, index) => (
        <GroupCard key={group.id} planId={planId} locale={locale} group={group} position={index} count={groups.length} hours={known} slots={slots} needs={needs} heroes={heroes} />
      ))}
    </ul>
  );
}

function GroupCard({ planId, locale, group, position, count, hours, slots, needs, heroes }: { planId: string; locale: string; group: BattleGroup; position: number; count: number; hours: ReadonlyMap<string, readonly number[]>; slots: HourSlot[]; needs?: HeroNeeds; heroes: Record<string, string> }) {
  const gaps = group.members.length > 0 ? heroGaps(group, needs) : { hero: [], holdHero: [] };
  const heroName = (id: string) => heroes[id] ?? "a hero no longer in the catalogue";
  const cover = group.members.length > 0 ? hourCover(group, hours, slots.map((slot) => slot.start)) : [];
  const fewest = Math.min(...cover.map((hour) => hour.players));
  const hourly = hourTroops(group, hours, slots.map((slot) => slot.start));
  const reserves = group.members.filter((member) => member.reserve).length;
  const [moved, moveAction] = useActionState<ActionState, FormData>(moveBattleGroup, IDLE_STATE);
  const [saved, saveAction] = useActionState<ActionState, FormData>(saveBattleGroup, IDLE_STATE);
  const [removed, removeAction, removing] = useActionState<ActionState, FormData>(removeBattleGroup, IDLE_STATE);
  const [shared, shareAction, sharing] = useActionState<ActionState, FormData>(shareGroupTroops, IDLE_STATE);
  const numbered = group.members.filter((member) => member.troops).length;
  const submit = useSubmitInTransition(saveAction);
  const { guard, element } = useConfirmedSubmit();
  return (
    <li className="flex min-w-0 gap-3 rounded-2xl bg-card-soft p-3 ring-1 ring-line">
      <form action={moveAction} className="flex shrink-0 flex-col items-center gap-0.5">
        <Hidden planId={planId} locale={locale} />
        <input type="hidden" name="id" value={group.id} />
        <button type="submit" name="direction" value="up" className="btn-ghost btn-sm px-2" disabled={position === 0} title="Move the group up" aria-label={`Move ${group.name} up`}>
          <ChevronUp className="size-4" aria-hidden />
        </button>
        <span className="text-[0.6875rem] font-black text-ink-faint tabular" aria-hidden>
          {position + 1}
        </span>
        <button type="submit" name="direction" value="down" className="btn-ghost btn-sm px-2" disabled={position >= count - 1} title="Move the group down" aria-label={`Move ${group.name} down`}>
          <ChevronDown className="size-4" aria-hidden />
        </button>
      </form>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="flex min-w-0 flex-wrap items-center gap-2">
          <KindChip group={group} />
          <span className="min-w-0 text-base font-extrabold wrap-break-word text-ink" dir="auto">
            {group.name}
          </span>
          {group.leaderId && <span className="chip bg-gold-soft text-gold-ink">Leader from the survey</span>}
          <span className="chip bg-card text-ink-muted">
            {group.members.length - reserves} player{group.members.length - reserves === 1 ? "" : "s"}
            {reserves > 0 ? ` + ${reserves} reserve${reserves === 1 ? "" : "s"}` : ""}
          </span>
          {group.ratio && <RatioChip ratio={group.ratio} />}
          {group.holdRatio && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-muted" title="The ratio for the defence afterwards">
              🛡 <RatioChip ratio={group.holdRatio} />
            </span>
          )}
          {group.heroNeeds && <span className="chip bg-gold-soft text-gold-ink">own joiner heroes</span>}
          {hasMinimum(group) && (
            <span className="chip bg-gold-soft text-gold-ink" title="Only troops of at least this tier and Truegold level">
              only {[group.minTier !== "below" ? TIER_NAME[group.minTier] : "", group.minTg > 0 ? tgName(group.minTg) : ""].filter(Boolean).join(" ")}+
            </span>
          )}
          {group.capacity && (
            <span className="chip bg-card text-ink-muted tabular" dir="ltr" title="Troops the rally or garrison holds, and the most one joiner sends">
              {troopsText(group.capacity)}
              {group.maxEach ? ` · max ${troopsText(group.maxEach)}` : ""}
            </span>
          )}
        </p>
        {group.note && (
          <p className="text-sm text-ink-muted" dir="auto">
            {group.note}
          </p>
        )}
        {group.leader && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-ink-muted">
            The leader&apos;s own troops
            <CountChip count={group.leader} />
          </p>
        )}
        {group.members.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {group.members.map((member) => (
              <li
                key={member.id}
                className={clsx("rounded-lg px-2 py-1 text-sm font-bold wrap-break-word ring-1", member.responseId ? "bg-card text-ink ring-line" : "bg-gold-soft text-gold-ink ring-gold/30", member.reserve && "border border-dashed border-ink-faint opacity-80")}
                title={member.responseId ? "From the joiner survey" : "Added by hand"}
                dir="auto"
              >
                {memberLabel(member)}
                {member.reserve && <span className="ms-2 text-xs font-black text-ink-muted uppercase">reserve</span>}
                {member.only && (
                  <span className="ms-2 text-xs font-black text-ink-muted" title={`Sends only ${onlyWords(member.only)}`}>
                    only {member.only.map((type) => TROOP_ICONS[type]).join(" ")}
                  </span>
                )}
                {member.troops ? (
                  <CountChip count={member.troops} className={clsx("ms-2", group.maxEach && countSum(member.troops) > group.maxEach && "rounded-md outline-2 outline-danger")} />
                ) : (
                  member.send && <RatioChip ratio={member.send} className="ms-2" />
                )}
                {member.hold && (
                  <span className="ms-2 inline-flex items-center gap-1" title="What to send for the defence afterwards">
                    🛡 <CountChip count={member.hold} />
                  </span>
                )}
                {(member.hero || member.holdHero) && (
                  <span className="ms-2 text-xs font-black text-primary" title="The hero this player puts first">
                    {[member.hero ? `1st hero: ${heroName(member.hero)}` : "", member.holdHero ? `🛡 ${heroName(member.holdHero)}` : ""].filter(Boolean).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-semibold text-ink-faint">Nobody yet.</p>
        )}
        {cover.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-ink-muted" data-tour="groups-admin-hours" data-group-hours>
            Can play, per hour (UTC):
            {cover.map((hour, at) => (
              <span key={hour.start} className={clsx("rounded-md px-1.5 py-0.5 tabular ring-1", hour.players === fewest && cover.some((other) => other.players > fewest) ? "bg-danger-soft text-danger ring-danger/30" : "bg-card text-ink ring-line")} dir="ltr">
                {slotLabel(slots[at]).split("–")[0]} · {hour.players}
                {hour.reserves > 0 ? ` +${hour.reserves}` : ""}
              </span>
            ))}
          </p>
        )}
        {hourly.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-ink-muted" data-tour="groups-admin-hour-troops" data-group-hour-troops>
            Troops, per hour (UTC):
            {hourly.map((hour, at) => (
              <span key={hour.start} className={clsx("rounded-md px-1.5 py-0.5 tabular ring-1", hour.short === 0 ? "bg-card text-ink ring-line" : hour.reserves >= hour.short ? "bg-gold-soft text-gold-ink ring-gold/30" : "bg-danger-soft text-danger ring-danger/30")}>
                <span dir="ltr">
                  {slotLabel(slots[at]).split("–")[0]} · {troopsText(hour.troops)}
                </span>
                {hour.short > 0 && (hour.reserves >= hour.short ? ", reserves fill it" : `, short by ${troopsText(hour.short - hour.reserves)}`)}
              </span>
            ))}
          </p>
        )}
        {gaps.hero.length + gaps.holdHero.length > 0 && (
          <p className="text-xs font-bold text-danger" data-group-heroes>
            {gaps.hero.length > 0 ? `No player yet for: ${gaps.hero.map(heroName).join(", ")}. ` : ""}
            {gaps.holdHero.length > 0 ? `For the defence: ${gaps.holdHero.map(heroName).join(", ")}. ` : ""}
            Press Work out the numbers, or pick a player on the Place by hand tab.
          </p>
        )}
        {group.members.length > GROUP_JOINERS && (
          <p className="text-xs font-bold text-danger" data-group-crowded>
            A rally or garrison takes {GROUP_JOINERS + 1} players with its leader: this one has {group.members.length} joiners, reserves included.
          </p>
        )}
        {group.members.length > 0 && !(group.ratio && group.capacity) && (
          <p className="rounded-xl bg-gold-soft px-3 py-2 text-xs font-bold text-gold-ink" data-group-unsized>
            No troop numbers yet: this group has no {[group.capacity ? "" : "capacity", group.ratio ? "" : "troop ratio"].filter(Boolean).join(" and no ")}. Add {group.capacity && group.ratio ? "it" : "them"} under Edit or remove, then press Work out the numbers. Automatic placing also leaves a group without a capacity alone.
          </p>
        )}
        <TroopSums group={group} hourly={hourly} />
        {group.ratio && group.capacity && group.members.length > 0 && (
          <form
            action={shareAction}
            onSubmit={(event) => {
              // Numbers typed by hand are replaced: asked first.
              if (numbered > 0) guard(event, `Work out the numbers of “${group.name}” again?`, "Work out", `The numbers of its ${numbered} player${numbered === 1 ? "" : "s"} are replaced.`);
            }}
            className="flex flex-wrap items-center gap-3"
            data-tour="groups-admin-share"
          >
            <Hidden planId={planId} locale={locale} />
            <input type="hidden" name="id" value={group.id} />
            <button type="submit" className="btn-ghost btn-sm" disabled={sharing}>
              {sharing ? "Working out…" : numbered > 0 ? "Work out the numbers again" : "Work out the numbers"}
            </button>
            <Notice state={shared} />
          </form>
        )}
        <details className="group/edit">
          <summary className="cursor-pointer text-sm font-extrabold text-primary">Edit or remove</summary>
          <div className="mt-3 space-y-3">
            <form action={saveAction} onSubmit={submit} className="space-y-3">
              <Hidden planId={planId} locale={locale} />
              <input type="hidden" name="id" value={group.id} />
              <GroupFields id={`group-${group.id}`} group={group} errors={saved.errors} heroes={Object.entries(heroes).map(([hero, name]) => ({ id: hero, name }))} />
              <div className="flex flex-wrap items-center gap-3">
                <SubmitButton>Save</SubmitButton>
                <Notice state={saved} />
              </div>
            </form>
            <form
              action={removeAction}
              onSubmit={(event) => guard(event, `Remove the group “${group.name}”?`, "Remove", group.members.length > 0 ? `Its ${group.members.length} player${group.members.length === 1 ? " is" : "s are"} in no group afterwards.` : undefined)}
              className="flex flex-wrap items-center gap-3"
            >
              <Hidden planId={planId} locale={locale} />
              <input type="hidden" name="id" value={group.id} />
              <button type="submit" className="btn-ghost btn-sm text-danger" disabled={removing}>
                {removing ? "Removing…" : "Remove this group"}
              </button>
              <Notice state={removed} />
            </form>
          </div>
        </details>
        {/* Outside the details: a closed one would hide the question of "Work out the numbers again". */}
        {element}
        {moved.status === "error" && <Notice state={moved} />}
      </div>
    </li>
  );
}
