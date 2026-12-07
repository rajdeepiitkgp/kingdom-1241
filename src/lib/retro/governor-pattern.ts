/**
 * What a Governor ID field accepts as typed (the `pattern` of the feedback,
 * ministry and joiner forms): digits with the usual separators, which
 * `normalizeGovernorId` drops. Browsers compile `pattern` with the `v` flag,
 * where a hyphen in a class must be escaped once; a test compiles it that way.
 * No imports, so every form can take it without pulling in another page's strings.
 */
export const GOVERNOR_ID_PATTERN = "[0-9 .\\-_]{4,24}";
