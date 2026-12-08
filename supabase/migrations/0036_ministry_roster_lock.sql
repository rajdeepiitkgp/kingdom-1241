-- 0036_ministry_roster_lock.sql
--
-- Ministry appointments: the last three roster changes that the site still
-- made in several calls now happen in one transaction each, under the lock
-- ministry_assign() takes. Until now a player who took a free appointment
-- (ministry_take_late) in the middle of one of them could be lost.
--
--   ministry_restore()       "Discard the draft": the day's appointments go
--                            back to what players see. In two calls, a free
--                            time taken between reading the published copy
--                            and writing it back was in the copy players see
--                            but no longer in the moderators' roster, so the
--                            next Publish took it away from the player.
--                            Appointments come back only for players still on
--                            the day's list (not removed, not set aside, with
--                            times on that day), as the site did before.
--                            False when the day was never published.
--
--   ministry_assign_fresh()  "Start this day from scratch": every appointment
--                            of the day goes and the new run's places come
--                            in. In two calls, a failure of the second left
--                            the moderators an empty day. p_held is how many
--                            appointments the day held when the run was
--                            planned: another number now means a player took
--                            a free time meanwhile, and nothing is changed
--                            (false: "press again"), as a run that keeps the
--                            fixed placings answers a clash.
--
--   ministry_clear_roster()  a deadline moved back into the future: the day's
--                            appointments and its mark go. In two calls, a
--                            free time taken between them stayed behind as an
--                            appointment on a day that takes sign-ups again.
--
--   Functions only: additive and idempotent. The previous deploy doesn't call
--   them, and the site falls back to its separate calls while they are
--   missing.

create or replace function public.ministry_restore(p_round date, p_day integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_published jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('ministry_assign:' || p_round::text || ':' || p_day::text));
  select published into v_published from public.ministry_rosters where round = p_round and day = p_day;
  if v_published is null or jsonb_typeof(v_published) <> 'array' then
    return false;
  end if;
  delete from public.ministry_appointments where round = p_round and day = p_day;
  insert into public.ministry_appointments (round, day, slot, signup_id, source)
    select p_round, p_day, (entry ->> 'slot')::smallint, s.id, coalesce(entry ->> 'source', 'auto')
    from jsonb_array_elements(v_published) as entry
    join public.ministry_signups s on s.id = (entry ->> 'signup_id')::uuid
    where not s.disabled
      and jsonb_typeof(s.slots -> p_day::text) = 'array'
      and jsonb_array_length(s.slots -> p_day::text) > 0;
  return true;
end;
$$;

revoke all on function public.ministry_restore(date, integer) from public, anon, authenticated;
grant execute on function public.ministry_restore(date, integer) to service_role;

-- p_rows: [{"signup_id": "<uuid>", "slot": 14}, …], as for ministry_assign().
create or replace function public.ministry_assign_fresh(p_round date, p_day integer, p_rows jsonb, p_held integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('ministry_assign:' || p_round::text || ':' || p_day::text));
  if (select count(*) from public.ministry_appointments where round = p_round and day = p_day) <> p_held then
    return false;
  end if;
  delete from public.ministry_appointments where round = p_round and day = p_day;
  insert into public.ministry_appointments (round, day, slot, signup_id, source)
    select p_round, p_day, (entry ->> 'slot')::smallint, (entry ->> 'signup_id')::uuid, 'auto'
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) as entry;
  insert into public.ministry_rosters (round, day) values (p_round, p_day)
    on conflict (round, day) do update set assigned_at = now();
  return true;
end;
$$;

revoke all on function public.ministry_assign_fresh(date, integer, jsonb, integer) from public, anon, authenticated;
grant execute on function public.ministry_assign_fresh(date, integer, jsonb, integer) to service_role;

create or replace function public.ministry_clear_roster(p_round date, p_day integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('ministry_assign:' || p_round::text || ':' || p_day::text));
  delete from public.ministry_appointments where round = p_round and day = p_day;
  delete from public.ministry_rosters where round = p_round and day = p_day;
end;
$$;

revoke all on function public.ministry_clear_roster(date, integer) from public, anon, authenticated;
grant execute on function public.ministry_clear_roster(date, integer) to service_role;
