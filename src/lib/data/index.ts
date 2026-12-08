import { readFileSync } from "node:fs";
import { cacheLife, cacheTag } from "next/cache";
import { buildSeedContent, SEED_LANGUAGES, SEED_SETTINGS } from "@/content/seed";
import { readConfig } from "@/lib/config/app-config";
import { giftCodeState } from "@/lib/gift-codes/sync-plan";
import { uiTextsFor } from "@/lib/i18n/dictionary";
import { getLanguageInfo, type SiteLanguage } from "@/lib/i18n/languages";
import { markdownToHtml } from "@/lib/html";
import { forLocale } from "@/lib/i18n/localized";
import { demoKvkRecord, kvkRecordMemory, localKvkRecord } from "@/lib/kvk/record/demo";
import { demoRecap, type KvkRecap, mapRecap, RECAPS_SHOWN } from "@/lib/kvk/record/recap";
import { type KvkMatchView, type KvkOverview, type KvkRecord, matchViewOf, overviewOf, parseKvkRecordState } from "@/lib/kvk/record/state";
import { createLogger } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { CACHE_TAGS } from "./cache-tags";
import {
  mapAlliance,
  mapAnnouncement,
  mapEvent,
  mapGiftCode,
  mapGuide,
  mapGuideSection,
  mapHero,
  mapKvkChecklistPlan,
  mapKvkLeaderPlan,
  mapKvkPlan,
  mapOpenRetrospective,
  mapRule,
  mapRuleTopic,
  mapSettings,
  mapUiString,
} from "./mappers";
import type {
  Alliance,
  Announcement,
  GameEvent,
  GiftCode,
  Guide,
  GuideSection,
  Hero,
  KvkChecklistPlanWithSecret,
  KvkLeaderPlanWithSecret,
  KvkPlanWithSecret,
  OpenRetrospective,
  RuleTopic,
  SiteSettings,
  UiString,
} from "./types";

/**
 * Content loaders used by the pages.
 *
 * The large ones (the battle plan and its leader and checklist pages, the
 * guides and their alliance sections) take the page's language: a partially
 * prerendered page keeps every cached result it used in its saved state, which
 * is also sent to the server each time the page is opened, so a page passes
 * its `locale` and the entry holds that language and English only (`forLocale`).
 * Without a language (actions, the admin pages, static params) the entry holds
 * every language.
 *
 * Every loader is a `use cache` function: the result is part of the
 * prerendered page, refreshed in the background once a day
 * (`cacheLife('content')`, see next.config.ts) and invalidated immediately when
 * the translation pipeline or `/api/revalidate` calls `revalidateTag`.
 *
 * When Supabase isn't configured (first local run, preview without env vars)
 * the loaders return the bundled seed content so the site still works.
 */

export { CACHE_TAGS, cacheTagForTable, routesForTag } from "./cache-tags";

/** Drop rows whose `expiresAt` is in the past (evaluated when the cache entry is built). */
function dropExpired<T extends { expiresAt: string | null }>(rows: T[]): T[] {
  const now = Date.now();
  return rows.filter((row) => !row.expiresAt || Date.parse(row.expiresAt) > now);
}

const log = createLogger("data");

/**
 * A read failed, and what the loader answers instead (the seed, an empty
 * list, "no plan") must not stay for a day like real content: the entry gets
 * the short "fallback" life (next.config.ts), so the next look at the
 * database comes within minutes. Called inside the loader's cache scope, after
 * its `cacheLife("content")`: Next keeps the shortest of the lives a scope names.
 */
function retrySoon() {
  cacheLife("fallback");
}

/** Degraded, not broken: the page still renders (from the seed), so this is a warning. */
function logFallback(what: string, error: unknown) {
  log.warn("Failed to load from Supabase, using seed content instead", { what, error });
  retrySoon();
}

// ---------------------------------------------------------------------------
// Languages & settings
// ---------------------------------------------------------------------------

function seedLanguages(): SiteLanguage[] {
  return SEED_LANGUAGES.map((l) => ({ ...getLanguageInfo(l.code), enabled: l.enabled, sortOrder: l.sortOrder }));
}

export async function getLanguages(): Promise<SiteLanguage[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.languages);

  if (!isSupabaseConfigured()) return seedLanguages();
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase
      .from("languages")
      .select("code, enabled, sort_order")
      .eq("enabled", true)
      .order("sort_order");
    if (error) throw error;
    if (!data || data.length === 0) return seedLanguages();
    return data.map((row) => ({
      ...getLanguageInfo(row.code),
      enabled: row.enabled !== false,
      sortOrder: typeof row.sort_order === "number" ? row.sort_order : 0,
    }));
  } catch (error) {
    logFallback("languages", error);
    return seedLanguages();
  }
}

export async function getEnabledLocales(): Promise<string[]> {
  const languages = await getLanguages();
  return languages.filter((l) => l.enabled).map((l) => l.code);
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.settings);

  if (!isSupabaseConfigured()) return SEED_SETTINGS;
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase.from("site_settings").select("key, value");
    if (error) throw error;
    return mapSettings(data ?? [], SEED_SETTINGS);
  } catch (error) {
    logFallback("settings", error);
    return SEED_SETTINGS;
  }
}

/** Rows per request when reading `ui_strings`: PostgREST answers at most 1000 rows at once. */
const UI_STRINGS_PAGE = 1000;

/**
 * The interface texts of ONE language, key → text (English where the language
 * has none; keys the database lacks are left out and come from the bundle).
 *
 * One language per cache entry on purpose: a partially prerendered page keeps
 * the result of every cached loader it used in its saved state, once per page
 * and language. With the whole table in every language that was about 450 KB
 * on each such page, three quarters of all ISR writes and of a deploy's size.
 */
export async function getUiTexts(locale: string): Promise<Record<string, string>> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.uiStrings);

  if (!isSupabaseConfigured()) return uiTextsFor(buildSeedContent().uiStrings, locale);
  try {
    const supabase = createPublicClient()!;
    const rows: UiString[] = [];
    for (let from = 0; ; from += UI_STRINGS_PAGE) {
      const { data, error } = await supabase
        .from("ui_strings")
        .select("key, text")
        .order("key")
        .range(from, from + UI_STRINGS_PAGE - 1);
      if (error) throw error;
      rows.push(...(data ?? []).map(mapUiString));
      if (!data || data.length < UI_STRINGS_PAGE) break;
    }
    if (rows.length === 0) return uiTextsFor(buildSeedContent().uiStrings, locale);
    return uiTextsFor(rows, locale);
  } catch (error) {
    logFallback("ui strings", error);
    return uiTextsFor(buildSeedContent().uiStrings, locale);
  }
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

export async function getAnnouncements(): Promise<Announcement[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.announcements);

  if (!isSupabaseConfigured()) return dropExpired(buildSeedContent().announcements);
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("published", true)
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(20);
    if (error) throw error;
    return dropExpired((data ?? []).map(mapAnnouncement));
  } catch (error) {
    logFallback("announcements", error);
    return dropExpired(buildSeedContent().announcements);
  }
}

export async function getEvents(): Promise<GameEvent[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.events);

  if (!isSupabaseConfigured()) return buildSeedContent().events;
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase.from("events").select("*").eq("published", true).order("starts_at");
    if (error) throw error;
    return (data ?? []).map(mapEvent);
  } catch (error) {
    logFallback("events", error);
    return buildSeedContent().events;
  }
}

export async function getRuleTopics(): Promise<RuleTopic[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.rules);

  if (!isSupabaseConfigured()) return buildSeedContent().ruleTopics;
  try {
    const supabase = createPublicClient()!;
    const [topics, rules] = await Promise.all([
      supabase.from("rule_topics").select("*").eq("published", true).order("sort_order"),
      supabase.from("rules").select("*").eq("published", true).order("sort_order"),
    ]);
    if (topics.error) throw topics.error;
    if (rules.error) throw rules.error;
    const mappedRules = (rules.data ?? []).map(mapRule);
    return (topics.data ?? []).map((row) => mapRuleTopic(row, mappedRules));
  } catch (error) {
    logFallback("rules", error);
    return buildSeedContent().ruleTopics;
  }
}

export async function getGuides(locale?: string): Promise<Guide[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.guides);

  return forLocale(await loadGuides(), locale);
}

/** What `getGuides` reads, in every language; the cached entry keeps one (`forLocale`). */
async function loadGuides(): Promise<Guide[]> {
  if (!isSupabaseConfigured()) return buildSeedContent().guides;
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase.from("guides").select("*").eq("published", true).order("sort_order");
    if (error) throw error;
    return (data ?? []).map(mapGuide);
  } catch (error) {
    logFallback("guides", error);
    return buildSeedContent().guides;
  }
}

/** Every published alliance section of every guide (a small table; the guide page picks its own). */
export async function getGuideSections(locale?: string): Promise<GuideSection[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.guides);

  return forLocale(await loadGuideSections(), locale);
}

/** What `getGuideSections` reads, in every language; the cached entry keeps one (`forLocale`). */
async function loadGuideSections(): Promise<GuideSection[]> {
  // Alliance sections are written by moderators only: the seed has none.
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase.from("guide_sections").select("*").eq("published", true);
    if (error?.code === "PGRST205" || error?.code === "42P01") return []; // migration 0021 not applied yet
    if (error) throw error;
    return (data ?? []).map(mapGuideSection);
  } catch (error) {
    log.warn("Failed to load the guides' alliance sections; showing the guides without them", { error });
    retrySoon();
    return [];
  }
}

export async function getGuideBySlug(slug: string, locale?: string): Promise<Guide | null> {
  const guides = await getGuides(locale);
  return guides.find((g) => g.slug === slug) ?? null;
}

export async function getAlliances(): Promise<Alliance[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.alliances);

  if (!isSupabaseConfigured()) return buildSeedContent().alliances;
  try {
    const supabase = createPublicClient()!;
    // Strongest first, like the in-game ranking (the daily MightPulse sync keeps power current).
    const { data, error } = await supabase
      .from("alliances")
      .select("*")
      .eq("published", true)
      .order("power", { ascending: false, nullsFirst: false })
      .order("sort_order");
    if (error) throw error;
    return (data ?? []).map(mapAlliance);
  } catch (error) {
    logFallback("alliances", error);
    return buildSeedContent().alliances;
  }
}

/** The codes Home shows: not hidden, still in kingshot.net's list (or added by hand) and not expired; newest first. */
export async function getGiftCodes(): Promise<GiftCode[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.giftCodes);

  const shown = (codes: GiftCode[]) => {
    const now = Date.now();
    return codes.filter((code) => giftCodeState(code, now) === "home");
  };
  if (!isSupabaseConfigured()) return shown(buildSeedContent().giftCodes);
  try {
    const supabase = createPublicClient()!;
    // `*`, not the new columns by name: a deploy may run ahead of migration 0018.
    const { data, error } = await supabase
      .from("gift_codes")
      .select("*")
      .eq("active", true)
      .order("added_at", { ascending: false });
    if (error) throw error;
    return shown((data ?? []).map(mapGiftCode));
  } catch (error) {
    logFallback("gift codes", error);
    return shown(buildSeedContent().giftCodes);
  }
}

// ---------------------------------------------------------------------------
// Heroes & KvK battle plan
// ---------------------------------------------------------------------------

export async function getHeroes(): Promise<Hero[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.heroes);

  if (!isSupabaseConfigured()) return buildSeedContent().heroes;
  try {
    const supabase = createPublicClient()!;
    const { data, error } = await supabase.from("heroes").select("*").eq("published", true).order("sort_order");
    if (error) throw error;
    if (!data || data.length === 0) return buildSeedContent().heroes;
    return data.map(mapHero);
  } catch (error) {
    logFallback("heroes", error);
    return buildSeedContent().heroes;
  }
}

/**
 * The active KvK battle plan, including its shared password.
 *
 * The `kvk_*` tables have no public read policy, so this goes through the
 * service-role client — server only. Callers must check the visitor's access
 * cookie before rendering anything from it, and must never pass the password
 * to a component. On any problem this returns `null` (the page shows "no plan")
 * rather than the seed plan, so a misconfigured deployment never unlocks
 * placeholder content with the default password. The seed plan is only used
 * when Supabase isn't configured at all (local design work).
 */
export async function getActiveKvkPlan(locale?: string): Promise<KvkPlanWithSecret | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvk);

  return forLocale(await loadActiveKvkPlan(), locale);
}

/** What `getActiveKvkPlan` reads, in every language; the cached entry keeps one (`forLocale`). */
async function loadActiveKvkPlan(): Promise<KvkPlanWithSecret | null> {
  if (!isSupabaseConfigured()) return buildSeedContent().kvkPlan;
  if (!isSupabaseAdminConfigured()) {
    log.error("The KvK battle plan needs SUPABASE_SECRET_KEY on the server (see SETUP.md)");
    return null;
  }
  try {
    const supabase = createAdminClient();
    const { data: plan, error } = await supabase
      .from("kvk_plans")
      .select("*")
      .eq("active", true)
      .eq("published", true)
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!plan) return null;

    const [rules, coordinators, formations] = await Promise.all([
      supabase.from("kvk_rules").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
      supabase.from("kvk_coordinators").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
      supabase.from("kvk_formations").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
    ]);
    if (rules.error) throw rules.error;
    if (coordinators.error) throw coordinators.error;
    if (formations.error) throw formations.error;

    return mapKvkPlan(plan, rules.data ?? [], coordinators.data ?? [], formations.data ?? []);
  } catch (error) {
    log.error("Failed to load the KvK battle plan from Supabase", { error });
    retrySoon();
    return null;
  }
}

/**
 * The KvK record as the hourly run last stored it in app_config: public game
 * data. null when nothing is stored yet or on any problem (the pages then say
 * so; there is no seed, results are never made up). Not cached itself: the
 * two loaders below each keep only what their page shows.
 */
async function loadKvkRecord(): Promise<KvkRecord | null> {
  const local = localKvkRecord();
  if (local) return local;
  if (kvkRecordMemory()) return demoKvkRecord(SEED_SETTINGS.kingdomNumber);
  if (!isSupabaseAdminConfigured()) return null;
  try {
    return parseKvkRecordState(await readConfig(createAdminClient(), "kvk_record")).record;
  } catch (error) {
    log.warn("Failed to load the KvK record", { error });
    retrySoon();
    return null;
  }
}

/** The KvK status page: every pairing, and the newest one's snapshot of both kingdoms. */
export async function getKvkOverview(): Promise<KvkOverview | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvkRecord);

  const record = await loadKvkRecord();
  return record ? overviewOf(record) : null;
}

/** One KvK's page: that pairing and its snapshot; null for a number the kingdom never played. */
export async function getKvkMatch(number: number): Promise<KvkMatchView | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvkRecord);

  const record = await loadKvkRecord();
  return record ? matchViewOf(record, number) : null;
}

/**
 * A recap for a local review, before it is pasted into the admin page:
 * KVK_RECAP_LOCAL names a Markdown file (a first line "# Title", then the
 * text) that the overview shows as the newest recap. Never on Vercel, and the
 * browser suite blanks it.
 */
function localRecap(): KvkRecap | null {
  const path = process.env.VERCEL ? "" : (process.env.KVK_RECAP_LOCAL?.trim() ?? "");
  if (!path) return null;
  try {
    const [first, ...rest] = readFileSync(path, "utf8").split("\n");
    const titled = first.startsWith("# ");
    return mapRecap({ kvk_number: 1, title: { en: titled ? first.slice(2).trim() : "" }, body: { en: markdownToHtml((titled ? rest : [first, ...rest]).join("\n")) }, source_url: process.env.KVK_RECAP_LOCAL_SOURCE ?? "" });
  } catch {
    return null;
  }
}

/** The KvKs the test server has a made-up recap for, newest first (KVK_RECORD_STORE=memory). */
const DEMO_RECAP_KVKS = [8, 6];

/** The KvK numbers of the newest published recaps, newest first: what the recap tab's picker links to. Empty on any problem. */
export async function getKvkRecapNumbers(): Promise<number[]> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvkRecord);

  if (localRecap()) return [];
  if (kvkRecordMemory()) return DEMO_RECAP_KVKS;
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await createPublicClient()!.from("kvk_recaps").select("kvk_number").eq("published", true).order("kvk_number", { ascending: false }).limit(RECAPS_SHOWN);
    if (error) throw error;
    return (data ?? []).flatMap((row) => (typeof row.kvk_number === "number" ? [row.kvk_number] : []));
  } catch (error) {
    log.warn("Failed to load the KvK recap list", { error });
    retrySoon();
    return [];
  }
}

/**
 * A KvK's season recap in the page's language, or with `number` left out the
 * newest one the council published; null when there is none (also before
 * migration 0037, and on any problem: a missing recap is only a missing tab).
 */
export async function getKvkRecap(number: number | null, locale?: string): Promise<KvkRecap | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvkRecord);

  const local = localRecap();
  if (local) return number === null ? local : null;
  if (kvkRecordMemory()) return number === null || DEMO_RECAP_KVKS.includes(number) ? forLocale(demoRecap(number ?? DEMO_RECAP_KVKS[0]), locale) : null;
  if (!isSupabaseConfigured()) return null;
  try {
    const query = createPublicClient()!.from("kvk_recaps").select("*").eq("published", true);
    const { data, error } = await (number === null ? query.order("kvk_number", { ascending: false }).limit(1) : query.eq("kvk_number", number).limit(1));
    if (error) throw error;
    return forLocale(mapRecap(data?.[0]), locale);
  } catch (error) {
    log.warn("Failed to load the KvK recap", { error });
    retrySoon();
    return null;
  }
}

/**
 * The rally-leader page of the active battle plan, including its own password.
 *
 * Same rules as `getActiveKvkPlan` (service role, server only, the caller
 * checks the leader cookie and strips the password; `null` on any problem,
 * never the seed outside local design work). `null` too when the active plan
 * has no published leader brief: the page then says "no leader plan yet".
 * The battle plan's own password is not read here.
 */
export async function getActiveLeaderPlan(locale?: string): Promise<KvkLeaderPlanWithSecret | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvk);

  return forLocale(await loadActiveLeaderPlan(), locale);
}

/** What `getActiveLeaderPlan` reads, in every language; the cached entry keeps one (`forLocale`). */
async function loadActiveLeaderPlan(): Promise<KvkLeaderPlanWithSecret | null> {
  if (!isSupabaseConfigured()) return buildSeedContent().kvkLeaderPlan;
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const supabase = createAdminClient();
    const { data: plan, error } = await supabase
      .from("kvk_plans")
      .select("*")
      .eq("active", true)
      .eq("published", true)
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!plan) return null;

    const [brief, rallies, rules] = await Promise.all([
      supabase.from("kvk_leader_briefs").select("*").eq("plan_id", plan.id).eq("published", true).maybeSingle(),
      supabase.from("kvk_rally_leaders").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
      supabase.from("kvk_leader_rules").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
    ]);
    const tableError = brief.error ?? rallies.error ?? rules.error;
    if (tableError?.code === "PGRST205" || tableError?.code === "42P01") {
      // Deployed before migration 0010 reached the database: "no leader plan yet" until it does.
      log.warn("Rally-leader tables are not in the database yet (migration 0010)");
      return null;
    }
    if (tableError) throw tableError;
    if (!brief.data) return null;

    return mapKvkLeaderPlan(plan, brief.data, rallies.data ?? [], rules.data ?? []);
  } catch (error) {
    log.error("Failed to load the rally-leader plan from Supabase", { error });
    retrySoon();
    return null;
  }
}

/**
 * The commander checklist of the active battle plan, including its own password.
 *
 * Same rules as `getActiveLeaderPlan` (service role, server only, the caller
 * checks the checklist cookie and strips the password; `null` on any problem
 * or without a published checklist brief). Neither the battle plan's nor the
 * leaders' password is read here.
 */
export async function getActiveChecklistPlan(locale?: string): Promise<KvkChecklistPlanWithSecret | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvk);

  return forLocale(await loadActiveChecklistPlan(), locale);
}

/** What `getActiveChecklistPlan` reads, in every language; the cached entry keeps one (`forLocale`). */
async function loadActiveChecklistPlan(): Promise<KvkChecklistPlanWithSecret | null> {
  if (!isSupabaseConfigured()) return buildSeedContent().kvkChecklistPlan;
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const supabase = createAdminClient();
    const { data: plan, error } = await supabase
      .from("kvk_plans")
      .select("*")
      .eq("active", true)
      .eq("published", true)
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!plan) return null;

    const [brief, items, rules] = await Promise.all([
      supabase.from("kvk_checklist_briefs").select("*").eq("plan_id", plan.id).eq("published", true).maybeSingle(),
      supabase.from("kvk_checklist_items").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
      supabase.from("kvk_checklist_rules").select("*").eq("plan_id", plan.id).eq("published", true).order("sort_order"),
    ]);
    const tableError = brief.error ?? items.error ?? rules.error;
    if (tableError?.code === "PGRST205" || tableError?.code === "42P01") {
      // Deployed before migration 0011 reached the database: "no checklist yet" until it does.
      log.warn("Checklist tables are not in the database yet (migration 0011)");
      return null;
    }
    if (tableError) throw tableError;
    if (!brief.data) return null;

    return mapKvkChecklistPlan(plan, brief.data, items.data ?? [], rules.data ?? []);
  } catch (error) {
    log.error("Failed to load the commander checklist from Supabase", { error });
    retrySoon();
    return null;
  }
}

/**
 * The feedback form that is accepting answers (at most one), with the plan it
 * belongs to. Like the plan it carries the plan password for the gate and must
 * never reach a component as is. The closing time is checked by the caller
 * (request time); `null` on any problem, so the page says "no form open".
 */
export async function getOpenRetrospective(): Promise<OpenRetrospective | null> {
  "use cache";
  cacheLife("content");
  cacheTag(CACHE_TAGS.all, CACHE_TAGS.kvk, CACHE_TAGS.retro);

  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) return null;
  try {
    const supabase = createAdminClient();
    const { data: retro, error } = await supabase.from("kvk_retrospectives").select("*").eq("open", true).limit(1).maybeSingle();
    if (error) throw error;
    if (!retro) return null;
    const { data: plan, error: planError } = await supabase
      .from("kvk_plans")
      .select("id, slug, title, event_type, battle_at, password")
      .eq("id", retro.plan_id)
      .maybeSingle();
    if (planError) throw planError;
    if (!plan) return null;
    return mapOpenRetrospective(retro, plan);
  } catch (error) {
    log.error("Failed to load the open retrospective from Supabase", { error });
    retrySoon();
    return null;
  }
}
