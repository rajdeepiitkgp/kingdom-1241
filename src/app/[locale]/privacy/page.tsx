import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import type { ReactNode } from "react";
import { PageGuide } from "@/components/tour/PageGuide";
import { PageHeader } from "@/components/ui/SectionTitle";
import type { UiKey } from "@/content/seed/ui-strings";
import { getSettings } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { PRIVACY_TOUR } from "@/lib/tour/privacy";

/** The interface strings this page and its components use; tests/architecture/page-strings.test.ts keeps the list right. */
const PAGE_STRINGS = ["home", "privacy", "tour.*", "tour.privacy"];

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await rootLocale(), PAGE_STRINGS);
  return { title: dict["privacy.title"] };
}

const SHORT: UiKey[] = ["privacy.short.1", "privacy.short.2", "privacy.short.3"];
const SERVICES: UiKey[] = ["privacy.services.vercel", "privacy.services.supabase", "privacy.services.mightpulse", "privacy.services.anthropic", "privacy.services.discord"];
const KEPT: UiKey[] = ["privacy.keep.feedback", "privacy.keep.joiners", "privacy.keep.ministry", "privacy.keep.rooms", "privacy.keep.backups"];

/**
 * What the site keeps about a visitor, in plain words: what stays on the
 * device, what the forms ask for and who sees it, the services the site runs
 * on, how long things are kept and whom to ask. Every sentence states what
 * the code does (the prune rules, the forms, the analytics guard): change
 * the text with the feature. It names no person: the contact is a moderator
 * in the game or on Discord (the invite the administrators set for this page,
 * else the kingdom's).
 */
export default async function PrivacyPage() {
  const locale = await rootLocale();
  const [dict, settings] = await Promise.all([getDictionary(locale, PAGE_STRINGS), getSettings()]);

  // The contact server the administrators set for this page, else the kingdom's; each button says which one it opens.
  const discord = settings.privacyDiscordUrl
    ? { url: settings.privacyDiscordUrl, label: dict["privacy.contact.discord"] }
    : settings.discordInviteUrl
      ? { url: settings.discordInviteUrl, label: dict["home.joinDiscord"] }
      : null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader icon="🔒" title={dict["privacy.title"]} subtitle={dict["privacy.subtitle"]} guide={<PageGuide tour={PRIVACY_TOUR} dict={dict} />} />
      <div className="space-y-4">
        <section className="card border-2 border-primary/30 p-5 md:p-6" aria-labelledby="privacy-short" data-tour="privacy-short">
          <Heading id="privacy-short">{dict["privacy.short.title"]}</Heading>
          <List items={SHORT.map((key) => dict[key])} mark="✓" />
        </section>

        <Part id="privacy-device" icon="📱" title={dict["privacy.device.title"]}>
          <p>{dict["privacy.device.body"]}</p>
        </Part>

        <Part id="privacy-forms" tour="privacy-forms" icon="📝" title={dict["privacy.forms.title"]}>
          <p>{dict["privacy.forms.body"]}</p>
          <p>{dict["privacy.forms.chat"]}</p>
          <p>{dict["privacy.forms.moderators"]}</p>
        </Part>

        <Part id="privacy-visits" icon="📊" title={dict["privacy.visits.title"]}>
          <p>{dict["privacy.visits.counts"]}</p>
          <p>{dict["privacy.visits.security"]}</p>
        </Part>

        <Part id="privacy-services" icon="🧰" title={dict["privacy.services.title"]}>
          <p>{dict["privacy.services.intro"]}</p>
          <List items={SERVICES.map((key) => dict[key])} />
        </Part>

        <Part id="privacy-keep" tour="privacy-keep" icon="🗓️" title={dict["privacy.keep.title"]}>
          <List items={KEPT.map((key) => dict[key])} />
        </Part>

        <section className="card bg-gold-soft p-5 md:p-6" aria-labelledby="privacy-contact" data-tour="privacy-contact">
          <Heading id="privacy-contact">{dict["privacy.contact.title"]}</Heading>
          <p className="mt-2 text-sm font-semibold text-ink">{dict["privacy.contact.body"]}</p>
          {discord && (
            <a href={discord.url} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm mt-4">
              {discord.label}
            </a>
          )}
        </section>
      </div>
    </div>
  );
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-lg font-black text-ink">
      {children}
    </h2>
  );
}

/** `tour`: the marker of a card the page's guided tour stops at. */
function Part({ id, icon, title, tour, children }: { id: string; icon: string; title: string; tour?: string; children: ReactNode }) {
  return (
    <section className="card p-5 md:p-6" aria-labelledby={id} data-tour={tour}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary-soft text-xl" aria-hidden>
          {icon}
        </span>
        <Heading id={id}>{title}</Heading>
      </div>
      <div className="mt-3 space-y-3 text-sm font-semibold text-ink-muted">{children}</div>
    </section>
  );
}

function List({ items, mark = "•" }: { items: string[]; mark?: string }) {
  return (
    <ul className="mt-3 space-y-2 text-sm font-semibold text-ink-muted">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span className="shrink-0 font-black text-primary" aria-hidden>
            {mark}
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}
