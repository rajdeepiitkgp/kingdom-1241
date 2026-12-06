/** URL helpers for the admin area (pure, unit-tested). */

/**
 * The admin area exists in English only, at one address. It used to be built
 * once per site language with the same English text: half of every deploy's
 * ISR writes. An English address also tells the browser the truth about the
 * page's language, so its own translation can offer itself to a moderator.
 */
export const ADMIN_LOCALE = "en";

/** An admin address. The language asked for plays no part: there is one admin area. */
export function adminPath(_locale?: string, sub = ""): string {
  return `/${ADMIN_LOCALE}/admin${sub}`;
}

/**
 * Where an admin address in another language leads (`/de/admin/kvk` → `/en/admin/kvk`),
 * or null when the path is no such address. The proxy redirects with it.
 */
export function adminAddressFor(pathname: string): string | null {
  const [locale, area, ...rest] = pathname.split("/").filter(Boolean);
  if (area !== "admin" || locale === ADMIN_LOCALE) return null;
  return adminPath(ADMIN_LOCALE, rest.length > 0 ? `/${rest.join("/")}` : "");
}

export function loginPath(locale: string, next?: string | null): string {
  const base = adminPath(locale, "/login");
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

/**
 * Only a same-site relative path may be used as the destination after signing
 * in; anything else (absolute URLs, protocol-relative `//evil`, header
 * injection) falls back to the admin home.
 */
export function safeNextPath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\s\r\n]/.test(value)) return fallback;
  // The login page itself is never a destination: it would send a signed-in person round in a circle.
  if (/^\/[^/?#]+\/admin\/login(?:[/?#]|$)/.test(value)) return fallback;
  return value;
}
