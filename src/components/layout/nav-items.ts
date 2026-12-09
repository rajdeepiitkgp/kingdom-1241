import type { UiKey } from "@/content/seed/ui-strings";

export interface NavItem {
  /** Path without locale prefix. */
  href: string;
  labelKey: UiKey;
  icon: "home" | "events" | "rules" | "guides" | "kvk" | "tools" | "transfers";
  /** Pages under this section, shown as a dropdown instead of a plain link. */
  children?: NavChild[];
  /** Only in the bottom bar (phones and tablets): in the top bar the logo does its job. */
  bottomBarOnly?: boolean;
}

export interface NavChild {
  /** Path without locale prefix. */
  href: string;
  labelKey: UiKey;
  /** One short line under the label (who the page is for). */
  hintKey: UiKey;
  /** A page of another section listed here too (it highlights under its own section). */
  shortcut?: boolean;
  /** The heading this page is listed under; entries of one heading stand together. */
  group?: UiKey;
}

export const NAV_ITEMS: NavItem[] = [
  // The top bar has no room for seven labelled entries; its logo leads home.
  { href: "/", labelKey: "nav.home", icon: "home", bottomBarOnly: true },
  { href: "/events", labelKey: "nav.events", icon: "events" },
  { href: "/rules", labelKey: "nav.rules", icon: "rules" },
  { href: "/guides", labelKey: "nav.guides", icon: "guides" },
  {
    href: "/kvk",
    labelKey: "nav.kvk",
    icon: "kvk",
    // The prep days and the status are public; the other pages are locked. The battle plan's feedback form lives under /kvk too.
    // In the order of a battle fortnight, under three headings: the prep week, the battle, the results.
    children: [
      { href: "/kvk/prep", labelKey: "kvk.menu.prep", hintKey: "kvk.menu.prepHint", group: "kvk.menu.group.prep" },
      { href: "/kvk/ministry", labelKey: "kvk.menu.ministry", hintKey: "kvk.menu.ministryHint", group: "kvk.menu.group.prep" },
      { href: "/kvk", labelKey: "kvk.tab.plan", hintKey: "kvk.menu.planHint", group: "kvk.menu.group.battle" },
      { href: "/kvk/joiners", labelKey: "kvk.menu.joiners", hintKey: "kvk.menu.joinersHint", group: "kvk.menu.group.battle" },
      { href: "/kvk/groups", labelKey: "kvk.menu.groups", hintKey: "kvk.menu.groupsHint", group: "kvk.menu.group.battle" },
      { href: "/kvk/leaders", labelKey: "kvk.menu.leaders", hintKey: "kvk.menu.leadersHint", group: "kvk.menu.group.battle" },
      { href: "/kvk/checklist", labelKey: "kvk.menu.checklist", hintKey: "kvk.menu.checklistHint", group: "kvk.menu.group.battle" },
      // Lives under Tools (it works for any rally, not only KvK); listed here because leaders look for it on battle day.
      { href: "/tools/rally-sync", labelKey: "kvk.menu.rallySync", hintKey: "kvk.menu.rallySyncHint", shortcut: true, group: "kvk.menu.group.battle" },
      { href: "/kvk/status", labelKey: "kvk.menu.status", hintKey: "kvk.menu.statusHint", group: "kvk.menu.group.results" },
    ],
  },
  { href: "/tools", labelKey: "nav.tools", icon: "tools" },
  { href: "/transfers", labelKey: "nav.transfers", icon: "transfers" },
];

/** Is `pathname` (without locale) inside the nav item's section? */
export function isActivePath(pathWithoutLocale: string, href: string): boolean {
  if (href === "/") return pathWithoutLocale === "/" || pathWithoutLocale === "";
  return pathWithoutLocale === href || pathWithoutLocale.startsWith(`${href}/`);
}

/**
 * Which child of a dropdown is the current page: the most specific href that
 * contains the path (`/kvk/leaders` beats `/kvk`; `/kvk/feedback` stays with
 * `/kvk`), or null outside the section.
 */
export function activeChildHref(pathWithoutLocale: string, hrefs: readonly string[]): string | null {
  let best: string | null = null;
  for (const href of hrefs) {
    if (isActivePath(pathWithoutLocale, href) && (best === null || href.length > best.length)) best = href;
  }
  return best;
}
