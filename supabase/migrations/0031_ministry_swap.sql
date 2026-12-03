-- 0031_ministry_swap.sql
--
-- Ministry appointments: two players of a day trade their half-hours in one
-- step.
--
--   ministry_swap()   the moderators' ▲ ▼ onto a time someone holds. The table
--                     allows one player per half-hour at every moment, so two
--                     rows cannot trade in place: the second player steps out,
--                     the first moves over, the second comes back in the
--                     first's half-hour. Before, the site did that in three
--                     calls, and a failure of the last one left the second
--                     player without an appointment. Here it is one
--                     transaction: both moved, or nothing changed. Both count
--                     as placed by hand ('moderator'). Answers false when one
--                     of the two holds no appointment that day any more.
--
--   It takes the lock ministry_assign() takes, so a run, a publish, a late
--   player and a swap never interleave on one day. A function only: additive
--   and idempotent; the previous deploy doesn't call it, and the site falls
--   back to the three calls while it is missing.

create or replace function public.ministry_swap(p_round date, p_day integer, p_first uuid, p_second uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_first smallint;
  v_second smallint;
begin
  perform pg_advisory_xact_lock(hashtext('ministry_assign:' || p_round::text || ':' || p_day::text));
  select slot into v_first from public.ministry_appointments where round = p_round and day = p_day and signup_id = p_first for update;
  if not found then
    return false;
  end if;
  select slot into v_second from public.ministry_appointments where round = p_round and day = p_day and signup_id = p_second for update;
  if not found or p_first = p_second then
    return false;
  end if;
  delete from public.ministry_appointments where round = p_round and day = p_day and signup_id = p_second;
  update public.ministry_appointments set slot = v_second, source = 'moderator' where round = p_round and day = p_day and signup_id = p_first;
  insert into public.ministry_appointments (round, day, slot, signup_id, source)
    values (p_round, p_day, v_first, p_second, 'moderator');
  return true;
end;
$$;

revoke all on function public.ministry_swap(date, integer, uuid, uuid) from public, anon, authenticated;
grant execute on function public.ministry_swap(date, integer, uuid, uuid) to service_role;
