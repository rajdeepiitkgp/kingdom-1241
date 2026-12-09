// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Metadata } from "next";
import Link from "next/link";
import { locale as rootLocale } from "next/root-params";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminContentSkeleton } from "@/components/admin/AdminShell";
import { AddGroupForm, AutoPlaceForm, ChangePlayerForm, GroupList, PlaceForm, type PlayerRow, HeroNeedsForm, NumbersForm, PublishBar, SurveyLeadersForm } from "@/components/admin/JoinerGroupsAdmin";
import { AdminSection, EmptyRow } from "@/components/admin/ui";
import { StatusTabs } from "@/components/kvk/StatusTabs";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { getJoinerGroupsAdmin } from "@/lib/admin/joiner-groups-data";
import { adminPath } from "@/lib/auth/paths";
import { requireEditor } from "@/lib/auth/server";
import { pick } from "@/lib/i18n/localized";
import { groupCounts, groupsChat, MAX_GROUPS, memberCount, teamCounts, unplaced } from "@/lib/joiners/groups";
import { cantPlay } from "@/lib/joiners/survey";
import { marchWithBuff } from "@/lib/joiners/survey";

export const metadata: Metadata = { title: "Battle groups" };

export default async function AdminJoinerGroupsPage() {
  const locale = await rootLocale();
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <Groups locale={locale} />
    </Suspense>
  );
}

/**
 * Who joins whose rally or garrison in the active battle: the council's
 * groups, filled from the joiner survey's answers and by hand, and shown to
 * the players once published.
 */
async function Groups({ locale }: { locale: string }) {
  const user = await requireEditor(locale);
  if (!user) return null;
  await connection();
  const data = await getJoinerGroupsAdmin();
  if (!data) return null;
  const back = (
    <Link href={adminPath(locale, "/joiners")} className="btn-ghost btn-sm">
      ← Joiner survey
    </Link>
  );

  if (!data.survey) {
    return (
      <div className="space-y-5">
        <SectionTitle icon="⚔️" title="Battle groups" action={back} />
        <EmptyRow>
          No battle plan is active, so there is no battle to make groups for. Activate a plan under{" "}
          <Link href={adminPath(locale, "/kvk")} className="font-extrabold text-primary underline">
            Battle plans
          </Link>{" "}
          first.
        </EmptyRow>
      </div>
    );
  }

  const { survey, groups, responses, leaders, surveyLeaders } = data;
  const { battle, hours } = survey;
  const placed = memberCount(groups);
  const inGroups = groupCounts(groups);
  const players: PlayerRow[] = responses
    .filter((response) => !cantPlay(response))
    .map((response) => ({ id: response.id, name: response.gameName, allianceTag: response.allianceTag, hours: response.hours, troops: response.troops, heroes: response.heroes, autoHelp: response.autoHelp, march: marchWithBuff(response.marchCapacity, response.marchBuff), groups: inGroups.get(response.id) ?? 0 }));
  const waiting = unplaced(responses, groups).length;
  const heroNames = Object.fromEntries(data.heroes.map((hero) => [hero.id, hero.name]));
  const teams = teamCounts(groups);
  // The forms start clean after every change to the groups.
  const version = `${placed}:${groups.groups.length}:${waiting}`;

  return (
    <div className="space-y-5">
      <SectionTitle icon="⚔️" title="Battle groups" action={back} />
      <p className="text-sm font-semibold text-ink-muted">
        Who joins whose rally or garrison in <span className="font-extrabold text-ink">{pick(battle.title, "en")}</span>. Make a group for each rally leader and each garrison, then put players into them: from the joiner
        survey&apos;s answers, or by typing the names of players who only answered in the game chat. A player may be in several groups. Whoever is in no group is placed on the day. The groups belong to this battle plan: another plan starts with none.
      </p>
      {!data.available && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-bold text-danger">The battle groups need the database. Until then nothing can be saved.</p>}

      {groups.autoAt && !groups.published && (
        <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-bold text-gold-ink" data-tour="groups-admin-deadline">
          The survey&apos;s deadline has passed, and the site placed the players once by itself (where a group said how many troops it holds). This is a draft: correct it, then publish on the Groups tab. Players see nothing until then.
        </p>
      )}
      {!groups.autoAt && survey.settings.deadline && (
        <p className="rounded-xl bg-card-soft px-3 py-2 text-sm font-semibold text-ink-muted" data-tour="groups-admin-deadline">
          When the survey&apos;s deadline has passed, the first look at this page places the players once by itself, as a draft. Get the groups ready before: who leads, their order, capacity, ratio and the least troop quality. Nothing is published by it.
        </p>
      )}
      <StatusTabs
        label="Battle groups"
        tour="groups-admin-tabs"
        tabs={[
          {
            id: "groups",
            icon: "⚔️",
            label: `Groups (${groups.groups.length})`,
            content: (
              <>
              <AdminSection
                title={`Groups · ${groups.groups.length} of ${MAX_GROUPS} · ${placed} place${placed === 1 ? "" : "s"} filled · ${waiting} survey player${waiting === 1 ? "" : "s"} in no group`}
                hint="In the order players see them: the arrows move a group up or down. A gold name was added by hand, the others come from the joiner survey."
                tour="groups-admin-list"
              >
                <div className="space-y-4">
                  {teams.kvk + teams.tmp > 0 && (
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink" data-tour="groups-admin-teams">
                      <span className="text-ink-muted">Places per battle alliance:</span>
                      <span className="chip bg-gold-soft text-gold-ink">[KvK] {teams.kvk}</span>
                      <span className="chip bg-gold-soft text-gold-ink">[TMP] {teams.tmp}</span>
                      {teams.none > 0 && <span className="chip bg-card-soft text-ink-muted">not said {teams.none}</span>}
                    </p>
                  )}
                  <PublishBar planId={battle.planId} locale={locale} published={groups.published} placed={placed} chat={groupsChat(groups)} />
                  <NumbersForm planId={battle.planId} locale={locale} exact={groups.exact === true} />
                  <GroupList planId={battle.planId} locale={locale} groups={groups.groups} hours={Object.fromEntries(responses.map((response) => [response.id, response.hours]))} slots={hours.slots} needs={groups.heroes} heroes={heroNames} />
                  {groups.published && (
                    <p className="text-sm text-ink-muted">
                      Players see them at{" "}
                      <Link href={`/${locale}/kvk/groups`} className="font-extrabold text-primary underline">
                        KvK → Battle groups
                      </Link>
                      , with names and alliance tags only.
                    </p>
                  )}
                </div>
              </AdminSection>
              </>
            ),
          },
          {
            id: "leaders",
            icon: "👑",
            label: `Leaders (${surveyLeaders.length})`,
            content: (
              <>
                <AdminSection
                  title="Rally leaders of the survey"
                  hint="Players who ticked that they can lead a rally. Tick who really leads one in this battle; the others stay joiners."
                  tour="groups-admin-survey-leaders"
                >
                  <SurveyLeadersForm planId={battle.planId} locale={locale} leaders={surveyLeaders} version={`${groups.groups.length}:${surveyLeaders.map((row) => `${row.id}${row.group ? "g" : row.declined ? "d" : ""}`).join(",")}`} />
                </AdminSection>
                <AdminSection title="Joiner heroes" hint="The heroes every attack and every defence should have among its first four joiners. Optional: with none picked, nobody is told which hero to bring." tour="groups-admin-heroes">
                  <HeroNeedsForm planId={battle.planId} locale={locale} needs={groups.heroes} heroes={data.heroes} version={JSON.stringify(groups.heroes ?? null)} />
                </AdminSection>
              <AdminSection title="Add a group" tour="groups-admin-new">
                <AddGroupForm planId={battle.planId} locale={locale} leaders={leaders} count={groups.groups.length} heroes={data.heroes} />
              </AdminSection>
              </>
            ),
          },
          {
            id: "auto",
            icon: "🪄",
            label: "Place automatically",
            content: (
              <>
              <AdminSection
                title="Place players automatically"
                hint="Fills the groups from the joiner survey in the order of the list on the Groups tab, so put the strongest leaders first. Each group gets the players who can send the most troops, so it needs as few joiners as possible and the others are free for more rallies. A group counts as full when the players who can play an hour could fill it in every hour of the battle. Then the numbers are worked out. Change anything by hand afterwards."
                tour="groups-admin-auto"
              >
                <AutoPlaceForm planId={battle.planId} locale={locale} players={players} skip={groups.skip} sized={groups.groups.filter((group) => group.capacity).length} placed={players.filter((row) => row.groups > 0).length} version={`${version}:${groups.skip.length}`} />
              </AdminSection>
              </>
            ),
          },
          {
            id: "hand",
            icon: "✋",
            label: "Place by hand",
            content: (
              <>
              <AdminSection
                title="Put players into a group"
                hint="Narrow the survey's players by what they have, tick them, type names, or both, then pick the group. A player can be in several groups; in one group they are listed once."
                tour="groups-admin-place"
              >
                <PlaceForm planId={battle.planId} locale={locale} groups={groups.groups} players={players} slots={hours.slots} version={version} />
              </AdminSection>
              <AdminSection title="Change a player's place" hint="Move one place of a player to another group, take it out, or give the player their own troops to send. Taken out of every group, a survey player is back among those in no group; a name added by hand is gone." tour="groups-admin-move">
                <ChangePlayerForm planId={battle.planId} locale={locale} groups={groups.groups} version={version} needs={groups.heroes} heroes={heroNames} />
              </AdminSection>
              </>
            ),
          },
        ]}
      />
    </div>
  );
}
