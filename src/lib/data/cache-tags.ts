/**
 * Cache tags of the content loaders (pure, so routes, actions and tests can
 * use them without pulling in the loaders themselves). Every loader in
 * index.ts tags its result with `all` plus its own tag; the translation
 * webhook and `/api/revalidate` expire by table through `cacheTagForTable`.
 */
export const CACHE_TAGS = {
  all: "content",
  languages: "content:languages",
  settings: "content:site_settings",
  uiStrings: "content:ui_strings",
  announcements: "content:announcements",
  events: "content:events",
  rules: "content:rules",
  guides: "content:guides",
  alliances: "content:alliances",
  giftCodes: "content:gift_codes",
  heroes: "content:heroes",
  kvk: "content:kvk",
  retro: "content:kvk_retro",
  /** The KvK status page (app_config "kvk_record", written by the hourly run when something changed). */
  kvkRecord: "content:kvk_record",
  /** The owner's settings (app_config), e.g. the Rally Sync limits a room page shows. */
  config: "config:app_config",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

const GUIDE_PAGES = "/[locale]/guides/[slug]";
const ALLIANCE_PAGES = "/[locale]/alliances/[tag]";
const KVK_MATCH_PAGES = "/[locale]/kvk/status/[number]";

/**
 * Routes whose pages must be expired by path as well as by tag. The guide
 * pages (a dynamic address under Suspense) kept showing their previous render
 * on the first visit after the tag was expired, and an address that wasn't
 * there at the last deploy said "not found" once; the alliance pages are built
 * the same way. A guide page shows its events and the alliances' tabs, an
 * alliance page its guides.
 */
export function routesForTag(tag: CacheTag): string[] {
  switch (tag) {
    case CACHE_TAGS.guides:
    case CACHE_TAGS.alliances:
      return [GUIDE_PAGES, ALLIANCE_PAGES];
    case CACHE_TAGS.all:
      return [GUIDE_PAGES, ALLIANCE_PAGES, KVK_MATCH_PAGES];
    case CACHE_TAGS.events:
      return [GUIDE_PAGES];
    // A new pairing is a new address.
    case CACHE_TAGS.kvkRecord:
      return [KVK_MATCH_PAGES];
    default:
      return [];
  }
}

/** Map a table name (as used by Supabase webhooks) to its cache tag. */
export function cacheTagForTable(table: string): CacheTag | null {
  switch (table) {
    case "languages":
      return CACHE_TAGS.languages;
    case "site_settings":
      return CACHE_TAGS.settings;
    case "ui_strings":
      return CACHE_TAGS.uiStrings;
    case "announcements":
      return CACHE_TAGS.announcements;
    case "events":
      return CACHE_TAGS.events;
    case "rule_topics":
    case "rules":
      return CACHE_TAGS.rules;
    case "guides":
    case "guide_sections":
      return CACHE_TAGS.guides;
    case "alliances":
      return CACHE_TAGS.alliances;
    case "gift_codes":
      return CACHE_TAGS.giftCodes;
    case "heroes":
      return CACHE_TAGS.heroes;
    case "kvk_plans":
    case "kvk_rules":
    case "kvk_coordinators":
    case "kvk_formations":
    case "kvk_leader_briefs":
    case "kvk_leader_rules":
    case "kvk_rally_leaders":
    case "kvk_checklist_briefs":
    case "kvk_checklist_items":
    case "kvk_checklist_rules":
    case "kvk_joiner_notices":
      return CACHE_TAGS.kvk;
    case "kvk_retrospectives":
      return CACHE_TAGS.retro;
    // The season recaps show on the KvK status pages.
    case "kvk_recaps":
      return CACHE_TAGS.kvkRecord;
    case "app_config":
      return CACHE_TAGS.config;
    default:
      return null;
  }
}
