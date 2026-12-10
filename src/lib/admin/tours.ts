// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Tour } from "@/lib/tour/tour";

/**
 * The admin area's guided tours, one per page, opened from "Page guide" in the
 * admin bar (`AdminGuide`). Written for a moderator or administrator on their
 * first day: where things are, what goes in each field, which link or password
 * goes to whom. English only, like the rest of the admin area. Steps whose
 * element a page doesn't show (Users for moderators, the links of a room that
 * hasn't been created) are left out when the tour starts.
 */

export type AdminPage =
  | "overview"
  | "plans"
  | "plan"
  | "prep"
  | "ministry"
  | "joiners"
  | "joinersPrint"
  | "joinerGroups"
  | "leaders"
  | "checklist"
  | "feedback"
  | "results"
  | "print"
  | "rallySync"
  | "announcements"
  | "announcement"
  | "recaps"
  | "recap"
  | "events"
  | "event"
  | "rules"
  | "ruleTopic"
  | "rule"
  | "guides"
  | "guide"
  | "guideSection"
  | "alliances"
  | "alliance"
  | "transfers"
  | "giftCodes"
  | "users"
  | "settings";

export const ADMIN_TOUR_LABELS = {
  open: "Page guide",
  new: "New here?",
  start: "Take the guide to this page",
  hide: "Hide",
  next: "Next",
  back: "Back",
  done: "Done",
  close: "Close the guide",
  step: "Step {n} of {total}",
  empty: "Nothing on this page to walk through right now.",
  voice: "Read aloud",
};

const step = (target: string | null, title: string, body: string) => ({ target, title, body });

export const ADMIN_TOURS: Record<AdminPage, Tour> = {
  overview: {
    id: "admin-overview",
    version: 6,
    steps: [
      step(
        null,
        "Welcome to the admin area",
        "This is the council's tool: battle plans with their leader and commander pages, player feedback, Rally Sync rooms, the announcements, events and gift codes on Home, the rules and guides pages, and each alliance's page. This guide shows where everything is; every admin page has its own guide for the details.",
      ),
      step(
        null,
        "The admin area is in English",
        "Every admin page is written in English, and what you type here is English too: the site translates it for players. If you read another language more easily, let your browser translate these pages. Most browsers offer it by themselves on an English page; if yours does not, look for Translate in the browser's menu.",
      ),
      step(
        "admin-role",
        "Your role",
        "Moderators edit battle plans and their pages, run feedback forms, create Rally Sync rooms and write the announcements, events, rules, guides and alliance pages. Administrators can also delete plans, open or close transfers and give people roles; only the owner appoints administrators.",
      ),
      step(
        "admin-nav-menu",
        "Cockpit",
        "Every admin page, in groups: the battle tools, the website's texts, and people and settings. It always names the page you are on; tap it to go elsewhere.",
      ),
      step(
        "admin-nav-plans",
        "Battle plans",
        "Everything players read for a battle: the plan for all players, the rally-leader page and the commander checklist, each behind its own password. Most of the work happens here.",
      ),
      step("admin-nav-ministry", "Ministry sign-ups", "Before a KvK prep week: open the sign-ups for the king's buff days, set each day's deadline, and see who signed up with how much."),
      step("admin-nav-joiners", "Joiner survey", "Before a battle: ask players which hours they can play, which troops they have and which joiner heroes they have ready, and count the answers to plan the rallies."),
      step("admin-nav-feedback", "Feedback", "The short form players fill in after a battle, and its results: averages, comments, an AI summary and a CSV export."),
      step("admin-nav-rally", "Rally Sync", "Create the rooms that line up rally start times on battle day, and get the links to share."),
      step("admin-nav-announcements", "Announcements", "The news on Home. Write it in English, with images if you like; players read it in their language a minute later."),
      step("admin-nav-events", "Events", "The event calendar on Home and the events page: when each event runs, or for events each alliance times itself, which days."),
      step("admin-nav-rules", "Rules", "The kingdom's rules, in topics that are the tabs of the rules page. Players read them in their language a minute after you save."),
      step("admin-nav-guides", "Guides", "How 1241 plays each event: a text for everyone, plus a section for each alliance that plays it its own way."),
      step("admin-nav-alliances", "Alliance pages", "Each alliance's own page: a few lines from its leaders, its requirements, languages and Discord invite. The numbers come from MightPulse by themselves."),
      step("admin-nav-gift-codes", "Gift codes", "The codes on Home. They come by themselves from kingshot.net every hour; add one here when players have it first."),
      step("admin-nav-recaps", "KvK recaps", "The season summary shown on the KvK status page, one per KvK. Paste it in English after each KvK; players read it in their language a minute later."),
      step(
        "admin-nav-transfers",
        "Discord & transfers",
        "Administrators only: the kingdom's Discord invite on Home, whether the kingdom takes transfers, and what players see about moving here.",
      ),
      step("admin-nav-users", "Users", "Give people the moderator or administrator role, before or after their first sign-in, and take it away again."),
      step("admin-nav-settings", "Settings", "Only the owner has this: Rally Sync limits, the alliances on Home, languages and the site's other switches."),
      step("admin-usage", "Usage (only you see this)", "Whether anything about the site's free plans needs you: green, amber or red, with the names of what to look at. Tap it for the Usage tab."),
      step("admin-active-plan", "The active plan", "The plan players see on the KvK page right now; Edit opens it. With no active plan, players see “no plan”."),
      step(
        "admin-profile",
        "Your profile: do this first",
        "Type your in-game name exactly as in Kingshot, pick your alliance and save. It is shown with every change you make, so the council knows who did what.",
      ),
      step("admin-audit", "Recent changes", "The last edits in the admin area, newest first: a quick way to check that a change went through, or to see who to ask about it."),
      step(
        "admin-guide",
        "A guide on every page",
        "Each admin page has its own guide: tap Page guide whenever you're unsure what goes where. A good next step: open Battle plans and take its guide.",
      ),
    ],
  },
  plans: {
    id: "admin-plans",
    version: 1,
    steps: [
      step("plans-new", "New plan", "Starts an empty plan. Usually quicker: Duplicate the last plan below and change the date and the details."),
      step("plans-list", "One plan per battle", "Active (green) is the plan players see on the KvK page; only one plan is active at a time. Unpublished plans stay hidden from players."),
      step(
        "plans-actions",
        "The buttons",
        "Edit: the plan for all players. Rally leaders and Checklist: the two other pages of the same battle, each with its own password. Duplicate: a copy for the next battle (rally start times are cleared, and each of its three pages gets a new password). Delete (administrators only) removes the plan with all its pages and feedback.",
      ),
      step(
        null,
        "The usual cycle",
        "1. Duplicate the current plan. 2. Edit the copy: date, instructions, formations. Its three passwords are already new: keep them or type your own. 3. Update its rally-leader page and checklist. 4. Tick Active on the copy and save: players see it at once. 5. Share each password with its own group.",
      ),
    ],
  },
  plan: {
    id: "admin-plan",
    version: 1,
    steps: [
      step(
        "plan-tabs",
        "Three pages per battle",
        "The battle plan for all players, the rally-leader page and the commander checklist. Each has its own password, so each group sees only its page.",
      ),
      step(
        "plan-lang",
        "Edit in English",
        "Every other language is translated automatically shortly after you save. To fix one translation by hand, pick its language here; your fix stays until the English text changes.",
      ),
      step("plan-status", "Live or not", "Green: this is the active plan and every save reaches players within seconds. Grey: players don't see it yet."),
      step(
        "plan-title",
        "Title and event",
        "A short title players see at the top, e.g. “Castle battle, 8 Nov”. Next to it: castle battle (inside 1241) or KvK; for KvK add the opponent.",
      ),
      step(
        "plan-time",
        "Battle time",
        "Type the start in UTC; players see it in their own time zone. Standard window fills 12:00–17:00 UTC. The end is optional: after it the page says the battle is over.",
      ),
      step("plan-heroes", "Hero requirements", "The minimum hero stars and the top expedition skill level (the skill with the flag icon) for the formations below."),
      step(
        "plan-password",
        "The password",
        "Players need it to open the plan. The setup's placeholder password is refused. Tap Suggest for a random six-digit code and use a new one for every battle, different from the leader and checklist pages. Share it only in the alliance chat or Discord. Changing it logs every player out, so change it if it leaks.",
      ),
      step(
        "plan-intro",
        "Introduction",
        "What players read first. **bold**, lists with “- ”. Write {{when}} or {{time}} instead of “tomorrow” or a clock time: everyone sees the battle time in their own words and time zone, so the text never goes stale.",
      ),
      step(
        "plan-flags",
        "Active and Published",
        "Active makes this the plan players see and replaces the previous one. While a battle's feedback form is open, its plan stays active: close that form before activating the next plan. Untick Published to keep it hidden while you work on it.",
      ),
      step("plan-save", "Save", "Nothing is kept until you save. Discard changes undoes what you typed since the last save."),
      step(
        "plan-rules",
        "Battle-day instructions",
        "Short ✅ Do / ⛔ Don't / ℹ️ Info lines, shown as a checklist above the formations. Add one in the dashed box at the bottom; the arrows change the order.",
      ),
      step(
        "plan-coordinators",
        "Coordinators",
        "Who players listen to on battle day: team [KvK] for the castle rallies or [TMP] for the counter-rallies, in-game name, home alliance and an optional note.",
      ),
      step(
        "plan-formations",
        "Formations",
        "One entry per troop preset players save in the game, up to twelve: side, role, three heroes and the troop percentages. Tap a formation to open it; leave a hero on “Any hero” when players may choose.",
      ),
      step(
        "plan-feedback",
        "Player feedback",
        "The short form players fill in after the battle, behind the plan's password. Choose the questions and how long answers are kept here, tick Open after the battle (the plan must be active, and it stays active until you untick Open), and read the answers under Feedback.",
      ),
      step("plan-view", "Check what players see", "Opens the players' page in a new tab. You type the password once, like any player."),
    ],
  },
  leaders: {
    id: "admin-leaders",
    version: 1,
    steps: [
      step("plan-tabs", "Rally-leader page", "The second page of this battle, only for the players who start rallies, with its own password."),
      step(
        "leaders-status",
        "Live or not",
        "Green: leaders can open the page at /kvk/leaders. Otherwise this line says why not: no page yet, not published, or the plan isn't active.",
      ),
      step(
        "leaders-password",
        "The leaders' password",
        "Different from the plan's and the checklist's (the form refuses a repeat). Suggest makes a random code. Send it to the leaders directly, not in the alliance chat. Changing it logs every leader out.",
      ),
      step("leaders-intro", "Instructions", "Shown above the rallies: the plan for the leaders in a few lines. {{when}} and {{time}} show the battle time in each leader's time zone."),
      step("leaders-publish", "Published", "Leaders can open the page while this plan is active. Save the page first: the instructions and rallies appear below once it exists."),
      step(
        "leaders-rules",
        "Leader instructions",
        "Do / Don't / Info lines for every leader, or only the rally leads or the garrison leads: march times, when to start, pets, where to teleport.",
      ),
      step(
        "leaders-rallies",
        "Rallies",
        "One entry per rally: target, side, battle team ([KvK] or [TMP]), the leader's in-game name and home alliance, where to stand, an optional start time (UTC), when to activate pets, heroes and troop ratio. Tap a rally to edit it.",
      ),
      step("plan-view", "Check the leaders' page", "Opens /kvk/leaders in a new tab; it asks for the leaders' password."),
    ],
  },
  checklist: {
    id: "admin-checklist",
    version: 1,
    steps: [
      step("plan-tabs", "Commander checklist", "The third page of this battle, for the battle commander and the coordinators, with its own password."),
      step("checklist-status", "Live or not", "Green: the commander and the coordinators can open it at /kvk/checklist. Otherwise this line says why not."),
      step(
        "checklist-password",
        "Checklist password",
        "Only for the commander and the coordinators, and different from the other two pages. Give it to them in a direct message.",
      ),
      step("checklist-intro", "Commander's brief", "Shown above the checklist: the commander's plan in a few lines."),
      step("checklist-publish", "Published", "The page opens while this plan is active. Save it first: the tasks and lines appear below once it exists."),
      step(
        "checklist-items",
        "Tasks by phase",
        "Everything to do before battle day, on the day before the start, during and after the battle. The commander ticks them off on their own device; ticks aren't shared with anyone.",
      ),
      step("checklist-rules", "Orders and guidelines", "Do / Don't / Info lines: the commander's orders, and the general guidelines for everyone who coordinates."),
      step("plan-view", "Check the page", "Opens /kvk/checklist in a new tab; it asks for the checklist password."),
    ],
  },
  ministry: {
    id: "admin-ministry",
    version: 1,
    steps: [
      step(
        null,
        "What this page is for",
        "In the KvK prep week the king gives a construction, a research and a training buff, each on one day, as 48 appointments of 30 minutes. Players sign up on the Ministry page of the KvK menu: what they will use and when they can be online. Here you open the sign-ups, set the deadlines and look after the entries.",
      ),
      step(
        "ministry-admin-round",
        "The rounds",
        "The current prep week and the next one. The buff days shown come from Prep days: set those first, because a player's times are for a date. If construction and research fall on the same day, players get one card for both and one list ranked by both together.",
      ),
      step("ministry-admin-open", "Open the sign-ups", "Tick it and save, then tell players in Discord. Save wakes up once you change something. Only one round is open at a time: opening one closes the other. Untick it to close the round's page again; the entries stay."),
      step(
        "ministry-admin-deadlines",
        "A deadline per buff day",
        "Until its deadline players sign up for a day and change their entry on the device they used. Left alone, it is a day before the day starts, which leaves the council a day to make the appointments in the game. It can't be later than 00:00 UTC of the day.",
      ),
      step("ministry-admin-days", "One list per buff day", "Pick the round, then the buff day's tab. Everything below belongs to that day: each list shows only the players who take part on that day."),
      step(
        "ministry-admin-cover",
        "Where the day is thin",
        "The 48 appointments of the day from 00:00 to 24:00 UTC. Red: nobody can take it. Gold: one player. Green: two or more. Ask in Discord for the red times before the deadline.",
      ),
      step(
        "ministry-admin-roster",
        "The appointments",
        "Until the deadline: how the day would come out right now. At the deadline the site gives the appointments out by itself: as many of the 48 filled as possible, each player only in a time they picked, one per player, the higher score first. Red times are free; players see them on the Ministry page.",
      ),
      step(
        "ministry-admin-roster",
        "Late sign-ups",
        "After a deadline a player without an appointment can take a free half-hour on the Ministry page. It is held at once and marked \"took a free time\" here; appoint them in the game. Only half-hours free for players and in your draft are offered, so a draft never changes. The alert channel in Discord gets a line.",
      ),
      step(
        "ministry-admin-draft",
        "Draft or published",
        "The run at the deadline is published by itself. Whatever you change afterwards is a draft only moderators see, its half-hours marked Draft; players keep their list. Publish to players makes it live, Discard the draft goes back. Green means players see the day exactly as it is here.",
      ),
      step(
        "ministry-admin-assign",
        "Assign this day again",
        "For the buff day of the open tab only: places everyone on its list anew. Players you placed or moved by hand keep their time, and so do players you added or edited after the day was given out. It needs a second tap, because it may move players. The other days have the same button on their tabs.",
      ),
      step(
        "ministry-admin-fresh",
        "Start this day from scratch",
        "Like Assign this day again, but it also forgets every time you placed or moved by hand, so the whole day is given out by the rules alone. To let go of one hand placing only, pick the player in the move form below with No appointment, then assign again.",
      ),
      step(
        "ministry-admin-table",
        "The day as a table",
        "Every half-hour from 00:00 to 24:00 UTC with its player, their Governor ID (a name can change in the game, the ID can't), what they bring and their score; free times are red. Make the appointments in the game from this list. Copy for game chat gives the times and names only.",
      ),
      step(
        "ministry-admin-place",
        "Move a player by hand",
        "The arrows in the table move a player half an hour earlier or later; onto a time someone holds, the two trade places. For a bigger jump, or a player without an appointment, use this form: the player, then any free time or none. Assign again keeps a player you moved.",
      ),
      step(
        "ministry-admin-list",
        "The ranking",
        "Highest first. Construction and research: the KvK points the numbers are worth (Truegold 2,000, Tempered Truegold 30,000, Truegold Dust 1,000, a minute of speedups 30). Training: the speedups alone, since the game scores the troops trained. Power is MightPulse's figure at sign-up, so an odd number stands out.",
      ),
      step(
        "ministry-admin-actions",
        "Edit, set aside, remove",
        "Edit corrects a player's numbers or times, also after the deadline. Set aside keeps the entry but leaves it out of the lists, for one you want to check first. Remove deletes it; the player can sign up again. A player who lost their device asks you for the change.",
      ),
      step("ministry-admin-add", "Add a sign-up by hand", "For a player who can't use the site, or a test entry to try the page. A real Governor ID fills in the name and alliance from MightPulse and the entry gets the verified tick; any other number works too. Remove test entries before the deadline."),
      step("ministry-admin-clean", "Start clean", "For administrators: removes every sign-up of the round picked above, with their appointments, after a test. Two taps, and it can't be undone, so check which round is picked."),
      step(null, "Good practice", "Set the buff days under Prep days, open the round a week before, and remind players a day before each deadline. To give the appointments out earlier, set the day's deadline to now. Every change you make here is listed under Recent changes on the Overview."),
    ],
  },
  joiners: {
    id: "admin-joiners",
    version: 2,
    steps: [
      step(
        null,
        "What this page is for",
        "Before a battle the council needs to know who can join rallies: in which hours, with which troops and with which joiner heroes. Players answer on the Joiner survey page of the KvK menu, behind the battle plan's password. Here you open the survey, pick the heroes it asks about and read the answers.",
      ),
      step(
        "joiners-admin-battle",
        "The battle",
        "The survey always belongs to the active battle plan. Its hours are the battle's start to its end in one-hour steps, so set the battle's times in the plan first. When another plan becomes active, a fresh survey starts for it and players answer again.",
      ),
      step("joiners-admin-groups", "Battle groups", "Opens the page where you sort the players into rallies and garrisons and publish the groups to the players. Use it once enough answers are in."),
      step("joiners-admin-open", "Open the survey", "Tick it and save, then tell players in Discord. Players need the battle plan's password, nothing else. It closes by itself when the battle ends; untick it to close it earlier. The answers stay either way."),
      step("joiners-admin-deadline", "Answers until", "A deadline for the answers, in UTC, like the ministry sign-ups have. After it the survey takes no more, so you plan the battle groups from a list that no longer changes. Players see it with a countdown in their own time. Empty means open until the battle ends."),
      step(
        "joiners-admin-heroes",
        "The joiner heroes",
        "Tick the heroes the kingdom wants as rally joiners in this battle. Each player then ticks the ones they have at 4 stars or more with the top-right skill at level 5, because only then does the hero count for a joiner. You can change the list while the survey is open: answers already given for the heroes that stay are kept.",
      ),
      step("joiners-admin-notice", "Note to players", "A short text shown on top of the survey: when the teams are announced, what to do if you can't play. The buttons make bold text, lists, a gold box and the red danger box. Write {{date}} or {{time}} for the battle time, as in the plan. Write it in English: it is translated automatically after saving."),
      step("joiners-admin-language", "Correct a translation", "Once the note is saved, this picker opens it in one language. Fix a wrong word there and save: the correction applies to that language only and stays until the English note changes. English is edited in the settings below."),
      step("joiners-admin-save", "Save", "Saves the switch, the note and the hero list together. Nothing changes for players until you press it."),
      step(
        "joiners-admin-overview",
        "The overview",
        "Counts over the players who can play; the title says how many can't. Per troop type the players at each tier and Truegold level, the players in each hour, with each joiner hero ready, and per alliance. Best of any type counts each player once, by the highest they have.",
      ),
      step(
        "joiners-admin-filter",
        "Find the right players",
        "Narrow the list to plan a rally: part of a name, an alliance, an hour or only the players who can't play, a troop type with a tier and a Truegold level, a hero. Tier and Truegold must be met by the same troop type. The line below says how many players match.",
      ),
      step("joiners-admin-list", "The answers", "One row per account: the name with its Governor ID and power, the hours, the three troop types and the heroes ready, with the player's note. The tick means MightPulse confirmed the name. Remove deletes an answer; the player can give it again."),
      step("joiners-admin-print", "Print or save as PDF", "Opens the overview and every player on one page laid out for paper. Save it as a PDF to share with rally leaders who don't use the admin page."),
      step("joiners-admin-export", "Download as a sheet", "A CSV file with every answer, one column per hour and per hero, to sort and plan in a spreadsheet. It holds names and Governor IDs, so keep it within the council."),
      step("joiners-admin-clean", "Start clean", "For administrators: removes every answer of this battle's survey after a test. Two taps, and it can't be undone."),
      step(null, "Good practice", "Set the battle's times, pick the heroes, open the survey a few days before the battle and remind players the day before. Answers are deleted by themselves 30 days after the battle. Every change you make here is listed under Recent changes on the Overview."),
    ],
  },
  prep: {
    id: "admin-prep",
    version: 1,
    steps: [
      step(
        null,
        "What this page is for",
        "The game scores Truegold, Tempered Truegold and construction speedups, and Truegold Dust and research speedups, on Days 1, 2 and 5 alike. The king's minister buffs decide which day the kingdom uses: set that here, per round. Players see all three days ticked; with the battle plan unlocked they see the days chosen here.",
      ),
      step("prep-round", "The rounds", "The current round and the next one, each with its dates. A round you haven't saved follows the template: construction on Day 1, research on Day 2. The training buff is Day 4 by the game, so it isn't asked."),
      step("prep-construction", "Construction buff", "The day the king gives the construction minister buff: Day 1 (Monday), Day 2 (Tuesday) or Day 5 (Friday). Truegold, Tempered Truegold and construction speedups get their ✅ there; the other two days become 🆗."),
      step("prep-research", "Research buff", "The same for research: Truegold Dust and research speedups follow it, and so does the War Academy tip. Both buffs may fall on the same day."),
      step("prep-save", "Save", "Takes effect at once for everyone who has the battle plan open; nobody needs to reload more than once. Every change is listed under Recent changes on the Overview."),
      step("prep-save", "A round with sign-ups", "When players have signed up for the round's ministry appointments, the first Save only says what the change does. Their times move with each buff to its new day, at the same hours, and appointments already given out on those days are made again. Press Save again to go ahead."),
      step(null, "Good practice", "Set the next round as soon as the council has decided, and change the current round the moment a switch is agreed, since players read the day's plan in the morning. Say it in Discord too: the page shows the days, not the reason."),
    ],
  },
  feedback: {
    id: "admin-feedback",
    version: 1,
    steps: [
      step("feedback-list", "One form per battle", "Every plan can have one feedback form; the chips show whether it is open. Only one form is open at a time."),
      step(
        "feedback-actions",
        "Set up and read",
        "Set up feedback (or Settings) opens the form's settings in the plan editor. Results shows the answers once players send them.",
      ),
      step(
        null,
        "Good practice",
        "Open the form right after the battle, while it's fresh. Players reach it from the battle plan with the plan's password, or at /kvk/feedback. Answers are deleted after the retention period, so export them first.",
      ),
    ],
  },
  results: {
    id: "admin-results",
    version: 2,
    steps: [
      step(
        "results-status",
        "At a glance",
        "Open or closed, how many answered, when it closes and when the answers are deleted. Only the owner sees names and Governor IDs.",
      ),
      step(
        "results-names",
        "Hide names",
        "Takes the names and Governor IDs off this page, its pages and the print view, e.g. for a screenshot. Show names brings them back.",
      ),
      step("results-print", "Print", "Every answer on one page, laid out for paper or a PDF (light or dark), with the summary on top."),
      step("results-export", "Export CSV", "Every answer in a spreadsheet file, without names. Export before the answers are deleted."),
      step(
        "results-ai",
        "AI summary",
        "Translate answers puts the written answers into English: cheap, run it whenever new answers come in. The summary (mood, themes, what to do) is run by the owner only, once the form has closed: one request reads every answer. Everyone can read the last one here.",
      ),
      step("results-summary", "Summary", "Averages on the 0–5 scale and how the answers spread."),
      step("results-responses", "Responses", "Every answer, newest first. Delete removes one answer, e.g. spam."),
      step(
        "results-pages",
        "More answers",
        "Newer and Older move through the pages; Per page shows 5, 15 or 25 answers at a time. The summary above always counts every answer.",
      ),
      step("results-delete", "Delete all", "Removes every answer now instead of waiting for the retention period. Export first: it can't be undone."),
    ],
  },
  joinerGroups: {
    id: "admin-joiner-groups",
    version: 2,
    steps: [
      step("groups-admin-tabs", "Four tabs", "The page is split in four: the groups and their players, the leaders and new groups, automatic placing, and placing by hand. This guide explains the tab that is open; open it again on another tab for that one."),
      step("groups-admin-deadline", "At the survey's deadline", "Once the deadline has passed, the first look at this page places the players once by itself, as a draft. Have the leaders, their order, capacities, ratios and least troop quality ready before. Players see nothing until you publish."),
      step(
        "groups-admin-list",
        "The groups",
        "Every rally and garrison of this battle with its players, in the order players see them. The arrows move a group up or down. Edit or remove opens a group's name, kind and note. A gold name was added by hand; the others come from the joiner survey.",
      ),
      step(
        "groups-admin-publish",
        "Publish to players",
        "Until you publish, only the council sees the groups. Once published, players with the battle plan unlocked see them under KvK → Battle groups, names and alliance tags only, and every later change shows to them at once. Hide from players takes them away again. Copy for game chat copies the groups as text, one line per group.",
      ),
      step("groups-admin-exact", "Exact numbers", "Normally a player's numbers are rounded down to whole thousands. Tick this and save, and each player sends all their deployment capacity allows, to the troop, so no march is left partly unused. It applies the next time you press Work out the numbers or place players automatically."),
      step("groups-admin-teams", "Places per battle alliance", "How many places the groups of [KvK] and of [TMP] hold, so you see while planning whether one of the two is left short of players. A player who is in two groups counts in both."),
      step(
        "groups-admin-new",
        "Add a group",
        "One group per rally and per garrison. Say what it is (rally or garrison), where (castle or turret) and which battle alliance plays it, and name it after its leader. The note is one short line, shown as written. The troop ratio is what the whole group should add up to, in percent; players see all of it on the card.",
      ),
      step(
        "groups-admin-hours",
        "Who can play when",
        "Per hour of the battle, how many of the group's players can play it by their survey answer, and how many reserves after the plus sign. The weakest hour is red. A name added by hand counts for every hour, since the survey knows nothing of it.",
      ),
      step(
        "groups-admin-hour-troops",
        "Troops in each hour",
        "Once the numbers are worked out: the troops in the group in each hour, when only the players who can play it come. Gold means the regular players leave a gap that the reserves fill. Red says how many troops the hour stays short by: place another player who can play then.",
      ),
      step(
        "groups-admin-auto",
        "Place players automatically",
        "Fills every group that says how many troops it holds, top of the list first, with the biggest marches, so each needs few joiners. A player gets one regular group and is a reserve in up to two more, unless you change it. At most 12 regulars per group (the game takes 15 with the leader). Players already placed stay.",
      ),
      step("groups-admin-skip", "Leave out", "Tick the survey players who lead a rally themselves: automatic placing never puts them into a group. You can still place them by hand. The ticks are saved when you press the button."),
      step("groups-admin-leaders", "A group for each rally leader", "Makes one group for every rally on the battle plan's rally-leader page that has none yet, named after its leader: defenders get a garrison, everyone else a rally. Players never see the leader page itself."),
      step("groups-admin-heroes", "Joiner heroes", "The game counts the first hero of a rally's four best joiners. Pick up to four heroes for an attack and for a defence; the same hero twice is fine. In every group one regular player per hero is then told to put it first. A hero the survey asks about goes to a player who ticked it."),
      step("groups-admin-own-heroes", "A group's own heroes", "The joiner heroes on the Leaders tab go for every group. Fill these in when one group should bring others: the top rallies the rare defence heroes, the rest a line-up they can fill. A line left empty follows the battle's."),
      step("groups-admin-hold", "A rally that then defends", "When a rally succeeds its players often stay to defend. Give the rally a second ratio here: Work out the numbers then gives everyone two sets of troops, one for the attack and one for the defence, for the same capacity. Players see both."),
      step("groups-admin-governor", "A leader by Governor ID", "Adding a leader yourself? Type their Governor ID: the name and alliance are filled in from MightPulse. If they answered the survey, the group is tied to that answer, takes its capacity where you typed none, and the leader is never placed in it. The ID isn't kept."),
      step("groups-admin-survey-leaders", "Who leads a rally", "Players who ticked that they can lead typed their rally's capacity. Tick who really leads in this battle and save: each gets a rally with that capacity, biggest first. Unticked players stay joiners. A leader never joins their own rally, but may join others."),
      step("groups-admin-place", "Put players into a group", "Pick the group, then tick players, type names, or both, and press the button. A player can be in several groups, for example a rally early and the garrison later; within one group they are listed once."),
      step(
        "groups-admin-place-filter",
        "Find the right players",
        "Narrows the survey's players by what they have. Pick Infantry, T11 and TG8 and only players with T11 infantry at TG8 stay. Tick all shown ticks the whole list, and a tick stays when you change the filter. Untick the box to see players who are in a group already.",
      ),
      step("groups-admin-place-survey", "From the joiner survey", "Every player who answered that they can play, with all three troop types and their hours, so you can see what each has best. Players who can't play are never listed."),
      step("groups-admin-place-hand", "Add by hand", "For players who only answered in the game chat. One name per line; write the alliance in square brackets in front, exactly as in the game, if you want it shown. Nothing is checked, so type the names as players know them."),
      step(
        "groups-admin-place-send",
        "What these players send",
        "Leave it empty when everyone sends the group's ratio. Fill it in when these players should send what they have best: 0, 0 and 100 for strong archers. It shows next to each of their names. Percentages say nothing about how many troops: for numbers, see the next steps.",
      ),
      step(
        "groups-admin-place-only",
        "Troop types and reserves",
        "Say when these players should send only some troop types, such as only infantry from a player with T11 TG8 infantry: Work out the numbers keeps to it. Tick the reserve box and they are placed as reserves, who step in when someone is missing and get no numbers.",
      ),
      step(
        "groups-admin-minimum",
        "Only the best troops",
        "Optional, for the top rallies: pick T11 and TG8 and automatic placing puts in only players who have such troops of a type the ratio asks for, and Work out the numbers gives each of them only those types. Left on Any, a group takes the best players there are, top of the list first.",
      ),
      step(
        "groups-admin-numbers",
        "Numbers, not only percentages",
        "A ratio alone doesn't settle the total. Type how many troops the rally holds, the most one joiner sends, and the leader's deployment capacity with the +20% tick: the leader's troops are then filled in at the ratio, and you can change them. These are for the council; players see their own numbers.",
      ),
      step(
        "groups-admin-share",
        "Work out the numbers",
        "Fills what the leader's troops leave with as few joiners as possible: the biggest marches first, each sending all they can, never above the limit or their survey capacity, buff included. The best troops of each type go first (Truegold level, then tier), so the whole rally meets the ratio. Numbers typed by hand are replaced.",
      ),
      step(
        "groups-admin-sums",
        "The totals of a group",
        "Once players have numbers, the card adds them up per troop type and shows each type's share, what the ratio asks for at that total, and the gap: a green tick when it fits. It also says when the total is above the group's room, when a player is above the limit, and how many players have no numbers yet.",
      ),
      step("groups-admin-move", "Change a player's place", "Pick the player in the group you mean and where that place goes: another group, or out of this group. Or leave it where it is and type what the player sends there, as troops or as a ratio; the tick box takes both away again. A survey player taken out of every group is back among those in no group; a name added by hand is gone."),
    ],
  },
  joinersPrint: {
    id: "admin-joiners-print",
    version: 1,
    steps: [
      step("print-sheet", "The printout", "The overview tables, then every player who can play, alliance by alliance, with hours, troops, heroes and note; players who can't play come last. Only this part goes on paper: the bars and buttons stay off."),
      step("joiners-print-ids", "Governor IDs", "Names are always on the printout, because the council places people by name. Governor IDs are left out unless you switch them on here: add them only when two players share a name."),
      step("print-paper", "Paper", "Light is white paper, for a printer. Dark gives a PDF that is easier to read on a phone at night. It changes only the printout, not this page."),
      step("print-button", "Print or save as PDF", "Opens the print dialog. To get a file, pick Save as PDF as the printer, then send the file to the people who plan the rallies. Inside an app's own browser (Discord) nothing may open: open the page in Chrome or Safari."),
    ],
  },
  print: {
    id: "admin-feedback-print",
    version: 1,
    steps: [
      step(
        "print-sheet",
        "The printout",
        "The summary, the AI summary if there is one, then every answer, newest first. Only this part goes on paper: the bars and buttons stay off.",
      ),
      step(
        "print-names",
        "Hide names",
        "Leaves the names and Governor IDs out of the printout. Hide them before you share the file outside the council.",
      ),
      step(
        "print-paper",
        "Paper",
        "Light is white paper, for a printer. Dark gives a PDF that is easier to read on a phone at night. It changes only the printout, not this page.",
      ),
      step(
        "print-button",
        "Print or save as PDF",
        "Opens the print dialog. To get a file, pick Save as PDF as the printer. On a phone the dialog may sit behind Share, then Print. Inside an app's own browser (Discord) nothing may open: open the page in Chrome or Safari.",
      ),
    ],
  },
  announcements: {
    id: "admin-announcements",
    version: 1,
    steps: [
      step("announcements-new", "New announcement", "Write news for Home: an event this weekend, a rule change, a call for help. You write in English; players read it in their own language."),
      step("announcements-list", "All announcements", "Every announcement, drafts and expired ones included. Home shows the pinned ones first, then the newest."),
      step(
        "announcements-state",
        "On Home, Draft or Expired",
        "On Home: players see it. Draft: saved but hidden, for preparing a text before it goes out. Expired: its end time has passed, so Home no longer shows it. Translating: the other languages are still being written, which takes about a minute.",
      ),
      step(
        "announcements-actions",
        "Edit and Delete",
        "Edit opens the text, its settings and its translations. Delete removes it in every language at once and can't be undone; to take it off Home for now, untick Show on Home instead.",
      ),
    ],
  },
  recaps: {
    id: "admin-recaps",
    version: 1,
    steps: [
      step("recaps-new", "New recap", "After a KvK, add the summary of the season here. You write or paste it in English; players read it in their own language on the KvK status page."),
      step("recaps-list", "All recaps", "One recap per KvK of our kingdom, newest first. The newest published one also shows on the KvK status page's Season recap tab; each one shows on its own KvK's page."),
      step("recaps-state", "Shown or Draft", "Shown: players see it. Draft: saved but hidden, for preparing a text. Translating: the other languages are still being written, which takes about a minute."),
      step("recaps-actions", "Edit and Delete", "Edit opens the text and its translations. Delete removes it in every language at once and can't be undone; to hide it for now, untick the Show box instead."),
    ],
  },
  recap: {
    id: "admin-recap",
    version: 1,
    steps: [
      step("recap-language", "Language", "English is what you write. Pick another language to correct its machine translation; a correction is kept until the English text changes."),
      step("recap-kvk", "KvK", "Which of our KvKs this recap belongs to, by its number, battle day and opponent. The season number of the game can differ from our KvK number, so put the season in the title."),
      step("recap-title", "Title", "One short line above the cards, such as KvK season 24: recap."),
      step(
        "recap-body",
        "Text",
        "The recap as Markdown. Every heading, a line that starts with two hash signs and a space, begins a new card on the page. Tables work as in any Markdown text. Start a result cell with a green tick or a red cross and the word, and the page draws a green or red chip. No images.",
      ),
      step("recap-source", "Source link", "Optional: the page the summary comes from. Players see it as a small Source link under the cards. Only use a summary you may republish."),
      step("recap-published", "Show on the KvK status page", "Untick to keep a draft that players don't see."),
      step("recap-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step("recap-view", "View the page", "Opens this KvK's page in a new tab, to check how the cards look."),
    ],
  },
  announcement: {
    id: "admin-announcement",
    version: 1,
    steps: [
      step(
        "announcement-language",
        "Language",
        "English is the source: change the text here and every language is translated again. Pick another language to correct its translation by hand; that correction stays until the English changes.",
      ),
      step("announcement-title", "Title", "One short line, shown in bold above the text on Home."),
      step(
        "announcement-body",
        "Text",
        "Write here, or paste from Discord: the formatting comes along. The buttons add bold, headings, lists, links and tables. Preview shows the text exactly as players will see it, so check it before saving.",
      ),
      step(
        "editor-image",
        "Images",
        "Up to three per announcement. Tap the picture button, or paste or drop a screenshot into the text. Each image is shrunk to a small copy first, then a line with “Describe the image” appears: replace those words with what the image shows. To remove an image, delete its line.",
      ),
      step("announcement-expiry", "Leaves Home at", "Optional, in UTC: for news with an end date. After that time Home stops showing it, and it stays here as Expired."),
      step("announcement-published", "Show on Home", "Untick to keep a draft that players don't see. A draft that goes live later counts as new from that day."),
      step("announcement-pinned", "Pin to the top", "Pinned announcements stay above the others. Pin one or two at most, such as the welcome text or the coming battle."),
      step("announcement-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step("announcement-view", "View Home", "Opens Home in a new tab, to check how the announcement looks there."),
    ],
  },
  rules: {
    id: "admin-rules",
    version: 1,
    steps: [
      step("rules-new-topic", "New topic", "Topics are the tabs of the rules page, such as General conduct or Attacks & tiles. Make a new one when a group of rules doesn't fit the others."),
      step(
        "rules-topic",
        "A topic and its rules",
        "Each box is one tab of the rules page, with its rules in the order players read them. Hidden means the whole tab is off the page; Draft means one rule is.",
      ),
      step("rules-topic-actions", "Edit or delete a topic", "Edit changes the tab's name, icon and address. Delete removes the topic with all its rules in every language, and can't be undone."),
      step(
        "rules-rule",
        "Rules in order",
        "The arrows move a rule up or down within its topic; the arrows next to a topic move the whole tab. Edit opens the rule's text and translations.",
      ),
      step("rules-add", "Add a rule", "Adds a rule at the end of this topic. Write it in English: the other languages follow within a minute."),
    ],
  },
  ruleTopic: {
    id: "admin-rule-topic",
    version: 1,
    steps: [
      step("rule-topic-language", "Language", "English is the source: change the name here and it is translated again. Pick another language to correct its translation by hand."),
      step("rule-topic-title", "Name", "The tab's name on the rules page. Keep it to a few words."),
      step("rule-topic-icon", "Icon", "One emoji, shown before the name on the tab."),
      step(
        "rule-topic-slug",
        "Address",
        "Links to a tab end in # and this address, for example /rules#attacks. Leave it empty on a new topic to make one from the name. Change it only if you must: links people already shared stop opening this tab.",
      ),
      step("rule-topic-published", "Show on the rules page", "Untick to hide the tab and every rule in it, for example while you rewrite them."),
      step("rule-topic-save", "Save", "Players see the change within seconds. Every save is recorded with your name."),
      step("rule-topic-view", "View the tab", "Opens the rules page on this tab in a new browser tab."),
    ],
  },
  rule: {
    id: "admin-rule",
    version: 1,
    steps: [
      step("rule-language", "Language", "English is the source: change the text here and every language is translated again. Pick another language to correct its translation by hand; that correction stays until the English changes."),
      step("rule-topic", "Topic", "The tab the rule is listed under. Moving a rule to another topic puts it at the end of that topic."),
      step("rule-title", "Rule", "The rule itself in one line, shown in bold with its number."),
      step(
        "rule-body",
        "Explanation",
        "What the rule means in practice: what is allowed, what isn't, and what happens if someone breaks it. Preview shows it exactly as players will see it.",
      ),
      step(
        "editor-image",
        "Images",
        "Up to three per rule, such as a screenshot of the map. Tap the picture button, or paste or drop an image into the text; then replace “Describe the image” with what it shows.",
      ),
      step("rule-published", "Show on the rules page", "Untick to keep a draft that players don't see."),
      step("rule-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step("rule-view", "View the rules page", "Opens the rules page on this rule's tab in a new browser tab."),
    ],
  },
  guides: {
    id: "admin-guides",
    version: 1,
    steps: [
      step("guides-new", "New guide", "A guide explains how 1241 plays one event. Write the facts in your own words; when you use a fan site, add a Sources line with its link at the end."),
      step("guides-list", "All guides", "In the order of the guides page. Drafts stay here until you show them."),
      step("guides-order", "Order", "The arrows move a guide up or down the guides page. Put the events players ask about most at the top."),
      step("guides-state", "Shown or Draft", "Shown: players see it. Draft: only here. The tags at the end are the alliances that have their own section in that guide."),
      step("guides-actions", "Edit and Delete", "Edit opens the guide, its translations and its alliance sections. Delete removes the guide with its sections in every language and can't be undone."),
    ],
  },
  guide: {
    id: "admin-guide",
    version: 1,
    steps: [
      step("guide-language", "Language", "English is the source: change a text here and every language is translated again. Pick another language to correct its translation by hand."),
      step("guide-title", "Title", "Usually the event's name. It heads the guide and its card in the list."),
      step("guide-icon", "Icon", "One emoji for the guide's card and page."),
      step("guide-summary", "Summary", "One or two sentences on the guide's card, so players know what they will find."),
      step(
        "guide-slug",
        "Address",
        "The end of the guide's link, such as /guides/bear-hunt. Leave it empty on a new guide to make one from the title. Changing it breaks links people already shared; events that point to this guide follow by themselves.",
      ),
      step(
        "guide-body",
        "Text for everyone",
        "How the event works and what every player should do, whatever their alliance. Headings, lists and tables keep a long guide easy to read; Preview shows it as players will see it.",
      ),
      step("editor-image", "Images", "Up to ten per text. Tap the picture button, or paste or drop an image into the text; then replace “Describe the image” with what it shows."),
      step("guide-published", "Show on the guides page", "Untick to keep a draft that players don't see."),
      step("guide-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step(
        "guide-sections",
        "Alliance sections",
        "When an alliance plays this event its own way, it gets a section here. Players see the sections as tabs under the text for everyone, and their device remembers the alliance they picked.",
      ),
      step("guide-sections-add", "Add an alliance section", "Pick the alliance, then write how it plays the event. Any moderator can write or change any alliance's section; ask that alliance's R4 or R5 for the text."),
      step("guide-view", "View the guide", "Opens the guide in a new browser tab, to check how it looks to players."),
    ],
  },
  guideSection: {
    id: "admin-guide-section",
    version: 1,
    steps: [
      step("guide-section-language", "Language", "English is the source: change the text here and every language is translated again. Pick another language to correct its translation by hand."),
      step("guide-section-alliance", "Alliance", "The alliance this section is for, from the list on Home. Each alliance has at most one section per guide, and it can't be changed later: delete the section and add another instead."),
      step(
        "guide-section-body",
        "How this alliance plays it",
        "Only what differs for this alliance: its times, who sends what, its own rules. The text for everyone stays above it, so there is no need to repeat it.",
      ),
      step("editor-image", "Images", "Up to ten per section. Tap the picture button, or paste or drop an image into the text; then replace “Describe the image” with what it shows."),
      step("guide-section-published", "Show on the guide", "Untick to keep a draft that players don't see."),
      step("guide-section-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step("guide-section-view", "View the guide", "Opens the guide in a new browser tab, to check the alliance's tab."),
    ],
  },
  events: {
    id: "admin-events",
    version: 1,
    steps: [
      step(
        "events-new",
        "New event",
        "Adds an event to the calendar. Decide first whether it starts at the same time for everyone, or whether each alliance picks its own times.",
      ),
      step("events-list", "All events", "Every event, by its first round. Hidden ones stay here; players see the others on Home and the events page."),
      step("events-schedule", "The schedule", "How the event repeats, in UTC, in one line. Check it after every change: it is what the site counts from."),
      step("events-actions", "Edit and Delete", "Edit opens the event and its translations. Delete removes it in every language and can't be undone; to pause an event, hide it instead."),
    ],
  },
  event: {
    id: "admin-event",
    version: 1,
    steps: [
      step("event-language", "Language", "English is the source: change the name or summary here and every language is translated again. Pick another language to correct its translation by hand."),
      step("event-name", "Name", "The event's name as players know it from the game."),
      step("event-summary", "Summary", "One or two sentences on the card: what players do and what it gives."),
      step(
        "event-guide",
        "Guide",
        "The guide that explains the event; the card links to it. For an event each alliance times itself, that guide's alliance sections are where each alliance writes its times.",
      ),
      step(
        "event-timing",
        "Who sets the time",
        "Same time for everyone, like Alliance Championship: players see the start in their own time zone with a countdown. Each alliance picks, like Bear Hunt: players see only the day, and each alliance writes its times in the guide.",
      ),
      step("event-start", "A round to count from", "The day (and for a same-time event the UTC start) of any round, past or coming. The site counts every later round from it."),
      step(
        "event-repeat",
        "Length and repeats",
        "How long one round lasts and how many days until the next. A second day is for events that run twice a round: Viking Vengeance starts on a Tuesday, repeats every 14 days, and its second day is 2 days later.",
      ),
      step("event-published", "Show", "Untick to hide the event from Home and the events page without deleting it."),
      step("event-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step("event-view", "View the events page", "Opens the events page in a new browser tab, to check the card."),
    ],
  },
  alliances: {
    id: "admin-alliances",
    version: 1,
    steps: [
      step("alliances-list", "Alliances", "Every alliance on Home, strongest first. Each has a page players open from Home."),
      step("alliances-filled", "What is written", "Which parts of the alliance's page are filled in. Ask each alliance's R4 or R5 for its texts and its Discord invite."),
      step("alliances-actions", "Edit and View", "Edit writes the alliance's page; View opens it as players see it."),
    ],
  },
  alliance: {
    id: "admin-alliance",
    version: 1,
    steps: [
      step("alliance-language", "Language", "English is the source: change a text here and every language is translated again. Pick another language to correct its translation by hand."),
      step("alliance-description", "About the alliance", "A few lines in the leaders' own words: what kind of alliance it is, what it plays for, when it is active."),
      step("alliance-requirements", "Requirements", "What it asks of new members. Keep it short and concrete, such as a power or town-centre level."),
      step(
        "alliance-discord-link",
        "Discord invite",
        "An invite that never expires. Discord's usual invites stop working after seven days, so in Discord choose Edit invite link and set it to Never.",
      ),
      step("alliance-save", "Save", "Players see the change within seconds, and the other languages follow within a minute. Every save is recorded with your name."),
      step("alliance-view", "View the page", "Opens the alliance's page in a new browser tab."),
    ],
  },
  transfers: {
    id: "admin-transfers",
    version: 1,
    steps: [
      step(
        "kingdom-discord",
        "Kingdom Discord",
        "The invite to the server for all of 1241. With it, Home shows a Join our Discord button and every page links it at the bottom. Use an invite that never expires; empty hides both.",
      ),
      step(
        "privacy-discord",
        "Discord for privacy questions",
        "Optional: the invite behind the button on the Privacy page, for players who ask what the site keeps about them or want it removed. It can be a small server made only for that. Empty: the kingdom Discord. Remember that an invite shows who made it, and paste a new one if it expires.",
      ),
      step(
        "transfers-switch",
        "Open or closed",
        "What players see next to the alliances on Home and on the transfers page; while open, Home's banner also shows a Transfers open badge. Nothing changes for them until you save.",
      ),
      step(
        "transfers-terms",
        "The game's terms",
        "Copy them from the game's Transfer Manager: the transfer group's kingdoms, when the window opens and closes (UTC), and the most Transfer Power a governor may have to move here without a special invite (in millions, such as 97.5). Players see them while open; leave out what you don't know yet.",
      ),
      step("transfers-info", "Anything else", "Optional, shown while open, with bold, lists and links: such as how many slots there are or what you expect of newcomers."),
      step("transfers-contact", "Whom to ask", "Optional, always on the transfers page: who answers players who want to move here, such as a name with their Discord handle."),
      step(
        "transfers-discord",
        "Discord for transfers",
        "A Join the transfer Discord button under whom to ask, open or closed: your transfer server or channel, which may differ from the kingdom's. Empty: the kingdom Discord, as Join our Discord.",
      ),
      step("transfers-language", "Language", "English is the source. Pick another language to correct a translation by hand."),
      step("transfers-save", "Save", "Every change is recorded with your name."),
      step("transfers-view", "View the page", "Opens the transfers page in a new browser tab."),
      step(null, "Good practice", "Fill in the terms before you open transfers, and close them again as soon as the window ends or the slots are taken."),
    ],
  },
  giftCodes: {
    id: "admin-gift-codes",
    version: 1,
    steps: [
      step(
        "gift-codes-check",
        "Checked every hour",
        "The site reads kingshot.net's list of working codes every hour: a new code goes on Home, and one it stops listing leaves Home. This line says when it last looked. Check now looks at once, for example right after a code was announced.",
      ),
      step(
        "gift-codes-list",
        "Codes",
        "What players see on Home, newest first. From kingshot.net: found there. Added by hand: added here by a moderator.",
      ),
      step(
        "gift-codes-actions",
        "The buttons",
        "Edit: write what the code gives, or its expiry. Hide from Home: for a code that doesn't work for our kingdom; the hourly check leaves it hidden. Delete: only for codes added by hand or ended ones, because kingshot.net would bring the others back within the hour.",
      ),
      step("gift-codes-add", "Add a code", "For a code from in-game mail, an event or Discord that isn't on the list yet. Once kingshot.net lists it too, the hourly check takes it over and ends it when it stops working."),
      step("gift-codes-code", "Code", "Exactly as the game writes it, upper and lower case included: codes are case-sensitive. Copy it rather than typing it."),
      step("gift-codes-rewards", "What it gives", "Optional, one short line in English, such as “200 gems and 3 speedups”. Players read it in their language; the translation follows within a minute."),
      step("gift-codes-expiry", "Expires", "Optional, in UTC. Leave it empty when the announcement gives no end; the code then stays until it stops working or you hide it."),
      step("gift-codes-old", "Ended and expired", "Codes that stopped working. They are kept for 30 days, then deleted by themselves."),
    ],
  },
  rallySync: {
    id: "admin-rally-sync",
    version: 1,
    steps: [
      step(
        "rs-new",
        "New room",
        "One room per group on battle day: a rally room per attack wave, a counter-rally room for the counter alliance, a garrison room for the defenders. How many of each can be open at once is shown under Rooms.",
      ),
      step("rs-title", "Title", "Optional; players see it once they're in, e.g. “Castle, first wave”."),
      step(
        "rs-password",
        "Password",
        "At least six characters; Suggest makes a random code. Players type it with the room ID, or use the invite link instead. Pick a new one for every room, never a battle-plan password.",
      ),
      step(
        "rs-mode",
        "Mode",
        "Rally: our rallies land in the same second. Counter-rally: the counter alliance's launch order. Garrison: refills land between enemy hits. It can't be changed later.",
      ),
      step("rs-wait", "Rally timer", "The in-game rally wait, usually 5:00."),
      step("rs-buffer", "Buffer", "Rally rooms: the seconds the leader with the longest march gets to prepare when the coordinator taps Re-sync. 30 is a good start."),
      step("rs-create", "Create room", "The room ID, password, invite link and coordinator link then show once, right here: copy them straight away."),
      step(
        "rs-links",
        "What to share",
        "Invite link: for the players; it opens the room without the password. Room ID and password: for anyone who types them in. Coordinator link: only for whoever runs the room, never in a chat. Open as coordinator runs the room from this device.",
      ),
      step(
        "rs-rooms",
        "Rooms",
        "Open now counts the rooms of each kind against the owner's limit. Below, every room with its mode and activity: Open goes in; New coordinator link replaces a lost one (the old one stops working); Destroy closes it at once.",
      ),
      step(
        null,
        "Good practice",
        "Create the rooms shortly before the battle, post the invite link only in the alliance's private chat, give the coordinator link to one or two people, and destroy the rooms when the battle is over.",
      ),
    ],
  },
  users: {
    id: "admin-users",
    version: 1,
    steps: [
      step(
        "users-accounts",
        "Accounts",
        "Everyone who has signed in, with the in-game name they set and their Discord handle. Check the handle before giving a role: anyone can type a name, only the handle is theirs.",
      ),
      step(
        "users-role",
        "Roles",
        "Pick a role and Save. Moderator: edits plans and their pages, feedback and Rally Sync. Administrator: also deletes plans and manages users; only the owner appoints administrators. Member: no admin access. Remove deletes the account; they can sign in again, without access.",
      ),
      step(
        "users-grants",
        "Before the first sign-in",
        "Type their Discord username (the handle, not the display name) and the role: they have it the moment they sign in. Demoting someone above also removes their pre-authorisation, so it sticks.",
      ),
      step(
        null,
        "Bringing in a new moderator",
        "1. Pre-authorise their Discord handle as Moderator. 2. They sign in with Discord: the key icon at the top of the site, or Admin sign-in at the bottom of any page on a phone. 3. They set their in-game name on the Overview, then tap Page guide on each page.",
      ),
    ],
  },
  settings: {
    id: "admin-settings",
    version: 6,
    steps: [
      step(
        "settings-tabs",
        "Five tabs",
        "General holds the owner, the translation brake, the wrong-password rules and the feedback defaults; Usage says whether anything needs you; Rally Sync, Alliances and Languages have a tab each. Each tab opens only its own part, and has its own link.",
      ),
      step(
        "settings-usage-verdict",
        "At a glance",
        "One line for everything below: all fine, something to watch (amber) or something that needs action (red), with their names. The same line sits at the top of the admin Overview, so a daily look is one click.",
      ),
      step(
        "settings-usage-database",
        "Database",
        "Its size against the free plan's 500 MB, the disk (read-only at 95 %), stored files, open connections and how much is read from memory. Each line says what it means, and links to Supabase's own report.",
      ),
      step(
        "settings-usage-jobs",
        "Live use and jobs",
        "Rally Sync browsers against the 180 budget, and when each background job last ran: the weekly backup, the daily cleanup, the alliance sync and the hourly gift-code check. A job that stops turns amber, then red.",
      ),
      step(
        "settings-usage-ai",
        "AI tokens",
        "The site's own count: the tokens of the last 24 hours, 7 days and 30 days, which job spent them, and the latest runs. Translations after an edit, the Maintenance translate run and the feedback page's AI buttons each note theirs. Tokens, not money: the bill is on Anthropic's usage page.",
      ),
      step(
        "settings-usage-elsewhere",
        "Measured elsewhere",
        "What only Vercel, Supabase and Anthropic know (CPU, data transfer, egress, the AI bill), with a link to each, and Vercel's count of visitors and page views per day, with how fast the pages felt to them. Worth a look once a week, and whenever they e-mail you.",
      ),
      step(
        "settings-owner",
        "The owner",
        "You. The owner is set once, when the site is set up (SITE_OWNER in Vercel), and nothing in the site can change it. Only you see this page and its link.",
      ),
      step(
        "settings-capacity",
        "Rally Sync capacity",
        "How many rooms of each kind moderators can open at once, and how many leaders and browsers each room takes. Changes apply at once for everyone.",
      ),
      step(
        "settings-modes",
        "One card per kind of room",
        "Rally rooms are our attacks, garrison rooms our defence (a few coordinators, many defenders watching), counter-rally rooms the counter alliance's launch order. Tap minus or plus, or type a number.",
      ),
      step(
        "settings-total",
        "The shared limit",
        "Every browser in a room keeps one live connection, and Supabase's free plan allows 200. So all rooms together, if full, may hold 180 browsers. Over that the box turns red, outlines the numbers and offers one to lower.",
      ),
      step("settings-save", "Save", "Save waits until the total fits. Undo changes goes back to what is saved; Use the recommended numbers puts back the battle-day defaults."),
      step(
        "settings-alliances",
        "Alliances",
        "The alliances on Home. Each one is linked to its alliance in MightPulse, so tag, name, power, leader and members update by themselves every morning, even after a rename.",
      ),
      step(
        "settings-alliances-sync",
        "Sync now",
        "The line says when the last sync ran and whether it worked. Sync now runs it at once, e.g. after a merger; it takes up to a minute.",
      ),
      step(
        "settings-alliances-list",
        "The list",
        "Only these alliances are on Home, whatever their rank; adding and removing is your call. Edit corrects the numbers by hand while MightPulse is down (marked as typed by hand until the next sync) and sets the colour. Hide from Home keeps it on the list; Remove takes it off.",
      ),
      step(
        "settings-alliances-ranking",
        "The ranking",
        "The kingdom's ten strongest alliances as MightPulse last saw them. One that isn't on the list but reaches the top six is held for review: it shows here, never on Home. Add puts one on the list and on Home.",
      ),
      step(
        "settings-alliances-battle",
        "Battle alliances",
        "Every player joins KvK or TMP for the castle battle and KvK, so on battle day those two top the ranking and the others empty out. They are never on Home and never ranked with the others. On a battle day, every second Saturday until noon the day after, the alliances keep their numbers from before the battle.",
      ),
      step("settings-alliances-hand", "By hand", "For an alliance MightPulse doesn't know yet: add it with its tag, and the next sync links it."),
      step(
        "settings-languages",
        "Languages",
        "The order of the language menu, and which languages players can pick. Hide one and nothing is translated into it any more; Show brings it back. A new language comes as a code change, with its game words and a review.",
      ),
      step(
        "settings-languages-save",
        "Save the languages",
        "Arrange the list first: the arrows, Hide and Show change nothing for players until you press Save, which updates the menu on every page at once. Undo changes puts the list back as it is on the site.",
      ),
      step(
        "settings-translation",
        "Machine translation",
        "A brake on the AI bill. While paused, edited texts show in English in the other languages and the feedback AI buttons wait. After resuming, run the Maintenance translate task once to fill the gaps.",
      ),
      step(
        "settings-passwords",
        "Wrong passwords",
        "How quickly guessing a page or room password is slowed down for one address, and when the council is alerted. The line under the numbers says in plain words what they do.",
      ),
      step("settings-feedback", "Feedback forms", "What a new battle feedback form starts with: how long its answers are kept, and the most answers per battle."),
      step(
        null,
        "Good practice",
        "Set the numbers the day before a big battle, not in the middle of it. Lowering one never closes a room or removes anyone: it only stops new ones until some close. Every change appears under Recent changes.",
      ),
    ],
  },
};

/** Which admin page a path is (`/en/admin/kvk/<id>/leaders` → "leaders"); null where there is no guide (the login page). */
export function adminPageFor(pathname: string): AdminPage | null {
  const match = /^\/[^/]+\/admin(\/.*)?$/.exec(pathname.replace(/\/+$/, ""));
  if (!match) return null;
  const parts = (match[1] ?? "").split("/").filter(Boolean);
  const [section, id, sub] = parts;
  if (parts.length === 0) return "overview";
  if (section === "kvk") return parts.length === 1 ? "plans" : parts.length === 2 ? "plan" : parts.length === 3 && (sub === "leaders" || sub === "checklist") ? sub : null;
  if (section === "feedback") return parts.length === 1 ? "feedback" : parts.length === 2 && id ? "results" : parts.length === 3 && sub === "print" ? "print" : null;
  if (parts.length === 1 && section === "prep") return "prep";
  if (parts.length === 1 && section === "ministry") return "ministry";
  if (section === "joiners") return parts.length === 1 ? "joiners" : parts.length === 2 && id === "print" ? "joinersPrint" : parts.length === 2 && id === "groups" ? "joinerGroups" : null;
  if (parts.length === 1 && section === "rally-sync") return "rallySync";
  if (section === "announcements") return parts.length === 1 ? "announcements" : parts.length === 2 ? "announcement" : null;
  if (section === "kvk-recaps") return parts.length === 1 ? "recaps" : parts.length === 2 ? "recap" : null;
  if (section === "events") return parts.length === 1 ? "events" : parts.length === 2 ? "event" : null;
  if (section === "alliances") return parts.length === 1 ? "alliances" : parts.length === 2 ? "alliance" : null;
  if (parts.length === 1 && section === "transfers") return "transfers";
  if (section === "rules") return parts.length === 1 ? "rules" : parts.length === 2 && id !== "topics" ? "rule" : parts.length === 3 && id === "topics" ? "ruleTopic" : null;
  if (section === "guides") return parts.length === 1 ? "guides" : parts.length === 2 ? "guide" : parts.length === 4 && sub === "alliances" ? "guideSection" : null;
  if (parts.length === 1 && section === "gift-codes") return "giftCodes";
  if (parts.length === 1 && section === "users") return "users";
  // One guide for every tab of the settings: steps for parts not on the open tab are left out.
  if (section === "settings" && (parts.length === 1 || (parts.length === 2 && ["usage", "rally-sync", "alliances", "languages"].includes(id)))) return "settings";
  return null;
}
