/**
 * A game name a player typed into a form (ministry sign-up, joiner survey,
 * feedback), as one line: invisible format characters (zero-width, bidi
 * overrides) go, and line breaks, tabs and other control characters become a
 * space. A typed line break would otherwise reach the moderators' "Copy for
 * game chat" as a line of its own and read like another appointment.
 */
export function typedPlayerName(value: unknown): string {
  return typeof value === "string" ? value.replace(/\p{Cf}/gu, "").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim() : "";
}
