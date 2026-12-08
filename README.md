# Kingdom 1241

Community website for **Kingshot Kingdom 1241** — rules, announcements, event times in every player's time zone, guides and tools, in ten languages (English, German, Korean, Polish, Arabic, Turkish, Italian, Japanese, Traditional Chinese, French — more are a table row away). Modelled on 1424.win, hosted for free.

**Live today:** site layout, ten languages, Home (with the real alliances of 1241, synced daily from MightPulse, each with its own page, the working gift codes from kingshot.net, checked every hour, and whether transfers are open), **Transfers** (in the menu: open or closed, the game's terms for the window — kingdoms, times, Transfer Power caps — whom to ask and the transfer Discord), Events (same time for everyone, or the day only where each alliance picks its times), Rules, Guides, Tools, the public **KvK prep days** page (what to use, wait for or save on each of the five scoring days, with a live countdown; the council's construction and research buff days of the round show with the battle plan's password), the public **KvK status** page (every KvK of the kingdom with its results from kingshot.net, both kingdoms side by side from MightPulse, a page per KvK, and live prep points while MightPulse's paid plan is active), the password-locked **KvK battle plan** (formations with hero portraits and troop ratios, coordinators, instructions — for both the internal castle battle and KvK, which alternate every two weeks), the separate password-locked **rally-leader plan** (who leads which rally with which of their own heroes and troop ratio), the third password-locked page, the **commander checklist** (what to prepare by phase, ticked off on the commander's device, the battle commander's orders and general guidelines), **Rally Sync** (rooms where rally leaders get their own UTC start time so every rally lands at the same second, with live updates, a clock correction and a countdown that turns red in the last 15 seconds; counter-rally rooms give the counter alliance its launch order; garrison rooms time the defenders' refills so they land between enemy rally hits), the **battle feedback** form players fill in after each battle (star ratings and short texts, Governor ID checked through MightPulse, results, CSV export and an English translations of the answers for the council and an on-demand AI summary run by the owner, deleted automatically after 30 days) a **page guide** ("?") on every finished page, read aloud on request, and the **admin area** (Discord sign-in, roles, battle-plan editor, the announcements on Home, the events, the rules and the guides (with a tab per alliance that plays an event its own way) with a Markdown editor, preview and small images, the alliance pages and the transfer section, feedback results, per-language translation fixes, gift codes, and the owner's settings: Rally Sync limits, alliances, languages, switches and a **Usage** tab that says at a glance whether the free plans hold). What comes next is in [docs/PLAN.md](docs/PLAN.md) § Phases, the one place where the roadmap lives.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Cache Components) on **Vercel**
- [Supabase](https://supabase.com) Postgres + Storage for content and images
- AI translations — [Anthropic Claude](https://platform.claude.com) by default, [Gemini](https://ai.google.dev) as the free alternative, or off — run only when content is added or edited, never on page view
- Tailwind CSS v4, self-hosted fonts (Nunito, Noto Sans KR, Noto Sans Arabic)

See **[SETUP.md](SETUP.md)** for getting the keys, deploying and the CI/CD pipeline, **[docs/PLAN.md](docs/PLAN.md)** for the full product plan and phases, and **[CLAUDE.md](CLAUDE.md)** for the working conventions. **[guide/](guide/README.md)** is the code guide: the whole project explained chapter by chapter for a newcomer, published to GitHub Pages.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional — the site runs on bundled seed content without it
npm run dev
```

## How it fits together

```
src/
  app/[locale]/           pages: / (home), /events, /rules, /guides, /guides/[slug], /alliances/[tag], /transfers, /privacy, /kvk, /kvk/prep, /kvk/status, /kvk/status/[number], /kvk/ministry, /kvk/joiners, /kvk/feedback, /kvk/leaders, /kvk/checklist, /tools, /tools/rally-sync, /tools/rally-sync/[code]
  app/[locale]/admin/     council area (Discord sign-in): overview, battle-plan editor, announcements, events, rules, guides with their alliance sections, alliance pages, transfers, feedback results (paged, print view, CSV export), Rally Sync rooms, gift codes, users, the owner's settings, each with its own "Page guide"; English only
  app/auth/callback       finishes the Discord sign-in (code → session cookies)
  app/api/translate       Supabase webhook → translation provider → writes translations back, refreshes cache
  app/api/revalidate      manual cache refresh
  app/api/kvk/scores      the kingdom's live prep points for the KvK status page (public, CDN-cached for five minutes)
  app/api/rally-sync      a Rally Sync room's state for visitors who unlocked it (+ the server clock), and its chat messages
  proxy.ts                sends /, /events, … to the visitor's language; adds x-request-id; refreshes the admin session
  components/             layout (header, bottom tab bar, language switcher, theme), home, kvk, tools, admin (forms), tour (the guided-tour "?" and overlay, with its read-aloud speaker)
  content/seed/           boilerplate content, heroes, placeholder battle plan, UI strings (en/de/ko/pl/ar) and reviewed machine translations (ui-reviewed.ts)
  lib/auth/               Supabase Auth session (cookies), identity → profile, roles, pre-authorisations, sign-in actions
  lib/admin/              uncached admin loaders, Server Actions (plan editor, users, profile, owner settings: usage, Rally Sync capacity, alliances, languages, translation pause, password rules, feedback defaults), FormData parsers, shared action replies, audit log
  lib/alliances/          the alliances on Home from MightPulse: answer parsers, the sync plan (link by the game's alliance id, follow renames), the hand-edit form (pure), the daily sync (server), and the alliance pages' address and guide list (pages.ts)
  lib/content/            the content editor: images (limits, header checks, names, the browser's shrinking, the store and its daily clean-up), HTML → Markdown for opening stored texts, what the formatting buttons do (the red danger box included), the order of a guide's alliance tabs (pure)
  lib/events/             events: the next occurrence of each (same time for everyone or a whole UTC day, rounds of one or two days), weekday names, the editor's choices (pure)
  lib/transfers/          the transfer window's terms (kingdoms, window, power caps): the stored value read tolerantly, the window in UTC (pure)
  lib/gift-codes/         the gift codes on Home from kingshot.net: the list parser, the sync plan (add, take over, end, prune), the moderators' form (pure), and the hourly check (server)
  lib/usage/              the owner's Usage tab: the database's own figures read tolerantly, the free-plan limits and the rules that judge each line fine, watch or act (pure)
  lib/data/               cached loaders ('use cache' + tags), cache tags per table, Supabase ↔ app type mappers
  lib/config/             the owner's settings (table app_config): read and write, tolerant number settings, the readers the site uses (defaults on any problem)
  lib/i18n/               language registry (direction, font, translation style), fallback helper, negotiation, the translation review's checks (ui-review.ts, content-review.ts)
  lib/kvk/                password locks (one signed cookie per page: plan, leaders, checklist), Server Actions, formation helpers, the prep-week schedule and item × day table (`prep.ts`), the council's buff days per round (`prep-schedule.ts`)
  lib/joiners/            joiner survey: battle hours, troop and hero answers, the settings per plan, counts and filter (survey.ts, pure), form rules, Server Actions, the table or memory store
  lib/ministry/           ministry sign-ups: buff-day sections, half-hour slots, scores and ranking, deadlines (ministry.ts, pure), form rules, the assignment of the appointments (assign.ts, pure) and its runs at the deadline (roster.ts), the store (database or memory), Server Actions, prune
  lib/rally-sync/         Rally Sync: timing maths, garrison refills, the counter-rally order, game-chat texts, the room chat's rules and room rules (pure), password/cookie/invite signatures, storage (Supabase or in-memory for local review), Server Actions, a small Realtime client, device memory, countdown sounds, the room limits per type (capacity)
  lib/retro/              battle feedback: question catalogue, form rules, MightPulse lookup, summary maths, results paging and the hide-names view, CSV, retention and prune
  lib/log.ts              structured logger (pretty in dev, JSON lines in production) + request ids
  lib/translate/          provider switch (Anthropic / Gemini / off), shared prompt + glossary, batched row translator with change hashes
  lib/backup/             what the encrypted content backup contains (tables and the image files) and how it is restored (pure; the script is scripts/backup.ts)
  lib/vercel/             which old Vercel deployments to delete (pure; the script is scripts/prune-deployments.ts)
  lib/tools/              pure calculator logic (rally refill, pack value)
  lib/tour/               guided tours: which tours a device has seen, where the step card goes, which voice reads a step aloud (pure); each feature keeps its own steps (lib/rally-sync/tours.ts, lib/admin/tours.ts, lib/kvk/tours/ with one file per page, lib/tour/home.ts)
tests/                    unit tests, same tree as src/ (tests/lib/kvk/access.test.ts ↔ src/lib/kvk/access.ts); tests/architecture keeps server-only code out of Client Components, every page's slice of the interface strings complete and docs/QA.md in step with the tests
e2e/                      browser tests (Playwright) against an offline build: every page in every language on three devices, tours, the locked pages, Rally Sync between two devices; e2e/live is the daily read-only look at the live site. The specs they check are in docs/QA.md
public/heroes/            128px hero portraits (from kingshotdata.com)
public/items/             128px game icons for the KvK prep page (kingshotdata.com, kingshot.net, kingshotwiki.com, g2384/Kingshot-Data)
supabase/
  migrations/000N_*.sql     schema, one additive file per change (init, kvk, admin auth, game names, alliance tag, unlock throttle, …)
  webhooks.sql              wires every content table to /api/translate (Maintenance → webhooks runs it)
  config.toml               Supabase auth settings declared in code (Maintenance → config-push applies them)
scripts/
  seed.ts                 npm run db:seed
  translate.ts            npm run translate
  ui-review.ts            npm run ui:review (read-only export of the live UI strings for the /translation-review skill)
  content-review.ts       npm run content:review (read-only export of the battle plan and other content for the same review)
  content-fixes.ts        npm run content:fixes (applies the review's content fixes; preview without --apply)
  dev-admin.ts            npm run dev:admin (local admin account, see SETUP.md § 8.3)
  backup.ts               npm run backup (encrypted dump of all content and the images, and its restore, SETUP.md § 10)
  prune.ts                npm run prune (deletes battle feedback past its retention period, closed Rally Sync rooms and unused editor images, SETUP.md § 9a/9b/9f)
  prune-deployments.ts    npm run deployments:prune (deletes old Vercel deployments, SETUP.md § 5)
  vercel-ignore-build.sh  Vercel runs it before each build: skips builds nothing on the site needs, and the PAUSE_DEPLOYS switch (SETUP.md § 5)
vercel.json               runs the server code in Frankfurt (fra1), next to the database, and names the build check above (SETUP.md § 5)
guide/                    the code guide (Starlight, its own package.json): chapters in guide/src/content/docs, published to GitHub Pages by the Guide workflow
.github/workflows/        CI (lint/typecheck/test/build/browser tests, JUnit summary), E2E live (daily read-only check of the live site), Deploy database (migrations; dry run on PRs), Maintenance (seed, translate, revalidate, weekly encrypted backup, webhooks, config push), Gift codes (hourly kingshot.net check), Prune deployments (old Vercel deployments, after every deploy), Guide (builds the code guide and publishes it to GitHub Pages); dependabot.yml for updates
```

### Languages and translation

- The list of offered languages is the `languages` table (seeded in `src/content/seed/languages.ts`: ten languages, English first). Each code maps to a text direction and font stack in `src/lib/i18n/languages.ts`; Arabic renders fully right-to-left.
- Every translatable field is a JSON object `{"en": …, "de": …}`. English is the source; pages fall back to English for anything missing.
- Translation happens in `src/lib/translate`: a Supabase webhook (or `npm run translate`) sends the English text with a game-term glossary to the configured provider (Anthropic Claude or Gemini; `TRANSLATION_PROVIDER` switches or turns it off). A hash of the English source is stored on the row, so unchanged rows — including the pipeline's own writes — are skipped.
- The `/translation-review` skill (`.claude/skills/translation-review/`) reviews the machine-translated interface strings in Claude Code and fixes them through `src/content/seed/ui-reviewed.ts` (applied by `sync-ui`); it also reviews the battle plan and other content, whose fixes the owner applies with `npm run content:fixes`; see SETUP.md § 2.

### KvK battle plan

`/kvk` is locked with one shared password per plan (`kvk_plans.password`). A correct entry sets an HttpOnly cookie holding an HMAC of the plan id and password, so changing the password logs everyone out. The `kvk_*` tables have no public read policy; the server reads them with the service-role key only after checking the cookie, and the password never reaches a component. Formations reference the `heroes` table; players tick off the ones they saved in the game (kept in their browser).

`/kvk/leaders` is the rally-leader plan of the same battle, behind its own password (`kvk_leader_briefs.password`, never the plan's) and its own cookie and throttle scope; `kvk_leader_rules` holds the leaders' instructions (for every leader, rally leads or garrison leads) and `kvk_rally_leaders` who leads which rally: battle team, position, UTC start time, when to use pets, heroes and ratio.

`/kvk/checklist` is the battle commander's checklist for the same battle, again behind its own password (`kvk_checklist_briefs.password`; no two pages of a battle may share one) and its own cookie and throttle scope. `kvk_checklist_items` are the tasks by phase (before battle day, battle day before the start, during, after), which the commander ticks off in their browser (per plan, so the next battle starts fresh), and `kvk_checklist_rules` the commander's orders and the general guidelines as do / don't / info lines. The header's KvK entry is a dropdown with all three pages.

`/kvk/prep` is public: the KvK preparation week, which repeats every four weeks (Day 0 on Sunday, Days 1–4 Monday to Thursday 00:00–24:00 UTC, Day 5 from Friday 00:00 UTC until the invasion on Saturday 10:00 UTC, shields up 10:00–22:00 UTC around the 12:00–17:00 UTC castle battle). Prep proper starts on Monday; Sunday is the get-ready day. The page shows a live status card, one tab per day with its own countdown, each day's ✅ use / 🆗 also counts lists with the points per item, ⚠ get-ready items, the council's tips (intel stacking with Master Pan, bison skill, Alliance RSS node, gathering speed boost, War Academy research, shield and home coordinates), the item × day table and the "save these for KvK" list. The schedule, the table, the points (the council's sheet, checked against the in-game Point Sources) and the tips are fixed in `src/lib/kvk/prep.ts` and the `prep.*` interface strings; a change is a PR. One thing is the council's call per round: the game scores Truegold, Tempered Truegold and construction speedups, and Truegold Dust and research speedups, on Days 1, 2 and 5 alike, so everyone sees them ✅ on all three days, and which day gets the construction and which the research minister buff is set by moderators on `/admin/prep` (one app_config value) and shown on the prep page with the battle plan's password, where the ✅ narrows to the chosen day. The client picks today and fills the countdowns; the board streams in behind Suspense once the gate has read the cookie. Item pictures are 128px WebP files in `public/items/` (downloaded once, rendered `unoptimized` like the hero portraits); items without one keep their emoji.

`/kvk/status` is public: how the kingdom did in every KvK (one value, app_config `kvk_record`, plus the council's season recaps, table `kvk_recaps`, migration 0037, written on `/admin/kvk-recaps`; code in `src/lib/kvk/record/`). The pairings and results come from kingshot.net, both kingdoms' numbers with their strongest players and alliances from MightPulse's free key, for the kingdom set in the site settings. The hourly gift-code run asks for a look, which happens once a day and hourly only while a result is awaited (`syncDue`); the pages are rebuilt only when the record changed. Each KvK has its own page (`/kvk/status/[number]`) with a snapshot of both kingdoms, kept current until the battle Saturday and frozen then. Prep points and the ranking of who scored them (players and alliances of both kingdoms; names and points only) show only with MightPulse's paid plan ("Mighty"): with it they are stored with the KvK and the points refresh live during the prep week through `GET /api/kvk/scores`; without it neither is drawn. The ten neighbouring kingdoms (five below and five above ours by number) are read from kingshot.net once a season each (their record and newest KvK). The owner's Usage tab says which MightPulse plan the key is on. Both pages are tabs, and a tab shows only when there is something in it. `KVK_RECORD_STORE=memory` shows a made-up record locally.

`/kvk/joiners` is the joiner survey of the active battle plan, behind the plan's password (table `kvk_joiner_responses`, migrations 0032 and 0034; the council's note is translated through `kvk_joiner_notices`, migration 0033; code in `src/lib/joiners/`): the hours of the battle a player can play, tier and Truegold level per troop type, the council's joiner heroes they have with the top-right skill at level 5, and a note; one answer per Governor ID and plan. Moderators open it, pick the heroes and read the counts, the filtered list and the CSV on `/admin/joiners`.

`/kvk/ministry` is where players sign up for the king's buff days of a KvK prep week, behind the battle plan's password (table `ministry_signups`, migration 0026; code in `src/lib/ministry/`). The buff days come from the council's prep schedule (construction and research as set on `/admin/prep`, training on Day 4; construction and research on one day are one section with one list); each has 48 half-hour appointments from 00:00 to 24:00 UTC. A player gives a Governor ID (checked through MightPulse like the feedback form, fail-open), what they will use (Truegold, Tempered Truegold, Truegold Dust, speedups in days and hours) and the times they can take; the browser that signed up may change or withdraw the entry until that day's deadline, one browser may sign up several accounts, and anyone else asks a moderator. Moderators open a round (one at a time: opening one closes the other) and set a deadline per buff day on `/admin/ministry` (app_config `ministry`; default a day before the day starts), see each day's players ranked by the KvK points their numbers are worth, with MightPulse's power figure and a strip showing which appointments nobody can take, and add, edit, set aside or remove entries. `MINISTRY_STORE=memory` (ignored on Vercel) keeps everything in the server process for local review and the browser tests. At each day's deadline the site gives the appointments out by itself (migration 0027; as many of the 48 filled as possible, a player only in a time they picked, one per player, the higher score first), moderators run it again or place a player by hand, and the Ministry page shows the roster with the free times highlighted. After a day's deadline the appointments are published by themselves; what moderators change afterwards is a draft until they publish it (migration 0028). **Late sign-ups** (migration 0029): a day past its deadline keeps its card in the form for players without an appointment that day while a half-hour is free. The picker's buttons say how many of their half-hours are left; on Save the player holds the earliest free one inside the times picked, shown on their card and the roster at once (source `late`). Only half-hours free for players **and** in the moderators' draft are offered, and the appointment is written to both in one step (`ministry_take_late`), so a draft is never rejected or rearranged by a late player. The time is held, but a moderator still makes the appointment in the game: the player is told to message one, and the council's Discord webhook (`ALERT_DISCORD_WEBHOOK_URL`) gets a line with the player, the day and the half-hour.

### Rally Sync

`/tools/rally-sync` coordinates rally leaders so their rallies land at the same second (start = hit − rally timer − march). Moderators create rooms in the admin area (how many of each kind may be open at once, and how many leaders and browsers each takes, is the owner's setting on the admin Settings page, kept within what Supabase's free plan allows); players open a room with its invite link or its ID and password, and leaders add their name and march time. The coordinator (the creator's device or the coordinator link) sets the hit time with *Re-sync* (one tap; two while a rally is running, so a stray tap can't replace it) or a UTC time. A **counter-rally** room (each room's mode is fixed when it is created) has no hit time: it shows the counter alliance's launch order, slowest march first, and every other leader's cue, the countdown of an earlier counter rally (seen in the game's alliance war list) at which to start, so all of them land in the same second. Every browser in a room is an instance with its own signed cookie: the coordinator sees them all ("In the room": own name, leader name or "Watcher" + tag) and can remove any, and a password change keeps everyone who is in. Every room has a plain text **chat** for everyone in it, opened like a messenger from a floating button that counts the new messages (a window on a laptop, a sheet on a phone; three quick notes for a new message when sound is on, quiet around the player's own countdown; named like the list, a crown on a coordinator's message, the last 100 kept, gone with the room; no translation, the browser's page translation can do it), which the coordinator can clear, and in which the coordinator can pin one message that then sits under the room's status line. A **garrison** room (fixed when the room is created) is for defenders instead: the coordinator marks each incoming enemy rally by tapping the countdown the game shows, the enemy leaders' recorded march times turn that into hit times, and every player's page works out when to send their refill so it lands in the gap between two hits, from a march time that stays on their device. Tables `rally_sync_rooms` (the garrison state is one JSON column), `rally_sync_leaders` and `rally_sync_instances` (migrations 0012–0015) have no policies; the database enforces the limits and broadcasts a content-free ping on a per-room Realtime topic, and pages refetch through `/api/rally-sync/[code]`, which also gives them the server clock. Rooms close after 30 minutes with nobody on the page (pg_cron and `npm run prune` delete them). Each room has a "?" in its status line for a short guided tour of the parts that visitor sees, in their language. Details in SETUP.md § 9b.

### Logging

Server code logs through `createLogger(scope)` (`src/lib/log.ts`): coloured lines in development, JSON lines in production that Vercel's log viewer parses. Route handlers, the unlock action and the admin actions tag every line with a `reqId`, which is also returned as the `x-request-id` header.

### Caching

Pages are prerendered and content is cached for a day (`cacheLife('content')` in `next.config.ts`): every change expires its cache at once (the editors, the translation webhook, the syncs, `/api/revalidate`), so the daily refresh is only a safety net, and a short one would spend Vercel's ISR writes (each refresh writes the page again in every language). Announcements and gift codes that run out are taken off Home by the hourly gift-code run.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` / `npm run build` / `npm start` | Next.js |
| `npm run lint` / `npm run typecheck` / `npm run test` | ESLint, TypeScript, Vitest (tests in `tests/`) |
| `npm run e2e` | Browser tests (Playwright, `e2e/`): builds the site offline with no keys, then runs every spec on three devices (docs/QA.md; `npx playwright install chromium webkit` once) |
| `npm run db:seed` | Insert seed content into Supabase (idempotent) |
| `npm run translate` | Translate missing/outdated content with the configured provider |
| `npm run dev:admin` | Create the local development admin account (SETUP.md § 8.3) |
| `npm run backup` | Encrypted dump of all content and admin tables plus the content images; `-- --restore <file> --yes` writes it back, images included (SETUP.md § 10) |
| `npm run prune` | Delete battle feedback past its retention period, closed Rally Sync rooms and editor images no text uses (`-- --dry-run` to preview; SETUP.md § 9a, § 9b, § 9f) |
| `npm run deployments:prune` | Delete old Vercel deployments, keeping the live one, the one before it and open pull requests' previews (`-- --dry-run` to preview; needs `VERCEL_TOKEN`, SETUP.md § 5) |

## License

All rights reserved. The code is public to read, but it is not open source and no license is granted: the code, its logic and its design may not be copied, reused or re-created (also not with AI tools) without written permission. Kingshot's names and images belong to the game's publisher. See [LICENSE](LICENSE). Found a security problem? [SECURITY.md](SECURITY.md) says how to report it privately.
