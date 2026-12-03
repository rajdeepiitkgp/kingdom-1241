-- Joiner survey: before a battle, players tell the council whether they can
-- join rallies (/kvk/joiners, behind the battle plan's password).
--
--   * kvk_joiner_responses  one row per player and battle plan, keyed on the
--                           Governor ID. `hours` are the hours of the battle
--                           the player can play, each as its start in minutes
--                           after 00:00 UTC of the battle's day ([720, 780]).
--                           `troops` is the tier and Truegold level per troop
--                           type ({"infantry": {"tier": "t11", "tg": 8}, …}),
--                           `heroes` the ids of the listed joiner heroes the
--                           player has with the top-right skill at level 5
--                           (["<hero id>", …]). `device_hash` is the
--                           sha256 of a key that stays in the browser that
--                           answered: that browser may change or withdraw the
--                           answer, everyone else asks a moderator.
--                           The daily prune deletes a battle's rows 30 days
--                           after its start; they also go with their plan.
--
--   Whether a plan's survey is open and which heroes it asks about is one
--   app_config value, `joiner_survey`.
--
--   No policies: read and written on the server with the service role only.
--   Additive and idempotent.

create table if not exists public.kvk_joiner_responses (
  id            uuid primary key default gen_random_uuid(),
  plan_id       uuid not null references public.kvk_plans (id) on delete cascade,
  governor_id   text not null check (governor_id ~ '^[0-9]{4,16}$'),
  game_name     text not null default '' check (char_length(game_name) <= 40),
  alliance_tag  text check (char_length(alliance_tag) <= 8),
  verified      boolean not null default false,          -- Governor ID and name confirmed through MightPulse
  power         bigint check (power is null or power >= 0), -- as MightPulse reported it
  hours         jsonb not null default '[]'::jsonb check (jsonb_typeof(hours) = 'array' and pg_column_size(hours) <= 400),
  troops        jsonb not null default '{}'::jsonb check (jsonb_typeof(troops) = 'object' and pg_column_size(troops) <= 400),
  heroes        jsonb not null default '[]'::jsonb check (jsonb_typeof(heroes) = 'array' and pg_column_size(heroes) <= 2000),
  note          text not null default '' check (char_length(note) <= 500),
  device_hash   text check (char_length(device_hash) <= 64),
  locale        text not null default 'en' check (char_length(locale) <= 10),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint kvk_joiner_responses_one_per_governor unique (plan_id, governor_id)
);

create index if not exists kvk_joiner_responses_device_idx on public.kvk_joiner_responses (plan_id, device_hash);

drop trigger if exists kvk_joiner_responses_updated_at on public.kvk_joiner_responses;
create trigger kvk_joiner_responses_updated_at before update on public.kvk_joiner_responses
  for each row execute function public.set_updated_at();

alter table public.kvk_joiner_responses enable row level security;

-- Deliberately NO policies: read and written on the server with the service role only.
