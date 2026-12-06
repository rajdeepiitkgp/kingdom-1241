/** Helpers for locale-prefixed URLs. */

export function localePath(locale: string, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Swap the locale prefix of a pathname (`/en/guides/kvk` → `/de/guides/kvk`). */
export function switchLocaleInPath(pathname: string, newLocale: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return `/${newLocale}`;
  segments[0] = newLocale;
  return `/${segments.join("/")}`;
}

/** The same page in another language, query and anchor kept (`/en/rules?topic=kvk#castle` → `/de/rules?topic=kvk#castle`). */
export function switchLocaleInUrl(location: { pathname: string; search: string; hash: string }, newLocale: string): string {
  return `${switchLocaleInPath(location.pathname, newLocale)}${location.search}${location.hash}`;
}

/**
 * Where the language menu leads. A public page opens as the same page in the
 * chosen language; the admin area exists in English only, so from there the
 * choice opens the site's Home in that language (its own address in another
 * language would only lead back to the English one).
 */
export function languageSwitchTarget(location: { pathname: string; search: string; hash: string }, newLocale: string): string {
  const [current, area] = location.pathname.split("/").filter(Boolean);
  if (area === "admin" && current !== newLocale) return localePath(newLocale);
  return switchLocaleInUrl(location, newLocale);
}

/** The path without its locale prefix (`/en/guides/kvk` → `/guides/kvk`). */
export function stripLocale(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  return `/${segments.slice(1).join("/")}`;
}
