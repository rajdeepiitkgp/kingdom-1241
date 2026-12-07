import { describe, expect, it } from "vitest";
import { dueRetrospectives } from "@/lib/retro/prune";
import { isDue, isOpenNow, openAfterRetentionProblem, pruneAt, shorterRetentionProblem } from "@/lib/retro/retention";

describe("retention", () => {
  const battle = { battleAt: "2026-10-01T14:00:00Z", createdAt: "2026-09-20T00:00:00Z", retentionDays: 30 };

  it("counts from the battle, else from the creation of the form", () => {
    expect(pruneAt(battle).toISOString()).toBe("2026-10-31T14:00:00.000Z");
    expect(pruneAt({ ...battle, battleAt: null }).toISOString()).toBe("2026-10-20T00:00:00.000Z");
    expect(isDue(battle, new Date("2026-10-31T13:59:00Z"))).toBe(false);
    expect(isDue(battle, new Date("2026-10-31T14:00:00Z"))).toBe(true);
  });

  it("refuses to open a form whose answers are already due", () => {
    expect(openAfterRetentionProblem(battle, new Date("2026-10-31T13:59:00Z"))).toBeNull();
    expect(openAfterRetentionProblem(battle, new Date("2026-11-01T00:00:00Z"))).toMatch(/30 days from the battle/);
  });

  it("knows when a form accepts answers", () => {
    const now = new Date("2026-10-25T12:00:00Z");
    expect(isOpenNow({ open: false, closesAt: null }, now)).toBe(false);
    expect(isOpenNow({ open: true, closesAt: null }, now)).toBe(true);
    expect(isOpenNow({ open: true, closesAt: "2026-10-26T00:00:00Z" }, now)).toBe(true);
    expect(isOpenNow({ open: true, closesAt: "2026-10-25T12:00:00Z" }, now)).toBe(false);
    expect(isOpenNow({ open: true, closesAt: "not a date" }, now)).toBe(true);
  });

  it("selects the retrospectives whose data is due, and skips orphans", () => {
    const retros = [
      { id: "a", plan_id: "p1", open: true, created_at: "2026-09-20T00:00:00Z", retention_days: 30 },
      { id: "b", plan_id: "p2", open: false, created_at: "2026-10-20T00:00:00Z", retention_days: 30 },
      { id: "c", plan_id: "gone", open: false, created_at: "2026-01-01T00:00:00Z", retention_days: 7 },
    ];
    const plans = [
      { id: "p1", slug: "old", battle_at: "2026-10-01T14:00:00Z" },
      { id: "p2", slug: "fresh", battle_at: "2026-10-24T14:00:00Z" },
    ];
    const due = dueRetrospectives(retros, plans, new Date("2026-11-01T00:00:00Z"));
    expect(due.map((d) => d.plan.slug)).toEqual(["old"]);
    expect(due[0].pruneAt.toISOString()).toBe("2026-10-31T14:00:00.000Z");
  });

  it("refuses fewer days that would put the answers kept so far up for deletion", () => {
    const kept = { battleAt: "2026-10-01T14:00:00Z", createdAt: "2026-10-02T00:00:00Z", retentionDays: 90 };
    const now = new Date("2026-11-20T00:00:00Z"); // 50 days after the battle
    expect(shorterRetentionProblem(kept, 30, now)).toMatch(/With 30 days the answers would be deleted/);
    expect(shorterRetentionProblem(kept, 49, now)).toMatch(/deleted/);
    // Still ahead, more days, or the same: fine.
    expect(shorterRetentionProblem(kept, 60, now)).toBeNull();
    expect(shorterRetentionProblem(kept, 120, now)).toBeNull();
    expect(shorterRetentionProblem(kept, 90, now)).toBeNull();
    // Answers that were due already aren't made due by the change.
    expect(shorterRetentionProblem({ ...kept, retentionDays: 40 }, 30, now)).toBeNull();
  });
});
