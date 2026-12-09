// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
"use client";

import clsx from "clsx";
import { ChevronDown, Search, Shield, Swords, Users } from "lucide-react";
import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { format, type Dictionary } from "@/lib/i18n/dictionary";
import { myGroupPlaces } from "@/lib/joiners/actions";
import { allianceCounts, type GroupKind, type GroupTeam, isGroupTeam, FIND_MIN, matchesGroupFilter, playerPlaces, type PublicGroup, type PublicHero, type PublicMember, TEAM_TAG, type TroopCount, type TroopRatio, troopsText } from "@/lib/joiners/groups";
import { TROOP_TYPES } from "@/lib/joiners/survey";
import { TROOP_ICONS } from "../kvk/HeroAvatar";
import { TROOP_PILL } from "../kvk/TroopRatioBar";
import { useDeviceKey } from "../ministry/device-key";

/** The hero to put first: the portrait and "1st hero: Chenko". The portraits are 128px already, so the optimiser is skipped. */
function HeroTag({ hero, dict, marker }: { hero: PublicHero; dict: Dictionary; marker: "hero" | "hold-hero" }) {
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-gold-soft py-0.5 ps-0.5 pe-2.5 text-xs font-extrabold text-gold-ink" {...{ [`data-${marker}`]: "" }}>
      {hero.icon ? (
        <Image src={hero.icon} alt="" width={28} height={28} unoptimized className="size-7 shrink-0 rounded-full border border-gold bg-card object-cover" />
      ) : (
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-gold bg-card" aria-hidden>
          ⭐
        </span>
      )}
      <span className="min-w-0 wrap-break-word" dir="auto">
        {format(dict["joiners.groups.hero"], { hero: hero.name })}
      </span>
    </span>
  );
}

/**
 * One set of troops as three cells of equal width, always infantry, cavalry and archers in that order and each in
 * its own colour (the formations' colours), so the numbers of every player of a card stand under each other like
 * a table. A 0 is dimmed; percentages where there are no numbers. The troop's name shows on hover and is read
 * out by screen readers. Numbers are written the same in every language and browser ("120,000"), so the server's
 * HTML and the browser's agree.
 */
function TroopCells({ ratio, troops, dict }: { ratio: TroopRatio | null; troops: TroopCount | null; dict: Dictionary }) {
  const values = troops ?? ratio;
  if (!values) return null;
  return (
    <span className="grid grid-cols-3 gap-1 font-black tabular" dir="ltr" data-troops={troops ? "" : undefined}>
      {TROOP_TYPES.map((type) => (
        <span key={type} className={clsx("flex min-w-0 flex-wrap items-center justify-center gap-x-1 rounded-lg px-1 py-1.5 text-center text-ink ring-1", TROOP_PILL[type], values[type] === 0 && "opacity-45")} title={dict[`joiners.troop.${type}`]}>
          <span aria-hidden>{TROOP_ICONS[type]}</span>
          <span className="sr-only">{dict[`joiners.troop.${type}`]}</span>
          <span>{troops ? troopsText(troops[type]) : `${values[type]}%`}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * A player's orders in one group, one block per situation: what to send (headed "Attack" for every player of a
 * group that has a defence ratio, "Send" in a group that only attacks or only defends, which never shows a defence)
 * and the hero to put first, then the same for the defence of what the rally took. Each block is a heading line
 * (the hero at its end) over the three troop cells. `fallback` is the group's ratio, shown where the player has
 * no numbers of their own ("Where do I go?").
 */
function Orders({ member, both, fallback = null, dict, className }: { member: PublicMember; /** The group has a defence after its attack: every player's block is then headed "Attack", whether or not they have defence numbers yet. */ both: boolean; fallback?: TroopRatio | null; dict: Dictionary; className?: string }) {
  const send = member.send ?? fallback;
  const attack = member.troops || send || member.hero;
  const defence = both && (member.hold || member.holdHero);
  if (!attack && !defence) return null;
  const heading = "text-[0.6875rem] font-black tracking-wide text-ink-faint uppercase";
  const line = "flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1";
  return (
    <span className={clsx("flex min-w-0 flex-col gap-2 text-xs", className)}>
      {attack && (
        <span className="flex min-w-0 flex-col gap-1">
          {(both || member.hero) && (
            <span className={line}>
              <span className={heading}>{dict[both ? "joiners.groups.attack" : "joiners.groups.send"]}</span>
              {member.hero && <HeroTag hero={member.hero} dict={dict} marker="hero" />}
            </span>
          )}
          <TroopCells ratio={send} troops={member.troops} dict={dict} />
        </span>
      )}
      {defence && (
        <span className="flex min-w-0 flex-col gap-1 border-t border-line pt-2" data-hold>
          <span className={line}>
            <span className={heading}>{dict["joiners.groups.hold"]}</span>
            {member.holdHero && <HeroTag hero={member.holdHero} dict={dict} marker="hold-hero" />}
          </span>
          <TroopCells ratio={null} troops={member.hold} dict={dict} />
        </span>
      )}
    </span>
  );
}

/** A group's chips: its battle alliance, rally or garrison, castle or turret. */
function GroupChips({ group, dict }: { group: PublicGroup; dict: Dictionary }) {
  const Icon = group.kind === "rally" ? Swords : Shield;
  return (
    <>
      {group.team && (
        <span className="chip bg-gold-soft text-gold-ink" dir="ltr">
          {TEAM_TAG[group.team]}
        </span>
      )}
      <span className={clsx("chip", group.kind === "rally" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}>
        <Icon className="size-3.5" aria-hidden />
        {dict[`joiners.groups.${group.kind}`]}
      </span>
      {/* A rally that then defends its target is a garrison too: the chips say what the numbers below show. */}
      {group.kind === "rally" && group.holdRatio && (
        <span className="chip bg-primary-soft text-primary" data-also-garrison>
          <Shield className="size-3.5" aria-hidden />
          {dict["joiners.groups.garrison"]}
        </span>
      )}
      {group.place && <span className="chip bg-card text-ink">{dict[`joiners.groups.${group.place}`]}</span>}
    </>
  );
}

/**
 * The battle's groups as the council published them, names and alliance tags only, in two parts. "Where do I
 * go?" answers for one player: the accounts this browser answered the survey for (looked up on the server by the
 * device key; the list carries no ids) and whoever the typed name finds, each with every group they are in, the
 * troops to send and the hero to put first. Under it every group with its players; one group, one kind or the
 * typed name narrows them in the browser, and the cards start closed (the owner, 9 Dec 2026), so twenty rallies stay
 * one screen.
 */
export function BattleGroups({ groups, battle, dict }: { groups: PublicGroup[]; battle: string; dict: Dictionary }) {
  const deviceKey = useDeviceKey();
  const [mine, setMine] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState("");
  const [kind, setKind] = useState<GroupKind | "">("");
  const [team, setTeam] = useState<GroupTeam | "">("");
  // The cards the visitor opened or closed themselves; the rest follow the rule below.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [, startLoad] = useTransition();
  useEffect(() => {
    if (!deviceKey) return;
    startLoad(async () => {
      const places = await myGroupPlaces(deviceKey);
      setMine(new Set(places));
    });
  }, [deviceKey]);

  const filled = groups.filter((group) => group.members.length > 0);
  const searching = query.trim() !== "";
  const narrowed = searching || only !== "";
  // Closed until tapped; a search or a picked group opens what it shows. The visitor's own tap wins.
  const isOpen = (id: string) => toggled[id] ?? narrowed;
  const shown = filled
    .filter((group) => (!only || group.id === only) && (!kind || group.kind === kind || (kind === "garrison" && group.holdRatio !== null)) && (!team || group.team === team))
    .map((group) => ({ group, members: group.members.map((member, index) => ({ ...member, mine: mine.has(`${group.id}:${index}`) })).filter((member) => matchesGroupFilter(group, member, query)) }))
    .filter(({ members }) => members.length > 0);
  const found = playerPlaces(filled, mine, query);
  const typed = query.trim().length >= FIND_MIN;
  const alliances = allianceCounts(filled);
  const kinds = new Set(filled.map((group) => group.kind));
  const teams = new Set(filled.map((group) => group.team).filter(isGroupTeam));
  const total = filled.reduce((sum, group) => sum + group.members.length, 0);
  const everyone = filled.flatMap((group) => group.members);
  const legend = [everyone.some((member) => member.reserve) && dict["joiners.groups.reserveHint"], everyone.some((member) => member.hold) && dict["joiners.groups.holdHint"], everyone.some((member) => member.hero || member.holdHero) && dict["joiners.groups.heroHint"], dict["joiners.groups.anyHero"]].filter((line): line is string => Boolean(line));

  return (
    <div className="space-y-4">
      <section className="card space-y-4 p-5">
        <div className="min-w-0">
          {/* The page's heading says "Battle groups"; this one says for which battle. */}
          <h2 className="text-lg font-extrabold wrap-break-word text-ink" dir="auto">
            {battle}
          </h2>
          <p className="mt-1 text-sm font-semibold text-ink-muted">{dict["joiners.groups.hint"]}</p>
        </div>
        <div className="space-y-3 rounded-2xl bg-primary-soft p-4 ring-1 ring-primary/30" data-tour="joiners-groups-mine">
          <div>
            <h3 className="text-base font-extrabold text-ink">{dict["joiners.groups.mine.title"]}</h3>
            <p className="mt-0.5 text-sm font-semibold text-ink-muted">{dict["joiners.groups.mine.hint"]}</p>
          </div>
          <label className="relative block min-w-0">
            <span className="sr-only">{dict["joiners.groups.find"]}</span>
            <Search className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input type="search" className="input ps-9" placeholder={dict["joiners.groups.find"]} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          {found.length > 0 && (
            <ul className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2" data-mine>
              {found.map((player) => (
                <li key={`${player.tag ?? ""}:${player.name}`} className="min-w-0 rounded-2xl bg-card p-3 ring-1 ring-line" data-player>
                  <p className="flex min-w-0 flex-wrap items-center gap-2 text-base font-extrabold text-ink">
                    {player.tag && (
                      <span className="shrink-0 text-sm font-black text-ink-muted" dir="ltr">
                        [{player.tag}]
                      </span>
                    )}
                    <span className="min-w-0 wrap-break-word" dir="auto">
                      {player.name}
                    </span>
                    {player.mine && <span className="chip bg-primary text-white">{dict["joiners.groups.you"]}</span>}
                  </p>
                  <ol className="mt-2 space-y-2">
                    {player.places.map(({ group, member }, index) => (
                      <li key={`${group.id}:${index}`} className={clsx("min-w-0 rounded-xl bg-card-soft p-2.5 ring-1 ring-line", member.reserve && "border border-dashed border-ink-faint")} data-place>
                        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <GroupChips group={group} dict={dict} />
                          {member.reserve && <span className="chip bg-card text-ink-muted">{dict["joiners.groups.reserve"]}</span>}
                        </span>
                        <span className="mt-1.5 block text-sm font-extrabold wrap-break-word text-ink" dir="auto">
                          {group.name}
                        </span>
                        {group.note && (
                          <span className="block text-xs wrap-break-word text-ink-muted" dir="auto">
                            {group.note}
                          </span>
                        )}
                        <Orders member={member} both={group.holdRatio !== null} fallback={group.ratio} dict={dict} className="mt-2" />
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          )}
          {typed && found.every((player) => player.mine) && <p className="text-sm font-semibold text-ink-muted">{dict["joiners.groups.mine.none"]}</p>}
        </div>
      </section>

      <section className="card space-y-4 p-5" data-tour="joiners-groups">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-ink">{dict["joiners.groups.all"]}</h3>
          <span className="chip bg-card-soft text-ink-muted tabular" dir="ltr">
            <Users className="size-3.5" aria-hidden />
            {total}
          </span>
        </div>
        {alliances.length > 1 && (
          <div>
            <p className="text-xs font-black tracking-wider text-ink-faint uppercase">{dict["joiners.groups.byAlliance"]}</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {alliances.map(({ tag, count }) => (
                <li key={tag} className="rounded-lg bg-card-soft px-2.5 py-1 text-sm font-bold text-ink ring-1 ring-line" dir="ltr">
                  <span className="text-ink-muted">[{tag}]</span> <span className="tabular">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {(filled.length > 1 || kinds.size > 1 || teams.size > 1) && (
          <div className="flex flex-col gap-2 md:flex-row" data-tour="joiners-groups-find">
            {filled.length > 1 && (
              <select className="input min-w-0 select-chevron md:flex-1" aria-label={dict["joiners.groups.group"]} value={only} onChange={(event) => setOnly(event.target.value)}>
                <option value="">{dict["joiners.groups.all"]}</option>
                {filled.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.members.length})
                  </option>
                ))}
              </select>
            )}
            {kinds.size > 1 && (
              <select className="input min-w-0 select-chevron md:flex-1" aria-label={dict["joiners.groups.kind"]} value={kind} onChange={(event) => setKind(event.target.value === "rally" || event.target.value === "garrison" ? event.target.value : "")}>
                <option value="">{dict["joiners.groups.allKinds"]}</option>
                <option value="rally">{dict["joiners.groups.rally"]}</option>
                <option value="garrison">{dict["joiners.groups.garrison"]}</option>
              </select>
            )}
            {teams.size > 1 && (
              <select className="input min-w-0 select-chevron md:flex-1" aria-label={dict["joiners.groups.team"]} value={team} onChange={(event) => setTeam(isGroupTeam(event.target.value) ? event.target.value : "")}>
                <option value="">{dict["joiners.groups.allTeams"]}</option>
                {[...teams].sort().map((entry) => (
                  <option key={entry} value={entry}>
                    {TEAM_TAG[entry]}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        {legend.length > 0 && (
          <ul className="space-y-1 rounded-xl bg-card-soft px-4 py-3 text-xs font-semibold text-ink-muted" data-legend>
            {legend.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {shown.length === 0 ? (
          <p className="rounded-xl bg-card-soft px-4 py-3 text-sm font-semibold text-ink-muted">{dict["joiners.groups.noMatch"]}</p>
        ) : (
          // While every card is closed they share their row's height; an open one would stretch its closed neighbours.
          <ul className={clsx("grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3", shown.some(({ group }) => isOpen(group.id)) && "items-start")}>
            {shown.map(({ group, members }) => {
              const open = isOpen(group.id);
              return (
                <li key={group.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-card-soft ring-1 ring-line" data-group={group.kind}>
                  <button type="button" className={clsx("flex w-full min-w-0 items-start gap-2 p-3 text-start", !open && "flex-1")} aria-expanded={open} onClick={() => setToggled((current) => ({ ...current, [group.id]: !open }))}>
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <GroupChips group={group} dict={dict} />
                        <span className="chip bg-card text-ink-muted tabular" dir="ltr">
                          <Users className="size-3.5" aria-hidden />
                          {group.members.length}
                        </span>
                      </span>
                      <span className="mt-2 block text-base font-extrabold wrap-break-word text-ink" dir="auto" data-group-name>
                        {group.name}
                      </span>
                      {group.note && (
                        <span className="mt-0.5 block text-sm wrap-break-word text-ink-muted" dir="auto">
                          {group.note}
                        </span>
                      )}
                      {/* One grid for both ratios, so the pills of attack and defence stand under each other. */}
                      {(group.ratio || group.holdRatio) && (
                        <span className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 text-xs">
                          {group.ratio && (
                            <span className="col-span-2 grid grid-cols-subgrid items-center" data-group-ratio>
                              <span className="font-bold text-ink-muted">{dict[group.holdRatio ? "joiners.groups.attack" : "joiners.groups.ratio"]}</span>
                              <TroopCells ratio={group.ratio} troops={null} dict={dict} />
                            </span>
                          )}
                          {group.holdRatio && (
                            <span className="col-span-2 grid grid-cols-subgrid items-center">
                              <span className="font-bold text-ink-muted">{dict["joiners.groups.hold"]}</span>
                              <TroopCells ratio={group.holdRatio} troops={null} dict={dict} />
                            </span>
                          )}
                        </span>
                      )}
                    </span>
                    <ChevronDown className={clsx("mt-1 size-5 shrink-0 text-ink-faint transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
                  </button>
                  {/* Closed cards keep their players in the page (hidden), so the browser's own find and translation still reach them. */}
                  <ul className="space-y-2 px-3 pb-3" hidden={!open}>
                    {members.map((member, index) => (
                      <li key={index} className={clsx("min-w-0 rounded-xl p-3 text-sm shadow-sm", member.reserve ? "border-2 border-dashed border-ink-faint/60" : "ring-1", member.mine ? "bg-primary-soft text-ink ring-primary/50" : "bg-card text-ink ring-line")}>
                        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                          {member.tag && (
                            <span className="shrink-0 text-xs font-black text-ink-muted" dir="ltr">
                              [{member.tag}]
                            </span>
                          )}
                          <span className="min-w-0 font-extrabold wrap-break-word" dir="auto">
                            {member.name}
                          </span>
                          {(member.reserve || member.mine) && (
                            <span className="ms-auto flex items-center gap-1.5">
                              {member.reserve && (
                                <span className="chip bg-card-soft text-ink-muted" data-reserve>
                                  {dict["joiners.groups.reserve"]}
                                </span>
                              )}
                              {member.mine && <span className="chip bg-primary text-white">{dict["joiners.groups.you"]}</span>}
                            </span>
                          )}
                        </span>
                        {/* A reserve without numbers of their own is shown the group's ratio: what to bring when they step in. */}
                        <Orders member={member} both={group.holdRatio !== null} fallback={member.reserve ? group.ratio : null} dict={dict} className="mt-2" />
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
