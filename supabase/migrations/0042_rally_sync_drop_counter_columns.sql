-- The first counter-rally design asked for the enemy's "lands in" time and an
-- offset; the launch order replaced both on 27 Oct 2026. Since the deploy
-- before this migration (PR #191) no code reads or writes these two columns,
-- and rooms are read with "*", so the previous deploy doesn't notice them go.
-- A room lives a day at most, so no data of use is lost.
--
-- Idempotent: a manual run and the CLI run can both apply it.

alter table public.rally_sync_rooms
  drop column if exists counter_offset_seconds,
  drop column if exists enemy_hit_at;
