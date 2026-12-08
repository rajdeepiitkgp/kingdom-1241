-- KvK status: a season recap per KvK, written by the council.
--
--   * kvk_recaps  one row per KvK of the kingdom (`kvk_number`, as the KvK
--                 status page counts them): a title and a text per language.
--                 `body` is the sanitised HTML (English from the admin page,
--                 the others from the translation pipeline or a moderator's
--                 correction), `body_source` the Markdown per language, as on
--                 announcements. `source_url` names where the summary comes
--                 from (optional, shown as a link under the text).
--
--   Public content like announcements: RLS on, anon reads published rows.
--   Additive: the previous deploy ignores the table, and the new code shows
--   no recap tab while it is missing. The webhook trigger comes with
--   Maintenance `webhooks` (supabase/webhooks.sql).

create table if not exists public.kvk_recaps (
  id           uuid primary key default gen_random_uuid(),
  kvk_number   integer not null unique check (kvk_number between 1 and 9999),
  title        jsonb not null default '{}'::jsonb,
  body         jsonb not null default '{}'::jsonb,      -- sanitised HTML per language
  body_source  jsonb not null default '{}'::jsonb,      -- Markdown per language
  source_url   text not null default '' check (char_length(source_url) <= 300),
  published    boolean not null default true,
  source_hash  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

drop trigger if exists kvk_recaps_updated_at on public.kvk_recaps;
create trigger kvk_recaps_updated_at before update on public.kvk_recaps
  for each row execute function public.set_updated_at();

alter table public.kvk_recaps enable row level security;

drop policy if exists "public read kvk recaps" on public.kvk_recaps;
create policy "public read kvk recaps" on public.kvk_recaps
  for select to anon, authenticated using (published);
