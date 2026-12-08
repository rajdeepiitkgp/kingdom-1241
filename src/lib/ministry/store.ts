// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { SupabaseClient } from "@supabase/supabase-js";
import { readConfig, writeConfig } from "@/lib/config/app-config";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { type Appointment, APPOINTMENT_SOURCES, type AppointmentSource } from "./assign";
import { isScoringDay } from "./ministry";
import { memoryMinistryStore } from "./memory-store";
import { MAX_SIGNUPS_PER_ROUND, onDayList, parseAmounts, parseMinistrySettings, parseSlotChoice } from "./ministry";
import { type MinistryStore, type NewSignup, NO_ROSTER, type RoundRoster, type SignupPatch, type StoredSignup } from "./store-types";
import { parseBuffTimes } from "./times";

export * from "./store-types";

/**
 * Storage of the ministry sign-ups (server only): table ministry_signups
 * (migration 0026) and the app_config value `ministry` through the service
 * role, or an in-memory store for local review and the browser tests
 * (MINISTRY_STORE=memory, never on Vercel).
 */

/** The store this deployment uses, or null when there is no database (the page then says sign-ups aren't open). */
export function ministryStore(): MinistryStore | null {
  if (ministryMemory()) return memoryMinistryStore();
  return isSupabaseAdminConfigured() ? supabaseStore(createAdminClient()) : null;
}

export const ministryMemory = (): boolean => process.env.MINISTRY_STORE === "memory" && !process.env.VERCEL;

/** The columns before migration 0030 (the times per buff): read when the newer ones are missing. */
const COLUMNS_BEFORE_TIMES = "id, round, governor_id, game_name, alliance_tag, verified, power, amounts, slots, disabled, device_hash, locale, created_at, updated_at";
const COLUMNS = `${COLUMNS_BEFORE_TIMES}, times, days_moved_at`;
const TABLE = "ministry_signups";

type Row = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v : "");

export function mapSignupRow(row: Row): StoredSignup {
  const power = typeof row.power === "number" ? row.power : typeof row.power === "string" ? Number(row.power) : Number.NaN;
  return {
    id: text(row.id),
    round: text(row.round),
    governorId: text(row.governor_id),
    gameName: text(row.game_name),
    allianceTag: typeof row.alliance_tag === "string" && row.alliance_tag ? row.alliance_tag : null,
    verified: row.verified === true,
    power: Number.isFinite(power) && power > 0 ? power : null,
    amounts: parseAmounts(row.amounts),
    slots: parseSlotChoice(row.slots),
    times: parseBuffTimes(row.times),
    movedAt: typeof row.days_moved_at === "string" && row.days_moved_at ? row.days_moved_at : null,
    disabled: row.disabled === true,
    deviceHash: typeof row.device_hash === "string" && row.device_hash ? row.device_hash : null,
    locale: text(row.locale) || "en",
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
  };
}

const APPOINTMENTS = "ministry_appointments";
const ROSTERS = "ministry_rosters";

/** The table or the function isn't there yet (migration 0027 not applied). */
const notMigrated = (error: { code?: string } | null): boolean => error?.code === "42P01" || error?.code === "PGRST205" || error?.code === "PGRST202" || error?.code === "42883";
/** A column of a later migration is missing (0028: the published copy of a roster). */
const noColumn = (error: { code?: string } | null): boolean => error?.code === "42703" || error?.code === "PGRST204";

export function mapAppointmentRow(row: Row): Appointment | null {
  const day = Number(row.day);
  const slot = Number(row.slot);
  const source = APPOINTMENT_SOURCES.includes(row.source as AppointmentSource) ? (row.source as AppointmentSource) : null;
  if (!isScoringDay(day) || !Number.isInteger(slot) || slot < 0 || slot > 47 || !source || typeof row.signup_id !== "string") return null;
  return { signupId: row.signup_id, day, slot, source };
}

function patchColumns(patch: SignupPatch): Row {
  const columns: Row = {};
  if (patch.gameName !== undefined) columns.game_name = patch.gameName;
  if (patch.allianceTag !== undefined) columns.alliance_tag = patch.allianceTag;
  if (patch.verified !== undefined) columns.verified = patch.verified;
  if (patch.power !== undefined) columns.power = patch.power;
  if (patch.amounts !== undefined) columns.amounts = patch.amounts;
  if (patch.slots !== undefined) {
    columns.slots = patch.slots;
    columns.times = patch.times;
    // Times saved again: the "your days moved" note has done its work.
    columns.days_moved_at = null;
  }
  if (patch.disabled !== undefined) columns.disabled = patch.disabled;
  if (patch.locale !== undefined) columns.locale = patch.locale;
  if (patch.deviceHash !== undefined) columns.device_hash = patch.deviceHash;
  return columns;
}

/** Without the columns of 0030 a write goes without them. */
function beforeTimes(columns: Row): Row {
  return Object.fromEntries(Object.entries(columns).filter(([name]) => name !== "times" && name !== "days_moved_at"));
}

/**
 * Runs a query that names the sign-up columns; while a deploy runs ahead of migration 0030 the newer columns are
 * missing, and the same query runs once more with the older list (and, for a write, without the newer values).
 */
async function withColumns<T extends { error: { code?: string } | null }>(run: (columns: string, older: boolean) => PromiseLike<T>): Promise<T> {
  const result = await run(COLUMNS, false);
  return noColumn(result.error) ? run(COLUMNS_BEFORE_TIMES, true) : result;
}

function supabaseStore(supabase: SupabaseClient): MinistryStore {
  return {
    async settings() {
      return parseMinistrySettings(await readConfig(supabase, "ministry"));
    },
    async saveSettings(value) {
      await writeConfig(supabase, "ministry", value);
    },
    async list(round) {
      // Above the cap, so a full round is read whole.
      const { data, error } = await withColumns((columns) => supabase.from(TABLE).select(columns).eq("round", round).order("created_at").order("id").limit(MAX_SIGNUPS_PER_ROUND + 100));
      if (error) throw error;
      return (data ?? []).map((row) => mapSignupRow(row as unknown as Row));
    },
    async count(round) {
      const { count, error } = await supabase.from(TABLE).select("id", { count: "exact", head: true }).eq("round", round);
      if (error) throw error;
      return count ?? 0;
    },
    async get(id) {
      const { data, error } = await withColumns((columns) => supabase.from(TABLE).select(columns).eq("id", id).maybeSingle());
      if (error) throw error;
      return data ? mapSignupRow(data as unknown as Row) : null;
    },
    async byGovernor(round, governorId) {
      const { data, error } = await withColumns((columns) => supabase.from(TABLE).select(columns).eq("round", round).eq("governor_id", governorId).maybeSingle());
      if (error) throw error;
      return data ? mapSignupRow(data as unknown as Row) : null;
    },
    async byDevice(round, deviceHash) {
      const { data, error } = await withColumns((columns) => supabase.from(TABLE).select(columns).eq("round", round).eq("device_hash", deviceHash).order("created_at").limit(50));
      if (error) throw error;
      return (data ?? []).map((row) => mapSignupRow(row as unknown as Row));
    },
    async insert(row: NewSignup) {
      const values: Row = {
        round: row.round,
        governor_id: row.governorId,
        game_name: row.gameName,
        alliance_tag: row.allianceTag,
        verified: row.verified,
        power: row.power,
        amounts: row.amounts,
        slots: row.slots,
        times: row.times,
        locale: row.locale,
        device_hash: row.deviceHash,
      };
      const { data, error } = await withColumns((columns, older) => supabase.from(TABLE).insert(older ? beforeTimes(values) : values).select(columns).single());
      if (error) {
        if (error.code === "23505") return "duplicate";
        throw error;
      }
      return mapSignupRow(data as unknown as Row);
    },
    async update(id, patch) {
      const values = patchColumns(patch);
      const { data, error } = await withColumns((columns, older) => supabase.from(TABLE).update(older ? beforeTimes(values) : values).eq("id", id).select(columns));
      if (error) throw error;
      const row = (data as unknown as Row[] | null)?.[0];
      return row ? mapSignupRow(row as unknown as Row) : null;
    },
    async remove(id) {
      const { data, error } = await supabase.from(TABLE).delete().eq("id", id).select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    async removeRound(round) {
      // The appointments go with their sign-ups (foreign key); the marks have no sign-up to follow.
      const { data, error } = await supabase.from(TABLE).delete().eq("round", round).select("id");
      if (error) throw error;
      const marks = await supabase.from(ROSTERS).delete().eq("round", round);
      if (marks.error && !notMigrated(marks.error)) throw marks.error;
      return data?.length ?? 0;
    },
    async roster(round): Promise<RoundRoster> {
      const [held, withDrafts] = await Promise.all([
        supabase.from(APPOINTMENTS).select("signup_id, day, slot, source").eq("round", round).order("day").order("slot").limit(500),
        supabase.from(ROSTERS).select("day, assigned_at, published, published_at").eq("round", round),
      ]);
      // Before migration 0028 the marks have no published copy: players see the appointments as they are.
      const drafts = !noColumn(withDrafts.error);
      const marks = drafts ? withDrafts : await supabase.from(ROSTERS).select("day, assigned_at").eq("round", round);
      if (notMigrated(held.error) || notMigrated(marks.error)) return NO_ROSTER;
      if (held.error) throw held.error;
      if (marks.error) throw marks.error;
      const assignedAt: RoundRoster["assignedAt"] = {};
      const published: RoundRoster["published"] = {};
      const publishedAt: RoundRoster["publishedAt"] = {};
      for (const row of (marks.data ?? []) as Row[]) {
        const day = Number(row.day);
        if (!isScoringDay(day) || typeof row.assigned_at !== "string") continue;
        assignedAt[day] = row.assigned_at;
        if (Array.isArray(row.published)) {
          published[day] = (row.published as Row[]).flatMap((entry) => mapAppointmentRow({ ...entry, day }) ?? []);
          publishedAt[day] = typeof row.published_at === "string" ? row.published_at : row.assigned_at;
        }
      }
      return { appointments: (held.data ?? []).flatMap((row) => mapAppointmentRow(row as Row) ?? []), assignedAt, available: true, published, publishedAt, drafts };
    },
    async takeLate(round, day, signupId, slot) {
      const { data, error } = await supabase.rpc("ministry_take_late", { p_round: round, p_day: day, p_slot: slot, p_signup: signupId });
      if (notMigrated(error)) return "unavailable";
      if (error) {
        // The same half-hour taken in the same moment by a moderator's placing.
        if (error.code === "23505") return "slotTaken";
        throw error;
      }
      return data === "ok" ? "ok" : data === "taken" ? "slotTaken" : data === "held" ? "held" : "unavailable";
    },
    async publish(round, day) {
      // One step in the database (0029), so a free time taken in the same moment is never left out of the copy.
      const atomic = await supabase.rpc("ministry_publish", { p_round: round, p_day: day });
      if (!atomic.error) return;
      if (!notMigrated(atomic.error)) throw atomic.error;
      const held = await supabase.from(APPOINTMENTS).select("signup_id, slot, source").eq("round", round).eq("day", day).order("slot");
      if (held.error) throw held.error;
      const { error } = await supabase.from(ROSTERS).update({ published: held.data ?? [], published_at: new Date().toISOString() }).eq("round", round).eq("day", day);
      if (error && !noColumn(error)) throw error;
    },
    async restore(round, day) {
      // One transaction under the assignment's lock (migration 0036), so a free time taken in the same moment is never lost.
      const atOnce = await supabase.rpc("ministry_restore", { p_round: round, p_day: day });
      if (!atOnce.error) return atOnce.data === true;
      if (!notMigrated(atOnce.error)) throw atOnce.error;
      // Before 0036: read, delete and insert in separate calls, as it was.
      const mark = await supabase.from(ROSTERS).select("published").eq("round", round).eq("day", day).maybeSingle();
      if (mark.error) throw mark.error;
      const snapshot = (mark.data as Row | null)?.published;
      if (!Array.isArray(snapshot)) return false;
      const rows = (snapshot as Row[]).flatMap((entry) => mapAppointmentRow({ ...entry, day }) ?? []);
      // A player removed since the publish has no sign-up to hang an appointment on, and one set aside or no longer on
      // this day is off the list: an appointment put back for them would clash with every later "Assign this day again".
      const known = rows.length === 0 ? { data: [], error: null } : await supabase.from(TABLE).select("id, disabled, slots").in("id", rows.map((row) => row.signupId));
      if (known.error) throw known.error;
      const ids = new Set(((known.data ?? []) as Row[]).filter((row) => onDayList({ disabled: row.disabled === true, slots: parseSlotChoice(row.slots) }, day)).map((row) => row.id as string));
      const out = await supabase.from(APPOINTMENTS).delete().eq("round", round).eq("day", day);
      if (out.error) throw out.error;
      const back = rows.filter((row) => ids.has(row.signupId)).map((row) => ({ round, day, slot: row.slot, signup_id: row.signupId, source: row.source }));
      if (back.length > 0) {
        const { error } = await supabase.from(APPOINTMENTS).insert(back);
        if (error) throw error;
      }
      return true;
    },
    async moveDays(round, rows, days, schedule) {
      const { error } = await supabase.rpc("ministry_move_days", {
        p_round: round,
        p_rows: rows.map((row) => ({ id: row.id, slots: row.slots, times: row.times, moved: row.moved, updated_at: row.updatedAt })),
        p_days: [...days],
        p_schedule: schedule,
      });
      if (!error) return "ok";
      if (notMigrated(error)) return "unavailable";
      if (error.message?.includes("ministry_move_changed")) return "changed";
      throw error;
    },
    async clearAppointments(round, day) {
      const { error } = await supabase.from(APPOINTMENTS).delete().eq("round", round).eq("day", day);
      if (error && !notMigrated(error)) throw error;
    },
    async assign(round, day, rows, first) {
      const { data, error } = await supabase.rpc("ministry_assign", { p_round: round, p_day: day, p_rows: rows.map((row) => ({ signup_id: row.signupId, slot: row.slot })), p_first: first });
      if (notMigrated(error)) return "unavailable";
      if (error) {
        // A free appointment taken in the same moment, or a sign-up removed: nothing was written.
        if (error.code === "23505" || error.code === "23503") return "clash";
        throw error;
      }
      return data === false ? "skipped" : "done";
    },
    async assignFresh(round, day, rows, held) {
      const entries = rows.map((row) => ({ signup_id: row.signupId, slot: row.slot }));
      const atOnce = await supabase.rpc("ministry_assign_fresh", { p_round: round, p_day: day, p_rows: entries, p_held: held });
      if (!atOnce.error) return atOnce.data === false ? "clash" : "done";
      if (atOnce.error.code === "23505" || atOnce.error.code === "23503") return "clash";
      if (!notMigrated(atOnce.error)) throw atOnce.error;
      // Before 0036: empty the day, then the run that keeps what it finds (nothing, unless a player was quicker).
      const out = await supabase.from(APPOINTMENTS).delete().eq("round", round).eq("day", day);
      if (notMigrated(out.error)) return "unavailable";
      if (out.error) throw out.error;
      const { error } = await supabase.rpc("ministry_assign", { p_round: round, p_day: day, p_rows: entries, p_first: false });
      if (notMigrated(error)) return "unavailable";
      if (error) {
        if (error.code === "23505" || error.code === "23503") return "clash";
        throw error;
      }
      return "done";
    },
    async place(round, day, signupId, slot, source) {
      const moved = await supabase.from(APPOINTMENTS).update({ slot, source }).eq("round", round).eq("day", day).eq("signup_id", signupId).select("id");
      if (moved.error) {
        if (moved.error.code === "23505") return "slotTaken";
        throw moved.error;
      }
      if ((moved.data?.length ?? 0) > 0) return "ok";
      const { error } = await supabase.from(APPOINTMENTS).insert({ round, day, slot, signup_id: signupId, source });
      if (error) {
        if (error.code === "23505") return "slotTaken";
        throw error;
      }
      return "ok";
    },
    async swap(round, day, firstId, secondId) {
      // One transaction in the database (migration 0031): both players moved, or nothing changed.
      const atOnce = await supabase.rpc("ministry_swap", { p_round: round, p_day: day, p_first: firstId, p_second: secondId });
      if (!atOnce.error) return atOnce.data === true;
      if (!notMigrated(atOnce.error)) throw atOnce.error;
      // Before 0031: three calls, as it was.
      const { data, error } = await supabase.from(APPOINTMENTS).select("signup_id, slot").eq("round", round).eq("day", day).in("signup_id", [firstId, secondId]);
      if (error) throw error;
      const first = data?.find((row) => row.signup_id === firstId);
      const second = data?.find((row) => row.signup_id === secondId);
      if (!first || !second) return false;
      // The table allows one player per slot at every moment, so the second steps out while the first moves over.
      const out = await supabase.from(APPOINTMENTS).delete().eq("round", round).eq("day", day).eq("signup_id", secondId);
      if (out.error) throw out.error;
      const moved = await supabase.from(APPOINTMENTS).update({ slot: second.slot, source: "moderator" }).eq("round", round).eq("day", day).eq("signup_id", firstId);
      const back = await supabase.from(APPOINTMENTS).insert({ round, day, slot: moved.error ? second.slot : first.slot, signup_id: secondId, source: "moderator" });
      if (moved.error) throw moved.error;
      if (back.error) throw back.error;
      return true;
    },
    async unplace(signupId, days) {
      let query = supabase.from(APPOINTMENTS).delete().eq("signup_id", signupId);
      if (days) {
        if (days.length === 0) return;
        query = query.in("day", [...days]);
      }
      const { error } = await query;
      if (error && !notMigrated(error)) throw error;
    },
    async clearRoster(round, day) {
      // Both in one transaction under the assignment's lock (migration 0036).
      const atOnce = await supabase.rpc("ministry_clear_roster", { p_round: round, p_day: day });
      if (!atOnce.error) return;
      if (!notMigrated(atOnce.error)) throw atOnce.error;
      const held = await supabase.from(APPOINTMENTS).delete().eq("round", round).eq("day", day);
      if (held.error && !notMigrated(held.error)) throw held.error;
      const mark = await supabase.from(ROSTERS).delete().eq("round", round).eq("day", day);
      if (mark.error && !notMigrated(mark.error)) throw mark.error;
    },
  };
}
