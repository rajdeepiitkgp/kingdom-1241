-- Joiner survey: the council's note to players, translated like the battle
-- plan's intro.
--
--   * kvk_joiner_notices  one row per battle plan that has a note: `intro` is
--                         the sanitised HTML per language (English from the
--                         admin page, the others from the translation
--                         pipeline or a moderator's correction),
--                         `intro_source` the Markdown per language, as on
--                         kvk_plans and the brief tables. The English Markdown
--                         also stays in app_config `joiner_survey` (`notice`),
--                         which the admin page edits: the survey page shows
--                         this row's translation only while its English is
--                         that text, else the text itself.
--
--   Same rules as the other kvk_* tables: RLS on, NO policy for anon or
--   authenticated, read on the server with the service role after the battle
--   plan's password was checked. Additive: the previous deploy ignores the
--   table, and the new code shows the note untranslated while it is missing.
--   The webhook trigger comes with Maintenance `webhooks` (supabase/webhooks.sql).

create table if not exists public.kvk_joiner_notices (
  id            uuid primary key default gen_random_uuid(),
  plan_id       uuid not null unique references public.kvk_plans (id) on delete cascade,
  intro         jsonb not null default '{}'::jsonb,      -- sanitised HTML per language
  intro_source  jsonb,                                   -- Markdown per language (as kvk_plans.intro_source)
  source_hash   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists kvk_joiner_notices_updated_at on public.kvk_joiner_notices;
create trigger kvk_joiner_notices_updated_at before update on public.kvk_joiner_notices
  for each row execute function public.set_updated_at();

alter table public.kvk_joiner_notices enable row level security;

-- Deliberately NO policies: like the battle plan, only the service role reads it.
