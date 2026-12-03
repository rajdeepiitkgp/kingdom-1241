import clsx from "clsx";
import { Flag } from "lucide-react";
import Image from "next/image";
import type { Hero, TroopType } from "@/lib/data/types";
import { pick } from "@/lib/i18n/localized";

export const TROOP_ICONS: Record<TroopType, string> = { infantry: "🛡️", cavalry: "🐎", archers: "🏹" };

const BOX = { md: "size-14 rounded-2xl", lg: "size-18 rounded-[1.1rem]" } as const;

/**
 * The portrait alone: the gold frame, the level of the top-right skill on its
 * corner and the troop type below. Shared with the joiner survey's hero tiles.
 */
export function HeroPortrait({
  iconUrl,
  troopType,
  skillLevel,
  size = "md",
  skillTitle,
}: {
  iconUrl: string | null;
  troopType: TroopType;
  skillLevel: number;
  size?: "md" | "lg";
  skillTitle: string;
}) {
  const px = size === "lg" ? 72 : 56;
  const box = BOX[size];
  return (
    <span className="relative inline-block">
      {iconUrl ? (
        // Already 128px: skip the optimiser (saves free-tier image transformations).
        <Image
          src={iconUrl}
          alt=""
          width={px}
          height={px}
          unoptimized
          className={clsx("border-2 border-gold bg-card-soft object-cover shadow-[0_3px_0_0_var(--gold-strong)]", box)}
        />
      ) : (
        <span className={clsx("grid place-items-center border-2 border-gold bg-primary-soft text-2xl", box)} aria-hidden>
          {TROOP_ICONS[troopType]}
        </span>
      )}
      {/* The game shows the Top Expedition Skill (flag icon) at the top-right corner of the portrait — kept physical on purpose. */}
      <span
        className={clsx(
          "absolute -top-2 -right-2 inline-flex items-center gap-0.5 rounded-full bg-gold font-black text-on-gold shadow-[0_2px_0_0_var(--gold-strong)] ring-2 ring-card",
          size === "lg" ? "h-7 px-2 text-sm" : "h-6 px-1.5 text-xs",
        )}
        title={`${skillTitle}: ${skillLevel}`}
      >
        <Flag className={size === "lg" ? "size-3" : "size-2.5"} aria-hidden />
        {skillLevel}
      </span>
      <span className="absolute -inset-s-1 -bottom-1 grid size-5 place-items-center rounded-full bg-card text-[0.6875rem] ring-1 ring-line" aria-hidden>
        {TROOP_ICONS[troopType]}
      </span>
    </span>
  );
}

/**
 * A hero portrait as players see it in the game, with the level of the
 * top-right (expedition) skill they must have. `hero = null` draws an empty
 * slot ("any hero").
 */
export function HeroAvatar({
  hero,
  locale,
  skillLevel,
  size = "md",
  anyLabel,
  skillTitle,
}: {
  hero: Hero | null;
  locale: string;
  skillLevel: number;
  size?: "md" | "lg";
  anyLabel: string;
  skillTitle: string;
}) {
  const box = BOX[size];

  if (!hero) {
    return (
      <figure className="flex w-20 shrink-0 flex-col items-center gap-1.5 text-center">
        <span className={clsx("grid place-items-center border-2 border-dashed border-line bg-card-soft text-2xl text-ink-faint", box)} aria-hidden>
          +
        </span>
        <figcaption className="w-full text-xs/tight font-bold text-ink-faint">{anyLabel}</figcaption>
      </figure>
    );
  }

  const name = pick(hero.name, locale);
  return (
    <figure className="flex w-20 shrink-0 flex-col items-center gap-1.5 text-center">
      <HeroPortrait iconUrl={hero.iconUrl} troopType={hero.troopType} skillLevel={skillLevel} size={size} skillTitle={skillTitle} />
      <figcaption className="line-clamp-2 w-full text-xs/tight font-extrabold wrap-break-word text-ink" dir="auto" title={name}>
        {name}
      </figcaption>
    </figure>
  );
}
