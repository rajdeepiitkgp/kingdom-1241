---
name: content-draft
description: Turn the owner's notes (rough text, Discord copies, screenshots, a MightPulse article) into paste-ready English text for the Kingdom 1241 admin forms - announcements, events, rules, guides, alliance pages, transfers, gift codes, the battle plan with its leader and checklist pages, the joiner survey's note, battle groups, the feedback form and the season recap - one block per form field, within each field's limits, as a Markdown draft file. Use when the owner asks to write, draft or prepare a notice, announcement, battle plan, KvK text, guide, rule or recap. Never writes to the database.
---

# Drafting content for the admin forms

The owner writes what players need to know, in any form. You return the text for each admin form field, ready to paste, in the editor's own Markdown and within the field's limits. Then the owner pastes it, checks the Preview tab, and saves. The site translates it into the other languages by itself.

**Never write to the database** and never call the site's API. The owner pastes and publishes.

## Before writing

1. **Work out where it goes.** Find the admin page and the fields in the catalogue below. If the notes could go on two pages (an announcement or a rule? the battle plan's intro or the leaders' instructions?), say which you chose and why, in one line.
2. **Never invent facts.** Times, dates, alliance names, players, rules, numbers and rewards come from the owner. Where something is missing, write `[TODO: what is missing]` in the text and list it under **Questions** at the end. Seed and placeholder content in the repository is not a source of real kingdom facts.
3. **Keep secrets out of the repository.** The battle plan, the leaders' page, the commander's checklist, the joiner survey's note and the battle groups are secret, and the repository is public. Never write those drafts, or the owner's notes for them, into the repository, a commit, a pull request, an issue or a web search.

## Where the draft goes

- **In Claude Code:** write the draft to `~/Documents/kingdom-1241-content/drafts/<YYYY-MM-DD>-<what>.md` (create the folder if it is missing), and show the same text in the reply. The folder is outside the repository on purpose.
- **In the Claude app** (no file system): give the draft in the reply, or as a downloadable Markdown file if the app offers one.

Lay the draft out like this, one block per field, in the order of the form:

`````markdown
# <What>: draft of <date>

**Paste into:** /en/admin/<page> → <form or tab>

## Title (English) · max 120
Text to paste

## Text (English, Markdown) · max 20,000 · up to 3 images
````markdown
The Markdown to paste: copy what is between the fences.
````

## Settings
- Leaves Home at (UTC): Sunday 21 Dec 2026, 00:00
- Draft / Published: Published

## Questions
- [TODO] items the owner still has to answer.
`````

Put every Markdown field inside a four-backtick fence, so its own `##` headings, `>` boxes and tables can't be mistaken for the draft's layout. Plain text fields stay unfenced. For dropdowns, dates and switches, name the value as the form writes it (see the catalogue).

## Writing for players

- **English only.** A small model translates every saved text into the other site languages. Write short sentences with one idea each. Avoid idioms, sarcasm, slang and short forms that don't translate ("ASAP", "RL", "gg", "pls"): write "as soon as possible", "rally leader".
- **Use the site's game words** and keep them the same in every text: rally, rally leader, joiner, garrison, counter-rally, castle battle, KvK, prep days, shield, teleport, Governor ID, buff, ministry. [KvK] and [TMP] are the kingdom's two battle alliances, for rallies and counter-rallies; everyone joins one for the battle. Alliance tags are case-sensitive: write them exactly as in the game, since [NAM] and [Nam] are different alliances.
- **Times.** Game time is UTC, and players live in every time zone.
  - The battle plan's intro, the leaders' instructions, the commander's brief and the joiner survey's note fill in the battle's start time for each reader in their own zone and language. Write these tokens instead of a date or time: `{{when}}` ("tomorrow", "in 3 days"), `{{date}}` ("Saturday, December 20"), `{{time}}` (their local clock), `{{utc}}` ("12:00 UTC"). They work only for the battle's start, as set in the plan.
  - Everywhere else, and for any other time, write the UTC time with the weekday and the date: "Saturday 20 Dec, 12:00 UTC". Never write "tomorrow", "tonight" or "this weekend": the text stays up for days, and its reader may be a day ahead.
- **The two boxes.** A line starting `> ` is the gold box, for the one thing nobody may miss. `> [!DANGER]` on a line of its own, followed by `> ` lines, is the red box, for what is forbidden or punished. Use one or two per text, not one per paragraph.
- **Structure.** `##` and `###` headings (a `#` heading is shown as `##`). `- ` lists and `1. ` numbered lists. `**bold**` sparingly. Tables are fine, but phones are 390 px wide, so keep at most four or five short columns. Links are full `https://` addresses.
- **Images can't go into a draft.** Mark the spot (`[Add the screenshot of … here, in the editor]`); the owner adds it with the editor's image button. Announcements and rules take 3, guides 10. The battle pages, the joiner note, the recap and the transfer texts take none.
- **Emoji** are fine as markers at the start of a line or heading, sparingly: they appear unchanged in every language.
- **Never put a password, a Governor ID or anything about a player beyond their in-game name** in a text. Passwords go in their own fields (the form's Suggest button makes a six-digit code), and the drafts never contain them.

## The fields

Admin addresses start with `/en/admin`. Limits are characters. "Markdown" means the editor with the formatting buttons and a Preview tab; "text" is a plain field (line breaks kept where noted). Everything marked English is translated automatically, unless it says otherwise.

### Public pages (moderators)

| Page | Field | Kind and limit |
| --- | --- | --- |
| `/announcements` (Home) | Title (English) | text, 120 |
| | Text (English) | Markdown, 20,000, up to 3 images |
| | Leaves Home at (UTC, optional) | date and time, for news with an end |
| `/events` | Name (English) | text, 80 |
| | Icon | one emoji |
| | Summary (English) | text, 300: one or two sentences on the card |
| | Kind, Card colour, Guide | dropdowns (the guide the card links to) |
| | Who sets the time | one start for everyone, or each alliance sets its own times (the card then shows the day only) |
| | Start time (UTC) | any past or coming round; only for one start for everyone |
| | Duration of one round + Unit; Repeats every … days; Second day: … days later | numbers; empty repeat = one-time event |
| `/rules` | Topic: Name (English), Icon, Address | text 120, one emoji, the `#address` of the tab |
| | Rule: Topic, Rule (English) | dropdown; text, 120, the rule in one line |
| | Explanation (English) | Markdown, 20,000, up to 3 images |
| `/guides` | Title (English), Icon, Summary (English), Address | text 120, one emoji, text 300, address from the title if empty |
| | Text for everyone (English) | Markdown, 20,000, up to 10 images |
| | Alliance section: Alliance, How this alliance plays it (English) | dropdown; Markdown, 20,000, up to 10 images |
| `/alliances` | About the alliance (English) | text, 1,000, line breaks kept |
| | Requirements (English) | text, 300 |
| | Languages | text, 40, not translated ("EN / DE") |
| | Discord invite (optional) | a never-expiring discord.gg link |
| `/gift-codes` | Code | exactly as given, case-sensitive |
| | What it gives (optional) | text, English |
| | Expires (UTC, optional) | date and time |
| `/kvk-recaps` | KvK, Title (English) | dropdown; text, 120 |
| | Text (English) | Markdown, 20,000, no images. Every `## ` heading starts a new card; a table cell that starts with ✅ or ❌ becomes a green or red chip |
| | Source link (optional) | the article's https address |

### Transfers (`/transfers`, administrators)

| Field | Kind and limit |
| --- | --- |
| Transfers | open or closed |
| Transfer group: first and last kingdom; Window opens / closes (UTC); Power cap, regular and leading kingdom (millions) | numbers and dates, shown while open |
| While open: anything else players should know (English, optional) | Markdown, 1,500, no images |
| Whom to ask about a transfer (English, optional) | Markdown, 500, no images, always shown: name a role ("a moderator in game"), not a person's private contact |
| Discord invite for transfers (optional) | link |

### Battle pages (secret; `/kvk` → the plan)

| Tab | Field | Kind and limit |
| --- | --- | --- |
| Plan | Title (English) | text, 120 |
| | Event; Opponent | castle battle or KvK; text, 60, KvK only ("Kingdom 1198") |
| | Battle starts / ends (UTC) | the start in the future; the end optional |
| | Minimum hero stars; Top expedition skill level | numbers |
| | Introduction (English, Markdown) | Markdown, no images, with `{{when}}` `{{date}}` `{{time}}` `{{utc}}` |
| | Formations: Preset, Side, Role, Note (English) | dropdowns (Attack / Defence / Either; leader / joiner / Either); note text, 200 |
| | Coordinators: Team, In-game name, Home alliance, Note (English) | [KvK] rally or [TMP] counter; name; tag; note text, 200 |
| | Instructions: Kind, Instruction (English) | ✅ Do, ⛔ Don't or ℹ️ Info; text, 400, one line each |
| Leaders | Instructions for the leaders (English, Markdown) | Markdown, no images, battle tokens |
| | Leader rules: For, Kind, Instruction (English) | Every leader / Rally leads / Garrison leads; Do, Don't or Info; text, 400 |
| | Rallies: Rally (English), Side, Battle team, Leader's in-game name, Home alliance, Position (English), Start the rally at (UTC), Activate pets, Note (English) | text 120; Rally (attack) / Garrison (defence) / Either; [KvK] or [TMP]; name 60; tag; text 120 (where to teleport or stand); optional time; minutes after the start (the boost lasts 2 h and must end inside the battle); text 200 |
| Checklist | Commander's brief (English, Markdown) | Markdown, no images, battle tokens |
| | Items: When, Task (English), Note (optional) | Before battle day / Battle day, before the start / During the battle / After the battle; text 400; text 200 (who, where or how) |
| | Lines: Section, Kind, Line (English) | Commander's orders or General guideline; Do, Don't or Info; text 400 |

Each battle page has its own password. Never put a password in a draft.

### Around the battle (moderators)

| Page | Field | Kind and limit |
| --- | --- | --- |
| `/joiners` | The council's note | Markdown, 1,500, no images, battle tokens; secret |
| | Answers until (UTC, optional) | date and time |
| `/joiners/groups` | Group name; Note | text 60; text 160, **shown as written, not translated**: keep it in very plain English; secret |
| `/feedback` | Title (English) | text, 120 |
| | Introduction (English, Markdown, optional) | Markdown, 5,000: what the council wants to learn and how long it takes |

## Recipes

- **Announcement:** a title that says what happens (not "Important!"), the key fact in the first line with the UTC time, then the details. If the news has an end, set "Leaves Home at".
- **Battle plan intro:** what kind of battle it is and when (`{{when}}`, `{{utc}}`), the one rule that matters most in a gold box, what is forbidden in a red box, then the plan in short sections. Lists of who does what go in the Formations, Coordinators and Instructions forms, not in the intro.
- **Leaders' instructions / commander's brief:** only what that group needs beyond the plan; one line per instruction goes in the rule forms (Do / Don't / Info).
- **Season recap from a MightPulse article:** `## ` cards in the article's order (result, prep phase, castle battle, strongest players and alliances), tables with ✅ / ❌ in the result cells, the article's address as the source link. Report the article's facts, not interpretation.
- **Event:** the summary says what players do and what it gives. When each alliance picks its own times, choose that option and put the times in the guide's alliance sections.

## After the owner pastes

- The Preview tab shows the text as players will. Saving starts the translation, which arrives within a few minutes.
- Once a battle plan is filled in, offer the `/translation-review` skill for its translations.
- A language that reads wrong can be corrected by hand per language in the same admin page (Language dropdown).
