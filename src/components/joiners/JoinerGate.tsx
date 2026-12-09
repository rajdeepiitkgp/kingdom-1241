// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { ArrowRight, Castle, Megaphone, Swords, Users } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { getAlliances, getSettings } from "@/lib/data";
import { markdownToHtml } from "@/lib/html";
import { format, type Dictionary } from "@/lib/i18n/dictionary";
import { pick } from "@/lib/i18n/localized";
import { hasBattleTokens } from "@/lib/kvk/battle-tokens";
import { translatedNotice } from "@/lib/joiners/notice";
import { readNotice } from "@/lib/joiners/notice-store";
import { groupsOut } from "@/lib/joiners/groups";
import { readGroups } from "@/lib/joiners/groups-store";
import { SurveyDeadline } from "./SurveyDeadline";
import { joinerAccess, surveyOf, takesAnswers } from "@/lib/joiners/state";
import { mightPulseConfigured } from "@/lib/retro/mightpulse";
import { formatUtcRange, MINUTE } from "@/lib/time";
import { prepareRichText, RichText } from "../content/RichText";
import { LiveIntro } from "../kvk/LiveIntro";
import { LockButton } from "../kvk/LockButton";
import { UnlockCard } from "../kvk/UnlockCard";
import { JoinerSurvey } from "./JoinerSurvey";

/**
 * Reads the battle-plan cookie (request time, so it renders inside
 * <Suspense>) and shows the password form, the battle's survey, or that none
 * is open. The plan's password never reaches a component.
 */
export async function JoinerGate({ dict, locale }: { dict: Dictionary; locale: string }) {
  const access = await joinerAccess(locale);
  if (!access.battle) return <Note text={dict["joiners.none"]} />;
  if (!access.unlocked) return <UnlockCard dict={dict} />;

  // Whether the survey still takes answers depends on the clock.
  await connection();
  const [{ survey }, stored] = await Promise.all([surveyOf(access.battle), readGroups(access.battle.planId)]);
  // The council's groups have their own page (/kvk/groups); once published, a line here leads to it, also after the survey has closed.
  const groups = groupsOut(stored) ? <GroupsLink dict={dict} locale={locale} /> : null;
  if (!takesAnswers(survey, new Date())) {
    return (
      <div className="space-y-4">
        {groups}
        <Note text={dict["joiners.none"]} />
        {/* A div: the lock button is a form, which a paragraph can't hold. */}
        <div className="text-center">
          <LockButton label={dict["kvk.lock"]} />
        </div>
      </div>
    );
  }
  const markdown = survey.settings.notice;
  const [alliances, settings, storedNotice] = await Promise.all([getAlliances(), getSettings(), markdown ? readNotice(survey.battle.planId) : null]);
  // The visitor's language from the translated copy; else the Markdown from the admin page. Sanitised here and again by RichText.
  const notice = markdown ? (translatedNotice(storedNotice, markdown, locale) ?? markdownToHtml(markdown)) : "";
  const { battle, hours } = survey;
  const kvk = battle.eventType === "kvk";
  // Server-rendered dates are formatted in UTC (hydration safety).
  const battleDate = hours.day === null ? null : new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(hours.day));
  const first = hours.slots[0];
  const last = hours.slots[hours.slots.length - 1];
  const window = hours.day !== null && first && last ? formatUtcRange(new Date(hours.day + first.start * MINUTE), new Date(hours.day + last.end * MINUTE)) : null;

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden p-5 md:p-7" data-tour="joiners-battle">
        <div className="pointer-events-none absolute -inset-e-12 -top-12 size-44 rounded-full bg-gold/25 blur-2xl" aria-hidden />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="flex min-w-0 flex-wrap items-center gap-2">
              <span className={kvk ? "chip bg-danger-soft text-danger" : "chip bg-gold-soft text-gold-strong"}>
                {kvk ? <Swords className="size-3.5" aria-hidden /> : <Castle className="size-3.5" aria-hidden />}
                {dict[`kvk.event.${battle.eventType}`]}
              </span>
              {battleDate && <span className="chip bg-card-soft text-ink-muted">{format(dict["retro.battleOn"], { date: battleDate })}</span>}
              {window && (
                <span className="chip bg-card-soft text-ink-muted" dir="ltr">
                  {window}
                </span>
              )}
            </p>
            <LockButton label={dict["kvk.lock"]} />
          </div>
          <h2 className="text-2xl/tight font-black wrap-break-word text-ink" dir="auto">
            {pick(battle.title, locale)}
          </h2>
          <p className="text-sm font-semibold text-ink-muted">{dict["joiners.how"]}</p>
          {survey.settings.deadline && <SurveyDeadline deadline={survey.settings.deadline} locale={locale} dict={dict} />}
          {notice && (
            // The council's note, translated like the plan's intro (English while a translation is still on its way).
            <div className="rounded-2xl bg-card-soft px-4 py-3 ring-1 ring-line" data-tour="joiners-notice" dir="auto">
              <p className="flex items-center gap-1.5 text-xs font-black tracking-wider text-gold-strong uppercase">
                <Megaphone className="size-4 shrink-0" aria-hidden />
                {dict["joiners.notice"]}
              </p>
              {/* {{when}} / {{date}} / {{time}} / {{utc}} are filled in per visitor, as in the plan's intro (battle-tokens.ts). */}
              {hasBattleTokens(notice) ? (
                <LiveIntro html={prepareRichText(notice)} battleAt={battle.battleAt} locale={locale} className="mt-2 text-sm" />
              ) : (
                <RichText html={notice} className="mt-2 text-sm" />
              )}
            </div>
          )}
        </div>
      </section>

      {groups}

      <JoinerSurvey
        planId={battle.planId}
        hours={hours}
        heroes={survey.heroes.map((hero) => ({ id: hero.id, name: pick(hero.name, locale), iconUrl: hero.iconUrl, troopType: hero.troopType }))}
        alliances={alliances.filter((a) => a.published).map((a) => ({ tag: a.tag, name: a.name }))}
        kingdom={settings.kingdomNumber}
        lookupEnabled={mightPulseConfigured()}
        dict={dict}
        locale={locale}
      />
    </div>
  );
}

/** One slim line that leads to the battle groups, so the survey page stays short. */
function GroupsLink({ dict, locale }: { dict: Dictionary; locale: string }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-2 border-primary/40 bg-primary-soft px-5 py-4" data-tour="joiners-groups-link">
      <p className="flex min-w-0 items-center gap-2 text-sm font-extrabold text-ink">
        <Users className="size-5 shrink-0 text-primary" aria-hidden />
        {dict["joiners.groups.out"]}
      </p>
      <Link href={`/${locale}/kvk/groups`} className="btn-primary">
        {dict["joiners.groups.open"]}
        <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
      </Link>
    </div>
  );
}

function Note({ text }: { text: string }) {
  return (
    <p className="card mx-auto max-w-md px-5 py-8 text-center font-semibold text-ink-muted" data-tour="joiners-none">
      <span className="mb-2 block text-4xl" aria-hidden>
        🤝
      </span>
      {text}
    </p>
  );
}

export function JoinerGateSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-hidden>
      <div className="card h-40 bg-card-soft" />
      <div className="card h-72 bg-card-soft" />
    </div>
  );
}
