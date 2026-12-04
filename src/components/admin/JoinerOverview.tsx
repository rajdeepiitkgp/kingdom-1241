// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { TROOP_ICONS } from "@/components/kvk/HeroAvatar";
import { type HourSlot, slotLabel, type SurveySummary, TG_LEVELS, tgName, TIER_NAME, TIERS, TROOP_TYPES } from "@/lib/joiners/survey";
import { EmptyRow } from "./ui";

/**
 * The joiner survey's counts as tables: per troop type the players at each
 * tier and Truegold level, players per hour, per hero and per alliance. The
 * admin page and its print view draw the same tables.
 */

export const TROOP_NAME = { infantry: "Infantry", cavalry: "Cavalry", archers: "Archers" } as const;
/** The troop types as columns, then each player once by the best they have. */
const TROOP_COLUMNS = [...TROOP_TYPES.map((type) => `${TROOP_ICONS[type]} ${TROOP_NAME[type]}`), "Best of any type"];

export function JoinerOverview({ summary, slots, heroes }: { summary: SurveySummary; slots: readonly HourSlot[]; heroes: ReadonlyArray<{ id: string; name: string }> }) {
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 print:grid-cols-2">
      <CountTable caption="Troop tier" columns={TROOP_COLUMNS} rows={TIERS.map((tier) => ({ label: TIER_NAME[tier], counts: [...TROOP_TYPES.map((type) => summary.tiers[type][tier]), summary.best.tiers[tier]] }))} />
      <CountTable caption="Truegold level" columns={TROOP_COLUMNS} rows={TG_LEVELS.map((tg) => ({ label: tgName(tg), counts: [...TROOP_TYPES.map((type) => summary.tg[type][tg]), summary.best.tg[tg]] }))} />
      <CountTable
        caption="Available per hour (UTC)"
        columns={["Players"]}
        rows={[...slots.map((slot, index) => ({ label: slotLabel(slot), counts: [summary.hours[index]] })), { label: "The whole battle", counts: [summary.wholeBattle], strong: true }]}
      />
      {heroes.length > 0 ? (
        <CountTable caption="Joiner heroes ready (4★ or more, top-right skill at level 5)" columns={["Players"]} rows={heroes.map((hero) => ({ label: hero.name, counts: [summary.heroes[hero.id] ?? 0] }))} />
      ) : (
        <EmptyRow>No joiner heroes are picked yet, so the survey doesn&apos;t ask about heroes.</EmptyRow>
      )}
      <CountTable
        caption="Alliance Auto-Help (Ultra Value Monthly Card)"
        columns={["Players"]}
        rows={[
          { label: "Has it", counts: [summary.autoHelp.yes] },
          { label: "Doesn't have it", counts: [summary.autoHelp.no] },
        ]}
      />
      {summary.alliances.length > 0 && (
        <CountTable caption="Players by alliance" columns={["Players"]} rows={summary.alliances.map(({ tag, count }) => ({ label: tag === null ? "No alliance" : `[${tag}]`, counts: [count] }))} />
      )}
    </div>
  );
}

function CountTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: Array<{ label: string; counts: number[]; strong?: boolean }> }) {
  return (
    <div className="min-w-0 break-inside-avoid overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="pb-2 text-start font-extrabold text-ink">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-xs font-black text-ink-faint">
            <td className="py-1.5 pe-3" />
            {columns.map((column) => (
              <th key={column} scope="col" className="px-2 py-1.5 text-end align-bottom">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className={row.strong ? "border-t border-line font-extrabold text-ink" : "font-bold text-ink-muted"}>
              <th scope="row" className="py-1.5 pe-3 text-start font-[inherit] whitespace-nowrap">
                {row.label}
              </th>
              {row.counts.map((count, index) => (
                <td key={index} className={`px-2 py-1.5 text-end tabular ${count > 0 ? "text-ink" : "text-ink-faint"}`}>
                  {count}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
