// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Metadata } from "next";
import Link from "next/link";
import { locale as rootLocale } from "next/root-params";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminContentSkeleton } from "@/components/admin/AdminShell";
import { JoinerOverview } from "@/components/admin/JoinerOverview";
import { AnswerList, type AnswerRow, ClearAnswers, SurveySettingsForm } from "@/components/admin/JoinersAdmin";
import { LanguagePicker } from "@/components/admin/LanguagePicker";
import { PendingRefresher } from "@/components/admin/PendingRefresher";
import { TranslationForm } from "@/components/admin/TranslationForm";
import { AdminSection, EmptyRow } from "@/components/admin/ui";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { getJoinersAdmin } from "@/lib/admin/joiners-data";
import { introSourceFor, parseEditLang, pendingNote } from "@/lib/admin/translation";
import { marchText, troopsText } from "@/lib/joiners/groups";
import { adminPath } from "@/lib/auth/paths";
import { hasRole } from "@/lib/auth/roles";
import { requireEditor } from "@/lib/auth/server";
import { getTranslationSettings } from "@/lib/config/settings";
import { getLanguages } from "@/lib/data";
import { pick } from "@/lib/i18n/localized";
import { takesAnswers } from "@/lib/joiners/state";
import { MAX_RESPONSES_PER_PLAN, NOTICE_MAX, summarise } from "@/lib/joiners/survey";
import { formatUtcRange, MINUTE } from "@/lib/time";

export const metadata: Metadata = { title: "Joiner survey" };

export default async function AdminJoinersPage({ searchParams }: PageProps<"/[locale]/admin/joiners">) {
  const locale = await rootLocale();
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <Joiners locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

const DATE = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const NUMBER = new Intl.NumberFormat("en-GB");

async function Joiners({ locale, searchParams }: { locale: string; searchParams: PageProps<"/[locale]/admin/joiners">["searchParams"] }) {
  const user = await requireEditor(locale);
  if (!user) return null;
  await connection();
  const [data, languages, query, translation] = await Promise.all([getJoinersAdmin(), getLanguages(), searchParams, getTranslationSettings()]);
  if (!data) return null;
  const { survey, responses, catalogue } = data;

  if (!survey) {
    return (
      <div className="space-y-5">
        <SectionTitle icon="🤝" title="Joiner survey" />
        <EmptyRow>
          No battle plan is active, so there is no battle to ask about. Activate a plan under{" "}
          <Link href={adminPath(locale, "/kvk")} className="font-extrabold text-primary underline">
            Battle plans
          </Link>{" "}
          first.
        </EmptyRow>
      </div>
    );
  }

  const { battle, hours, settings } = survey;
  const heroes = survey.heroes.map((hero) => ({ id: hero.id, name: pick(hero.name, "en") }));
  const summary = summarise(responses, hours.slots, heroes.map((hero) => hero.id));
  const first = hours.slots[0];
  const last = hours.slots[hours.slots.length - 1];
  const open = takesAnswers(survey, new Date());
  // The note is translated like the plan's intro: the picker opens one language's text for a correction.
  const enabled = languages.filter((language) => language.enabled);
  const lang = data.notice ? parseEditLang(typeof query.lang === "string" ? query.lang : "en", enabled.map((language) => language.code)) : "en";
  const language = enabled.find((entry) => entry.code === lang);
  const rows: AnswerRow[] = responses.map((response) => ({
    id: response.id,
    name: `${response.allianceTag ? `[${response.allianceTag}] ` : ""}${response.gameName}`,
    governorId: response.governorId,
    allianceTag: response.allianceTag,
    verified: response.verified,
    power: response.power ? NUMBER.format(response.power) : null,
    hours: response.hours,
    troops: response.troops,
    heroes: response.heroes,
    autoHelp: response.autoHelp,
    march: response.marchCapacity ? marchText(response.marchCapacity, response.marchBuff) : null,
    rally: response.rallyCapacity ? troopsText(response.rallyCapacity) : null,
    note: response.note,
  }));

  return (
    <div className="space-y-5">
      <SectionTitle icon="🤝" title="Joiner survey" />
      <p className="text-sm font-semibold text-ink-muted">
        Before a battle, players say which hours they can play, which troops they have and which of the joiner heroes they have ready. The page is behind the battle
        plan&apos;s password, so it needs no password of its own. Every battle plan has its own survey: when another plan becomes active, a fresh one starts.
      </p>
      {!data.available && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-bold text-danger">The joiner survey needs the database (migration 0032). Until then it stays closed.</p>}

      <section className="card space-y-2 p-5" data-tour="joiners-admin-battle">
        <p className="flex flex-wrap items-center gap-2">
          <span className={open ? "chip bg-success-soft text-success" : "chip bg-card-soft text-ink-muted"}>{open ? "Open for answers" : settings.open ? "Closed: the battle is over" : "Closed"}</span>
          <span className="chip bg-card-soft text-ink-muted">{battle.eventType === "kvk" ? "KvK" : "Castle battle"}</span>
          {hours.day !== null && first && last ? (
            <span className="chip bg-card-soft text-ink-muted">
              {DATE.format(new Date(hours.day))} · {formatUtcRange(new Date(hours.day + first.start * MINUTE), new Date(hours.day + last.end * MINUTE))}
            </span>
          ) : (
            <span className="chip bg-gold-soft text-gold-ink">The plan has no battle time yet: the usual 12:00–17:00 UTC is asked</span>
          )}
        </p>
        <h2 className="text-lg font-extrabold wrap-break-word text-ink">{pick(battle.title, "en")}</h2>
        <p className="text-sm text-ink-muted">
          The hours players tick are the battle&apos;s start to its end in one-hour steps, as set in the battle plan. Players open the survey at{" "}
          <Link href={`/${locale}/kvk/joiners`} className="font-extrabold text-primary underline">
            KvK → Joiner survey
          </Link>
          .
        </p>
      </section>

      {data.notice && (
        <div data-tour="joiners-admin-language">
          <LanguagePicker languages={enabled} current={lang} href={adminPath(locale, "/joiners")} />
        </div>
      )}
      {data.notice && lang !== "en" && language && (
        <AdminSection title={`Note to players · ${language.nativeName}`}>
          <PendingRefresher active={data.notice.pending && !translation.paused} />
          <p className="mb-3 rounded-xl bg-card-soft px-3 py-2 text-sm font-bold text-ink-muted">
            A correction saved here applies to {language.nativeName} only and is kept until the English note changes again. Keep {"{{when}}"}, {"{{date}}"}, {"{{time}}"} and {"{{utc}}"} as they are.
            {data.notice.pending && pendingNote(translation.paused)}
          </p>
          <TranslationForm
            key={lang}
            locale={locale}
            planId={battle.planId}
            table="kvk_joiner_notices"
            id={data.notice.id}
            column="intro"
            lang={lang}
            langLabel={language.nativeName}
            label="Note to players (Markdown)"
            english={settings.notice}
            value={introSourceFor({ intro: data.notice.intro, introSources: data.notice.introSource }, lang)}
            pending={data.notice.pending}
            multiline
            markdown
            maxLength={NOTICE_MAX}
          />
        </AdminSection>
      )}

      <section className="card flex flex-wrap items-center justify-between gap-3 p-5" data-tour="joiners-admin-groups">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold text-ink">Battle groups</h2>
          <p className="mt-1 text-sm text-ink-muted">Sort the players into rallies and garrisons, add the ones who only answered in the game chat, and publish the groups to the players.</p>
        </div>
        <Link href={adminPath(locale, "/joiners/groups")} className="btn-primary btn-sm">
          Open the groups
        </Link>
      </section>

      <AdminSection title="Survey settings" tour="joiners-admin-settings">
        <SurveySettingsForm
          planId={battle.planId}
          settings={settings}
          catalogue={catalogue.map((hero) => ({ id: hero.id, name: pick(hero.name, "en"), iconUrl: hero.iconUrl, troopType: hero.troopType }))}
          locale={locale}
        />
      </AdminSection>

      <AdminSection title={`Overview · ${summary.total} can play${summary.away > 0 ? ` · ${summary.away} can’t` : ""}`} hint="Counted over the players who can play; those who answered that they can’t are left out. A player counts once in each troop type’s column; “Best of any type” counts each player once, by the highest they have." tour="joiners-admin-overview">
        <JoinerOverview summary={summary} slots={hours.slots} heroes={heroes} />
      </AdminSection>

      <AdminSection title="Answers" hint={`One answer per Governor ID, at most ${MAX_RESPONSES_PER_PLAN}. A sent answer is final for the player: when their availability changes, remove the answer here and they can give it again.`} tour="joiners-admin-answers">
        <div className="space-y-4">
          <p className="flex flex-wrap gap-x-2 gap-y-3">
            <a href={adminPath(locale, "/joiners/export")} className="btn-ghost btn-sm" data-tour="joiners-admin-export">
              Download as a sheet (CSV)
            </a>
            <Link href={adminPath(locale, "/joiners/print")} className="btn-ghost btn-sm" data-tour="joiners-admin-print">
              Print or save as PDF
            </Link>
          </p>
          <AnswerList rows={rows} slots={hours.slots} heroes={heroes} alliances={summary.alliances.map(({ tag }) => tag)} locale={locale} />
        </div>
      </AdminSection>

      {hasRole(user.role, "admin") && (
        <AdminSection title="Start clean" hint="For administrators, after a test: removes every answer of this battle's survey. It can't be undone." tour="joiners-admin-clean">
          <ClearAnswers planId={battle.planId} count={responses.length} locale={locale} />
        </AdminSection>
      )}
    </div>
  );
}
