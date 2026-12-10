import type { ChecklistPhase, ChecklistSection, CoordinatorTeam, FormationRole, FormationSide, KvkEventType, KvkRuleKind, LeaderAudience } from "@/lib/data/types";
import type { KvkArea } from "@/lib/kvk/access";
import { CHECKLIST_PHASES, CHECKLIST_SECTIONS } from "@/lib/kvk/checklist";
import {
  boolField,
  intField,
  oneOfField,
  optionalText,
  slugify,
  textField,
  utcDateTimeField,
  type FormResult,
} from "./forms";
import { lockedPageImageProblem } from "./content-forms";

/** Parsers for the battle-plan editor forms (pure, unit-tested). */

export const MAX_FORMATIONS = 12;
/** The game offers twelve troop-ratio presets; players name them A–L. */
export const FORMATION_LABELS: readonly string[] = [..."ABCDEFGHIJKL"];

export const EVENT_TYPES: readonly KvkEventType[] = ["castle_battle", "kvk"];
export const SIDES: readonly FormationSide[] = ["attack", "defense", "any"];
const FORMATION_ROLES: readonly FormationRole[] = ["rally_lead", "rally_join", "any"];
export const RULE_KINDS: readonly KvkRuleKind[] = ["do", "dont", "info"];
export const TEAMS: readonly CoordinatorTeam[] = ["kvk", "tmp"];

export interface PlanInput {
  slug: string;
  eventType: KvkEventType;
  title: string;
  opponent: string | null;
  battleAt: string | null;
  battleEndAt: string | null;
  /** Markdown written by the admin; rendered to sanitised HTML on save. */
  introSource: string;
  minHeroStars: number;
  minSkillLevel: number;
  password: string;
  active: boolean;
  published: boolean;
}

export interface PlanFormOptions {
  /** The server's clock; a *changed* battle time must not be before it. */
  now?: Date;
  /** The stored battle time: leaving it as it is stays valid even once it is in the past. */
  previousBattleAt?: string | null;
}

export function parsePlanForm(fd: FormData, options: PlanFormOptions = {}): FormResult<PlanInput> {
  const errors: Record<string, string> = {};
  const title = textField(fd, "title");
  if (!title) errors.title = "Give the plan a title.";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";

  const slug = slugify(textField(fd, "slug") || title);
  if (!slug) errors.slug = "The slug needs at least one letter or digit.";

  const { value: password, error: passwordError } = parsePassword(textField(fd, "password"));
  if (passwordError) errors.password = passwordError;

  const battleAt = utcDateTimeField(fd, "battleAt");
  if (battleAt === undefined) errors.battleAt = "Enter the date and time as the form shows them (UTC).";
  else if (battleAt && options.now && Date.parse(battleAt) < options.now.getTime() && !sameMoment(battleAt, options.previousBattleAt)) {
    errors.battleAt = "That time is already in the past. A battle is planned ahead; enter a future time (UTC).";
  }

  const battleEndAt = utcDateTimeField(fd, "battleEndAt");
  if (battleEndAt === undefined) errors.battleEndAt = "Enter the date and time as the form shows them (UTC).";
  else if (battleEndAt && !battleAt) errors.battleEndAt = "Set the start time first, or clear the end time.";
  else if (battleEndAt && battleAt && Date.parse(battleEndAt) <= Date.parse(battleAt)) errors.battleEndAt = "The end must be after the start.";

  const introSource = textField(fd, "introSource");
  if (introSource.length > 20_000) errors.introSource = "Keep the introduction under 20 000 characters.";
  else if (lockedPageImageProblem(introSource)) errors.introSource = lockedPageImageProblem(introSource)!;

  const minHeroStars = intField(fd, "minHeroStars", 0, 5);
  if (minHeroStars === null) errors.minHeroStars = "Stars go from 0 to 5.";
  const minSkillLevel = intField(fd, "minSkillLevel", 0, 5);
  if (minSkillLevel === null) errors.minSkillLevel = "Skill levels go from 0 to 5.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      slug,
      eventType: oneOfField(fd, "eventType", EVENT_TYPES, "castle_battle"),
      title,
      opponent: optionalText(fd, "opponent"),
      battleAt: battleAt ?? null,
      battleEndAt: battleEndAt ?? null,
      introSource,
      minHeroStars: minHeroStars ?? 4,
      minSkillLevel: minSkillLevel ?? 5,
      password,
      active: boolField(fd, "active"),
      published: boolField(fd, "published"),
    },
  };
}

export interface RuleInput {
  kind: KvkRuleKind;
  text: string;
  published: boolean;
}

export function parseRuleForm(fd: FormData): FormResult<RuleInput> {
  const text = textField(fd, "text");
  if (!text) return { ok: false, errors: { text: "Write the instruction." } };
  if (text.length > 400) return { ok: false, errors: { text: "Keep an instruction under 400 characters." } };
  return {
    ok: true,
    value: {
      kind: oneOfField(fd, "kind", RULE_KINDS, "info"),
      text,
      published: boolField(fd, "published"),
    },
  };
}

export interface CoordinatorInput {
  team: CoordinatorTeam;
  name: string;
  allianceTag: string | null;
  note: string;
  published: boolean;
}

export function parseCoordinatorForm(fd: FormData, allianceTags: readonly string[]): FormResult<CoordinatorInput> {
  const errors: Record<string, string> = {};
  const name = textField(fd, "name");
  if (!name) errors.name = "Enter the in-game name.";
  else if (name.length > 60) errors.name = "Keep the name under 60 characters.";
  const tag = optionalText(fd, "allianceTag");
  if (tag && !allianceTags.includes(tag)) errors.allianceTag = "Pick one of the kingdom's alliances.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      team: oneOfField(fd, "team", TEAMS, "kvk"),
      name,
      allianceTag: tag,
      note: textField(fd, "note").slice(0, 200),
      published: boolField(fd, "published"),
    },
  };
}

export interface FormationInput {
  label: string;
  side: FormationSide;
  role: FormationRole;
  heroes: [string | null, string | null, string | null];
  infantry: number;
  cavalry: number;
  archers: number;
  note: string;
  published: boolean;
}

export function parseFormationForm(fd: FormData, heroSlugs: readonly string[]): FormResult<FormationInput> {
  const errors: Record<string, string> = {};
  const label = textField(fd, "label").toUpperCase();
  if (!FORMATION_LABELS.includes(label)) errors.label = "Pick a preset letter from A to L.";

  const heroes = parseHeroSlots(fd, heroSlugs, errors);
  const ratio = parseRatio(fd, errors);

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      label,
      side: oneOfField(fd, "side", SIDES, "any"),
      role: oneOfField(fd, "role", FORMATION_ROLES, "any"),
      heroes,
      ...ratio,
      note: textField(fd, "note").slice(0, 200),
      published: boolField(fd, "published"),
    },
  };
}

/** The passwords of a battle's other locked pages; a page's own password must differ from each of them. */
export type OtherPasswords = Partial<Record<KvkArea, string | null>>;

const PAGE_PASSWORD_NAMES: Record<KvkArea, string> = {
  plan: "battle plan's",
  leaders: "rally leaders'",
  checklist: "commander checklist's",
};

/** The form error when `password` is already another page's password of the same battle, or null. */
export function passwordClash(password: string, others: OtherPasswords): string | null {
  const mine = password.trim();
  for (const [area, other] of Object.entries(others) as Array<[KvkArea, string | null | undefined]>) {
    if (mine && other && mine === other.trim()) {
      return `This is already the ${PAGE_PASSWORD_NAMES[area]} password. Each page needs its own, or one password would open both.`;
    }
  }
  return null;
}

/** How the Active flag of a plan is about to change. */
export interface ActiveChange {
  /** The plan being saved (null for a new one). */
  planId: string | null;
  activating: boolean;
  deactivating: boolean;
  /** The active plan is being taken off the site (Published unticked): nobody could unlock its pages any more. */
  unpublishing?: boolean;
}

/**
 * Why a plan's Active flag can't change while a feedback form is open, or null.
 * The feedback page opens with the active, published plan's password, so a battle's plan
 * stays active and published until its feedback is closed, and the next plan is activated
 * after. `openFeedback` is the plan of the one open form, if any.
 */
export function activationProblem(change: ActiveChange, openFeedback: { planId: string } | null): string | null {
  if (!openFeedback) return null;
  if (change.activating && openFeedback.planId !== change.planId) {
    return "Another battle's feedback form is still open: close it first (that plan → Player feedback → untick Open), or players could no longer unlock the feedback page.";
  }
  if (change.deactivating && openFeedback.planId === change.planId) {
    return "This battle's feedback form is still open: close it first (Player feedback → untick Open), or players could no longer unlock it.";
  }
  if (change.unpublishing && openFeedback.planId === change.planId) {
    return "This battle's feedback form is still open, and players unlock it with this plan's password: close the form first (Player feedback → untick Open), then unpublish the plan.";
  }
  return null;
}

/** Why a feedback form can't be opened for this plan, or null: players unlock it with the active plan's password. */
export function feedbackOpenProblem(opening: boolean, planActive: boolean, planPublished = true): string | null {
  if (!opening) return null;
  if (!planActive) return "Feedback opens for the active battle plan only: players unlock it with the plan's password. Activate the plan first.";
  return planPublished ? null : "This plan isn't published, so players couldn't unlock the feedback page with its password. Publish the plan first.";
}

export interface PageBriefInput {
  password: string;
  /** Markdown written by the admin; rendered to sanitised HTML on save. */
  introSource: string;
  published: boolean;
}

/**
 * The settings of a locked page next to the battle plan (rally leaders,
 * commander checklist): its own password, never one of the other pages', and
 * the instructions above its content.
 */
export function parsePageBriefForm(fd: FormData, others: OtherPasswords = {}): FormResult<PageBriefInput> {
  const errors: Record<string, string> = {};
  const password = parsePassword(textField(fd, "password"));
  const clash = passwordClash(password.value, others);
  if (password.error) errors.password = password.error;
  else if (clash) errors.password = clash;
  const introSource = textField(fd, "introSource");
  if (introSource.length > 20_000) errors.introSource = "Keep the instructions under 20 000 characters.";
  else if (lockedPageImageProblem(introSource)) errors.introSource = lockedPageImageProblem(introSource)!;
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { password: password.value, introSource, published: boolField(fd, "published") } };
}

export const LEADER_AUDIENCES: readonly LeaderAudience[] = ["all", "rally", "garrison"];

export interface LeaderRuleInput extends RuleInput {
  audience: LeaderAudience;
}

/** A leader instruction: a rule line plus who it is for (every leader, rally leads, garrison leads). */
export function parseLeaderRuleForm(fd: FormData): FormResult<LeaderRuleInput> {
  const rule = parseRuleForm(fd);
  if (!rule.ok) return rule;
  return { ok: true, value: { ...rule.value, audience: oneOfField(fd, "audience", LEADER_AUDIENCES, "all") } };
}

export interface ChecklistItemInput {
  phase: ChecklistPhase;
  text: string;
  note: string;
  published: boolean;
}

/** One task on the commander checklist: when it is due, what to do and an optional note (who, where, how). */
export function parseChecklistItemForm(fd: FormData): FormResult<ChecklistItemInput> {
  const errors: Record<string, string> = {};
  const text = textField(fd, "text");
  if (!text) errors.text = "Write the task.";
  else if (text.length > 400) errors.text = "Keep a task under 400 characters.";
  const note = textField(fd, "note");
  if (note.length > 200) errors.note = "Keep the note under 200 characters.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { phase: oneOfField(fd, "phase", CHECKLIST_PHASES, "before"), text, note, published: boolField(fd, "published") },
  };
}

export interface ChecklistRuleInput extends RuleInput {
  section: ChecklistSection;
}

/** A line of the checklist page: a rule line plus where it belongs (the commander's orders or the general guidelines). */
export function parseChecklistRuleForm(fd: FormData): FormResult<ChecklistRuleInput> {
  const rule = parseRuleForm(fd);
  if (!rule.ok) return rule;
  return { ok: true, value: { ...rule.value, section: oneOfField(fd, "section", CHECKLIST_SECTIONS, "commander") } };
}

/** Pets: minutes after the battle start, up to a day (the database limit; the battle length limits it further). */
export const MAX_PETS_OFFSET = 1440;

export interface RallyLeaderFormOptions {
  /** Latest pets start whose 2-hour boost still ends within the battle (minutes after the start). */
  latestPetsOffset?: number;
}

export interface RallyLeaderInput {
  target: string;
  side: FormationSide;
  team: CoordinatorTeam;
  name: string;
  allianceTag: string | null;
  position: string;
  startAt: string | null;
  petsOffsetMinutes: number | null;
  heroes: [string | null, string | null, string | null];
  infantry: number;
  cavalry: number;
  archers: number;
  note: string;
  published: boolean;
}

/** One rally on the leader page: which rally, who leads it, with which of their own heroes and ratio. */
export function parseRallyLeaderForm(
  fd: FormData,
  heroSlugs: readonly string[],
  allianceTags: readonly string[],
  options: RallyLeaderFormOptions = {},
): FormResult<RallyLeaderInput> {
  const errors: Record<string, string> = {};
  const target = textField(fd, "target");
  if (!target) errors.target = "Say which rally this is, e.g. Castle — first wave.";
  else if (target.length > 120) errors.target = "Keep it under 120 characters.";

  const name = textField(fd, "name");
  if (!name) errors.name = "Enter the leader's in-game name.";
  else if (name.length > 60) errors.name = "Keep the name under 60 characters.";
  const tag = optionalText(fd, "allianceTag");
  if (tag && !allianceTags.includes(tag)) errors.allianceTag = "Pick one of the kingdom's alliances.";

  const position = textField(fd, "position");
  if (position.length > 120) errors.position = "Keep the position under 120 characters.";

  // Any time, also a past one: an old plan stays editable.
  const startAt = utcDateTimeField(fd, "startAt");
  if (startAt === undefined) errors.startAt = "Enter the date and time as the form shows them (UTC).";

  let petsOffsetMinutes: number | null = null;
  if (textField(fd, "petsOffsetMinutes")) {
    petsOffsetMinutes = intField(fd, "petsOffsetMinutes", 0, MAX_PETS_OFFSET);
    if (petsOffsetMinutes === null) errors.petsOffsetMinutes = "Pick when to use pets, from the start up to 24 hours later.";
    else if (options.latestPetsOffset !== undefined && petsOffsetMinutes > options.latestPetsOffset) {
      errors.petsOffsetMinutes = `The 2-hour pet boost would run past the end of the battle; start it at most ${options.latestPetsOffset / 60} h after the battle start.`;
      petsOffsetMinutes = null;
    }
  }

  const heroes = parseHeroSlots(fd, heroSlugs, errors);
  const ratio = parseRatio(fd, errors);

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      target,
      side: oneOfField(fd, "side", SIDES, "attack"),
      team: oneOfField(fd, "team", TEAMS, "kvk"),
      name,
      allianceTag: tag,
      position,
      startAt: startAt ?? null,
      petsOffsetMinutes,
      heroes,
      ...ratio,
      note: textField(fd, "note").slice(0, 200),
      published: boolField(fd, "published"),
    },
  };
}

/** Shortest password of a locked battle page: six characters, the length of the code Suggest fills in. */
export const PASSWORD_MIN = 6;

/**
 * The setup's placeholder passwords (src/content/seed/kvk.ts). The repository
 * is public, so a page that kept one would open for anyone who read it.
 */
export const PLACEHOLDER_PASSWORDS: ReadonlySet<string> = new Set(["1241", "1241-leaders", "1241-commander"]);

function parsePassword(password: string): { value: string; error?: string } {
  if (password.length < PASSWORD_MIN) return { value: password, error: `Use at least ${PASSWORD_MIN} characters (Suggest fills in a six-digit code).` };
  if (password.length > 64) return { value: password, error: "Keep the password under 64 characters." };
  if (PLACEHOLDER_PASSWORDS.has(password)) return { value: password, error: "That is the setup's placeholder password, which anyone can look up. Choose another (Suggest fills in one)." };
  return { value: password };
}

/** The three hero slots of a formation or rally (`hero1`…`hero3`, empty = any hero); errors go into `errors`. */
function parseHeroSlots(fd: FormData, heroSlugs: readonly string[], errors: Record<string, string>): [string | null, string | null, string | null] {
  const heroes = [1, 2, 3].map((n) => optionalText(fd, `hero${n}`)) as [string | null, string | null, string | null];
  heroes.forEach((slug, i) => {
    if (slug && !heroSlugs.includes(slug)) errors[`hero${i + 1}`] = "Unknown hero.";
  });
  const chosen = heroes.filter((h): h is string => Boolean(h));
  if (new Set(chosen).size !== chosen.length) errors.heroes = "A hero can only be in one slot.";
  return heroes;
}

/** Infantry / cavalry / archers in percent, adding up to 100; errors go into `errors`. */
function parseRatio(fd: FormData, errors: Record<string, string>): { infantry: number; cavalry: number; archers: number } {
  const infantry = intField(fd, "infantry", 0, 100);
  const cavalry = intField(fd, "cavalry", 0, 100);
  const archers = intField(fd, "archers", 0, 100);
  if (infantry === null || cavalry === null || archers === null) {
    errors.ratio = "Each troop share must be a whole number from 0 to 100.";
  } else if (infantry + cavalry + archers !== 100) {
    errors.ratio = `The three shares must add up to 100 (now ${infantry + cavalry + archers}).`;
  }
  return { infantry: infantry ?? 0, cavalry: cavalry ?? 0, archers: archers ?? 0 };
}

function sameMoment(a: string, b: string | null | undefined): boolean {
  return Boolean(b) && Date.parse(a) === Date.parse(b as string);
}

/** First preset letter not used by the plan yet, or null when all twelve are taken. */
export function nextFreeLabel(used: readonly string[]): string | null {
  const taken = new Set(used.map((l) => l.toUpperCase()));
  return FORMATION_LABELS.find((l) => !taken.has(l)) ?? null;
}

const MOVE_DIRECTIONS = ["up", "down"] as const;
export type MoveDirection = (typeof MOVE_DIRECTIONS)[number];

export function isMoveDirection(value: string): value is MoveDirection {
  return (MOVE_DIRECTIONS as readonly string[]).includes(value);
}

/**
 * The order of `ids` after moving `id` one step up or down, or null when the
 * id is unknown or already at that end (nothing to write). Rows are never
 * numbered by hand: new rows go last and the arrows swap neighbours.
 */
export function moveInList(ids: readonly string[], id: string, direction: MoveDirection): string[] | null {
  const index = ids.indexOf(id);
  if (index === -1) return null;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
