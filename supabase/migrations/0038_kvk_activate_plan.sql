-- 0038_kvk_activate_plan.sql
--
-- Battle plans: switching the active plan in one step.
--
--   kvk_activate_plan()   only one plan may be active (the unique partial
--                         index kvk_plans_one_active_idx of 0002), so two rows
--                         cannot trade the flag in one statement: the others
--                         are switched off, then this one on. Until now the
--                         site did that in two calls, and a failure of the
--                         second left the kingdom without an active plan (the
--                         battle pages said "no plan") until a moderator
--                         pressed Save again. Here it is one transaction: the
--                         plan is active, or nothing changed. Answers false
--                         when the plan is gone.
--
--   A function only: additive and idempotent. The previous deploy doesn't
--   call it, and the site falls back to its two calls while it is missing.

create or replace function public.kvk_activate_plan(p_plan uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Two moderators activating different plans at the same moment go one after the other.
  perform pg_advisory_xact_lock(hashtext('kvk_activate_plan'));
  perform 1 from public.kvk_plans where id = p_plan for update;
  if not found then
    return false;
  end if;
  update public.kvk_plans set active = false where active and id <> p_plan;
  update public.kvk_plans set active = true where id = p_plan and not active;
  return true;
end;
$$;

revoke all on function public.kvk_activate_plan(uuid) from public, anon, authenticated;
grant execute on function public.kvk_activate_plan(uuid) to service_role;
