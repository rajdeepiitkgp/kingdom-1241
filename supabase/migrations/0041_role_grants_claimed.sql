-- A pre-authorisation by Discord username belongs to the account that first
-- signs in with that username: its Discord user id is stored here, and from
-- then on the grant applies to that account only, whatever it is called. A
-- username can be changed and then registered by somebody else, who would
-- otherwise receive the role at their first sign-in.
--
-- Additive and nullable: the code reads grants without the column while a
-- deploy runs ahead of this migration (and claims nothing then).

alter table public.role_grants add column if not exists claimed_discord_id text;

create index if not exists role_grants_claimed_idx on public.role_grants (claimed_discord_id) where claimed_discord_id is not null;

-- Grants used before this migration: tied to the one account that has the
-- grant's username on file (it signed in with it). A username no account, or
-- more than one, has on file stays unclaimed: the next sign-in with it claims it.
update public.role_grants g
   set claimed_discord_id = p.discord_id
  from public.profiles p
 where g.claimed_discord_id is null
   and g.discord_username is not null
   and p.discord_username = g.discord_username
   and p.discord_id is not null
   and (select count(*) from public.profiles q where q.discord_username = g.discord_username) = 1;
