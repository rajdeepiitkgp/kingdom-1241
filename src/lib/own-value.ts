/**
 * A value looked up by a key that came from outside (a query parameter): only
 * the map's own entries count. A plain `map[key]` also answers for
 * `__proto__`, `constructor` and `toString`, and what it returns then is no
 * text a page can draw.
 */
export function ownValue<T>(map: Readonly<Record<string, T>>, key: unknown): T | undefined {
  return typeof key === "string" && Object.hasOwn(map, key) ? map[key] : undefined;
}
