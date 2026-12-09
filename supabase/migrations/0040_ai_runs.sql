-- The owner's Usage tab: the site's own count of AI tokens.
--
--   * ai_runs  one row per run that called the model: a translation after an
--              edit (the webhook), the Maintenance translate run, and the
--              feedback page's two AI buttons. It holds when, which job, the
--              provider and model, the table a translation worked on, and the
--              requests and tokens: no text, no name, no id of a row.
--
--   Service role only, like app_config: RLS on and no policy, so the public
--   key reads nothing. The daily prune deletes rows after 90 days.
--   Additive: the previous deploy ignores the table, and the new code notes
--   nothing and shows "not counted yet" while it is missing.

create table if not exists public.ai_runs (
  id             bigint generated always as identity primary key,
  at             timestamptz not null default now(),
  job            text not null check (char_length(job) between 1 and 40),
  model          text not null default '' check (char_length(model) <= 100),
  target         text check (target is null or char_length(target) <= 80),
  requests       integer not null default 0 check (requests >= 0),
  input_tokens   bigint not null default 0 check (input_tokens >= 0),
  output_tokens  bigint not null default 0 check (output_tokens >= 0)
);

create index if not exists ai_runs_at_idx on public.ai_runs (at);

alter table public.ai_runs enable row level security;
