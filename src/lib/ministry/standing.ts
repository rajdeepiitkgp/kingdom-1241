// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { ScoringDay } from "@/lib/kvk/prep";
import { assignDay } from "./assign";
import { type RankedSignup, type Signup, SLOTS_PER_DAY } from "./ministry";

/**
 * Where a player stands on a buff day while its sign-ups are still open (pure, unit-tested).
 *
 * The answer to "if the appointments were given out this minute, would I get one?", worked out with the assignment's
 * own rules (`assignDay`) over the sign-ups as they are. It is a look at the present, nothing is stored and nothing is
 * promised: every later sign-up or change can move it, until the deadline's run decides.
 *
 * - `placed`: one of the player's times would be theirs.
 * - `moreTimes`: none would, but with other times of the day there would be room. Picking more times helps.
 * - `full`: none would, whatever times they picked: all 48 would go to higher scores.
 * - `nothing`: the entry brings nothing for this day's buff, so the run gives it no appointment.
 *
 * The player learns only about themselves: no name, score or count of anybody else.
 */
export type Standing = "placed" | "moreTimes" | "full" | "nothing";

/**
 * The one standing a player is told (the owner's call, Dec 2026): it is the only one they can act on honestly, by
 * picking more times. "Placed" could read as a promise that a later sign-up breaks, and "full" or "nothing" leave only
 * typing bigger numbers, while a place can still open when others withdraw. On those the page stays quiet.
 */
export const SHOWN_STANDING = "moreTimes" satisfies Standing;
export type ShownStanding = typeof SHOWN_STANDING;

const WHOLE_DAY: readonly number[] = Array.from({ length: SLOTS_PER_DAY }, (_, slot) => slot);

/**
 * The standing of the entry `id` on `day`. `ranked` is the day's list (`rankSection`), `wanted` a player's order of
 * preference as the assignment takes it. Null for an entry that isn't on the list (set aside, or sitting the day out).
 */
export function standingOn<T extends Signup>(day: ScoringDay, ranked: readonly RankedSignup<T>[], id: string, wanted?: (signup: T) => readonly number[] | undefined): Standing | null {
  const own = ranked.find(({ signup }) => signup.id === id);
  if (!own) return null;
  if (own.score <= 0) return "nothing";
  if (!assignDay(day, ranked, [], wanted).unplaced.includes(id)) return "placed";
  // The same list with this one player free the whole day: is the day full of higher scores, or only their times?
  const open = ranked.map((line) => (line.signup.id === id ? { ...line, signup: { ...line.signup, slots: { ...line.signup.slots, [day]: WHOLE_DAY } } } : line));
  return assignDay(day, open, [], wanted).unplaced.includes(id) ? "full" : "moreTimes";
}
