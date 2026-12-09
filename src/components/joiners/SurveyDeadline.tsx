"use client";

import { Hourglass } from "lucide-react";
import { formatDuration } from "@/components/time/DurationLabel";
import { useNow } from "@/components/time/useNow";
import { format, type Dictionary } from "@/lib/i18n/dictionary";
import { formatLocalDateTime, formatUtcClock, formatUtcDate } from "@/lib/time";

/**
 * Until when the survey takes answers: the council's deadline in UTC until the page is hydrated, then in the
 * visitor's own time with what is left of it. The server refuses an answer after the deadline whatever this shows.
 */
export function SurveyDeadline({ deadline, locale, dict }: { deadline: string; locale: string; dict: Dictionary }) {
  const now = useNow();
  const at = new Date(deadline);
  const left = now ? at.getTime() - now.getTime() : null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-gold-soft px-3 py-2 text-sm font-bold text-gold-ink" data-tour="joiners-deadline">
      <Hourglass className="size-4 shrink-0" aria-hidden />
      <span>{format(dict["joiners.deadline"], { when: now ? formatLocalDateTime(at, locale) : `${formatUtcDate(at, locale)}, ${formatUtcClock(at)} UTC` })}</span>
      {left !== null && left > 0 && (
        <span className="font-black tabular" dir="ltr">
          {formatDuration(left, dict)}
        </span>
      )}
    </p>
  );
}
