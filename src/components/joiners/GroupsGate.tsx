// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getHeroes } from "@/lib/data";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { pick } from "@/lib/i18n/localized";
import { groupsOut, type PublicHero, publicGroups } from "@/lib/joiners/groups";
import { readGroups } from "@/lib/joiners/groups-store";
import { joinerAccess } from "@/lib/joiners/state";
import { LockButton } from "../kvk/LockButton";
import { UnlockCard } from "../kvk/UnlockCard";
import { BattleGroups } from "./BattleGroups";

/**
 * Reads the battle-plan cookie (request time, so it renders inside
 * <Suspense>) and shows the password form, the groups the council published
 * for the active battle (names and alliance tags only), or that there are
 * none yet. The plan's password never reaches a component.
 */
export async function GroupsGate({ dict, locale }: { dict: Dictionary; locale: string }) {
  const access = await joinerAccess(locale);
  if (!access.battle) return <Note text={dict["joiners.groups.none"]} />;
  if (!access.unlocked) return <UnlockCard dict={dict} />;

  const stored = await readGroups(access.battle.planId);
  // The heroes players are asked to put first: the name in the visitor's language and the portrait.
  const named = stored.groups.some((group) => group.members.some((member) => member.hero || member.holdHero)) ? new Map((await getHeroes()).map((hero) => [hero.id, { name: pick(hero.name, locale), icon: hero.iconUrl }])) : new Map<string, PublicHero>();
  return (
    <div className="space-y-4">
      {groupsOut(stored) ? <BattleGroups groups={publicGroups(stored, new Set(), (id) => named.get(id) ?? null)} battle={pick(access.battle.title, locale)} dict={dict} /> : <Note text={dict["joiners.groups.none"]} />}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <Link href={`/${locale}/kvk/joiners`} className="inline-flex items-center gap-1.5 text-sm font-extrabold text-primary hover:underline">
          {dict["joiners.groups.survey"]}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
        </Link>
        <LockButton label={dict["kvk.lock"]} />
      </div>
    </div>
  );
}

function Note({ text }: { text: string }) {
  return (
    <p className="card mx-auto max-w-md px-5 py-8 text-center font-semibold text-ink-muted" data-tour="groups-none">
      <span className="mb-2 block text-4xl" aria-hidden>
        🛡️
      </span>
      {text}
    </p>
  );
}

export function GroupsGateSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-hidden>
      <div className="card h-28 bg-card-soft" />
      <div className="card h-72 bg-card-soft" />
    </div>
  );
}
