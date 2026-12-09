// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Page } from "@playwright/test";
import { at, expectHealthyPage, hydrated, SEED_PASSWORDS, t, unlock } from "./support/site";
import { expect, test } from "./support/test";

/**
 * The joiner survey (/kvk/joiners). The test server keeps it in its own
 * memory (JOINER_STORE=memory): the seed battle plan's survey is open and asks
 * about four demo heroes. The seed plan has no battle time, so the hours are
 * the usual 12:00–17:00 UTC, five of them.
 */

/** A Governor ID no other test uses (tests run side by side on one server). */
const governorId = () => String(60_000_000 + Math.floor(Math.random() * 30_000_000));

async function open(page: Page) {
  await page.goto(at("en", "/kvk/joiners"));
  await unlock(page, SEED_PASSWORDS.plan);
  await expect(page.locator('[data-tour="joiners-battle"]')).toBeVisible();
}

// The picks are real tick boxes and radio buttons inside their labels: a player taps the label.
const hourButtons = (page: Page) => page.locator('[data-tour="joiners-hours"] label[data-hour]');
const troopCard = (page: Page, type: "infantry" | "cavalry" | "archers") => page.locator(`[data-troop="${type}"]`);
const heroButtons = (page: Page) => page.locator('[data-tour="joiners-heroes"] label[data-hero]');
const send = (page: Page) => page.getByRole("button", { name: t("joiners.submit"), exact: true });
const confirmBox = (page: Page) => page.locator('[data-tour="joiners-confirm"]');

/** Sends a whole answer: the page asks first, because a sent answer is final. */
async function sendForGood(page: Page) {
  await send(page).click();
  await expect(confirmBox(page)).toContainText(t("joiners.confirm.body"));
  await confirmBox(page).getByRole("button", { name: t("joiners.confirm.yes") }).click();
}

async function fillAccount(page: Page, id: string, name: string) {
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(id);
  await page.getByLabel(t("retro.name")).fill(name);
  await page.getByLabel(t("retro.alliance"), { exact: true }).selectOption({ index: 1 });
}

async function pickTroops(page: Page) {
  await troopCard(page, "infantry").getByText("T11", { exact: true }).click();
  await troopCard(page, "infantry").getByText("TG8", { exact: true }).click();
  await troopCard(page, "cavalry").getByText("T10", { exact: true }).click();
  await troopCard(page, "cavalry").getByText("TG6", { exact: true }).click();
  await troopCard(page, "archers").getByText(t("joiners.tier.below"), { exact: true }).click();
  await troopCard(page, "archers").getByText(t("joiners.tg.below"), { exact: true }).click();
}

const autoHelp = (page: Page, value: "yes" | "no") => page.locator(`[data-tour="joiners-auto-help"] label[data-auto-help="${value}"]`);

const march = (page: Page) => page.locator('[data-tour="joiners-march"] input[type="text"]');

/** A whole answer: the first two hours, troops, the second listed hero, Alliance Auto-Help. */
async function answer(page: Page, id: string, name: string) {
  await fillAccount(page, id, name);
  await hourButtons(page).nth(0).click();
  await hourButtons(page).nth(1).click();
  await pickTroops(page);
  await heroButtons(page).nth(1).click();
  await autoHelp(page, "yes").click();
  await march(page).fill("150,000");
  await page.locator('[data-tour="joiners-march"] label[data-march-buff="20"]').click();
  await sendForGood(page);
}

test("JS-01 a player answers the joiner survey behind the battle plan's password, and the device keeps the answer", async ({ page }) => {
  await page.goto(at("en", "/kvk/joiners"));
  // Locked: the password card and nothing of the survey.
  await expect(page.getByLabel(t("kvk.password"))).toBeVisible();
  await expect(page.locator('[data-tour="joiners-battle"]')).toHaveCount(0);
  await unlock(page, SEED_PASSWORDS.plan);
  await expect(page.locator('[data-tour="joiners-battle"]')).toBeVisible();
  // The council's note sits with the battle, as they wrote it.
  await expect(page.locator('[data-tour="joiners-notice"]')).toContainText("Demo note");
  // Its battle-time variables are filled in (or gone, as here, while the plan has no time), never shown raw.
  await expect(page.locator('[data-tour="joiners-notice"]')).not.toContainText("{{");

  // One button per hour of the battle, a tier and a Truegold pick per troop type, the council's heroes.
  await expect(hourButtons(page)).toHaveCount(5);
  await expect(hourButtons(page).first()).toContainText("12:00–13:00 UTC");
  for (const type of ["infantry", "cavalry", "archers"] as const) {
    await expect(troopCard(page, type).getByRole("radio")).toHaveCount(8);
    await expect(troopCard(page, type)).toContainText(t(`joiners.troop.${type}`));
  }
  await expect(heroButtons(page)).toHaveCount(4);
  // The tile also carries the skill badge and the troop type: the name is its own line.
  const hero = (await heroButtons(page).nth(1).locator('span[dir="auto"]').innerText()).trim();

  // A player who can also lead a rally ticks it and types what the rally holds; the field shows only then.
  const lead = page.locator('[data-tour="joiners-lead"]');
  await expect(lead.locator('input[type="text"]')).toHaveCount(0);
  await lead.getByRole("checkbox").check();
  await lead.locator('input[type="text"]').fill("1,400,000");

  const id = governorId();
  await answer(page, id, "Mina the Joiner");
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText(t("joiners.lead.mine"));
  await expect(mine).toContainText("1,400,000");
  await expect(mine).toContainText("Mina the Joiner");
  await expect(mine).toContainText(id);
  await expect(mine).toContainText("12:00–14:00 UTC");
  await expect(mine).toContainText(`${t("joiners.troop.infantry")}: T11 · TG8`);
  await expect(mine).toContainText(`${t("joiners.troop.cavalry")}: T10 · TG6`);
  await expect(mine).toContainText(`${t("joiners.troop.archers")}: ${t("joiners.tier.below")} · ${t("joiners.tg.below")}`);
  await expect(mine).toContainText(hero);
  await expect(mine).toContainText(t("joiners.autoHelp.yes"));
  // The capacity typed, and what it comes to with the buff picked.
  await expect(mine).toContainText("150,000 +20% = 180,000");
  await expect(mine.getByRole("status")).toBeVisible();
  await expectHealthyPage(page, "en");

  // The device remembers its answer; the form makes way for it.
  await page.reload();
  await expect(page.locator('[data-tour="joiners-mine"]')).toContainText("Mina the Joiner");
  await expect(send(page)).toHaveCount(0);
});

test("JS-02 an answer needs at least one hour and an answer about the heroes; \"The whole battle\" ticks every hour", async ({ page }) => {
  await open(page);
  await fillAccount(page, governorId(), "No hours yet");
  // Nothing picked yet: every troop card says so in the page's own words, and a card's message leaves with its first pick.
  await send(page).click();
  await expect(page.getByText(t("joiners.error.troops"))).toHaveCount(3);
  await pickTroops(page);
  await expect(page.getByText(t("joiners.error.troops"))).toHaveCount(0);
  await send(page).click();
  await expect(page.locator('[data-tour="joiners-hours"]').getByText(t("joiners.error.hours"))).toBeVisible();
  await expect(page.locator('[data-tour="joiners-mine"]')).toHaveCount(0);

  await page.getByRole("button", { name: t("joiners.hours.all"), exact: true }).click();
  // A fixed field loses its message at once, and with the last one the note above the button goes too.
  await expect(page.locator('[data-tour="joiners-hours"]').getByText(t("joiners.error.hours"))).toHaveCount(0);
  await expect(page.locator('[data-tour="joiners-hours"]').getByRole("checkbox", { checked: true })).toHaveCount(5);
  // The heroes need an answer too: a hero, or "None of these", which a ticked hero clears again.
  await send(page).click();
  await expect(page.locator('[data-tour="joiners-heroes"]').getByText(t("joiners.error.heroes"))).toBeVisible();
  await expect(page.locator('[data-tour="joiners-mine"]')).toHaveCount(0);
  const none = page.locator('[data-tour="joiners-no-heroes"]').getByRole("checkbox");
  await heroButtons(page).nth(0).click();
  await none.check();
  await expect(heroButtons(page).nth(0).getByRole("checkbox")).not.toBeChecked();
  await heroButtons(page).nth(0).click();
  await expect(none).not.toBeChecked();
  await none.check();
  await expect(page.locator('[data-tour="joiners-heroes"]').getByText(t("joiners.error.heroes"))).toHaveCount(0);
  // Alliance Auto-Help wants a yes or a no as well.
  const helpCard = page.locator('[data-tour="joiners-auto-help"]');
  await expect(helpCard.getByText(t("joiners.error.autoHelp"))).toBeVisible();
  await autoHelp(page, "no").click();
  await expect(helpCard.getByText(t("joiners.error.autoHelp"))).toHaveCount(0);
  // And the troops the player can send in one rally: a number, with or without separators.
  const marchCard = page.locator('[data-tour="joiners-march"]');
  await expect(marchCard.getByText(t("joiners.error.march"))).toBeVisible();
  await march(page).fill("120 000");
  await expect(marchCard.getByText(t("joiners.error.march"))).toHaveCount(0);
  // With the last message gone, the note above the button goes too.
  await expect(page.getByText(t("retro.error.fix"))).toHaveCount(0);
  await sendForGood(page);
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("No hours yet");
  await expect(mine).toContainText(t("joiners.hours.all"));
  // None of the heroes: the card says so.
  await expect(mine).toContainText(t("joiners.mine.noHeroes"));
  await expect(mine).toContainText(t("joiners.autoHelp.no"));
  await expectHealthyPage(page, "en");
});

test("JS-03 a sent answer is final: the page asks before sending, the answer can't be changed or withdrawn, and nobody answers twice for a Governor ID", async ({ page, otherDevice }) => {
  await open(page);
  const id = governorId();
  await fillAccount(page, id, "Owner of the answer");
  await hourButtons(page).nth(0).click();
  await pickTroops(page);
  await heroButtons(page).nth(1).click();
  await autoHelp(page, "yes").click();
  await march(page).fill("150000");

  // The page asks first; Cancel sends nothing and leaves the form as it was.
  await send(page).click();
  await expect(confirmBox(page)).toContainText(t("joiners.confirm.body"));
  await confirmBox(page).getByRole("button", { name: t("joiners.cancel") }).click();
  await expect(confirmBox(page)).toBeHidden();
  await expect(page.locator('[data-tour="joiners-mine"]')).toHaveCount(0);
  await expect(hourButtons(page).nth(0).getByRole("checkbox")).toBeChecked();

  await sendForGood(page);
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("Owner of the answer");
  // Final: the card says whom to tell, and offers only another account.
  await expect(mine).toContainText(t("joiners.mine.hint"));
  await expect(mine.getByRole("button")).toHaveCount(1);
  await expect(mine.getByRole("button", { name: t("joiners.mine.another") })).toBeVisible();

  // Neither this browser nor another one answers again for the same Governor ID.
  await mine.getByRole("button", { name: t("joiners.mine.another") }).click();
  await answer(page, id, "Owner once more");
  await expect(page.getByText(t("joiners.error.taken"))).toBeVisible();
  await expect(mine).not.toContainText("Owner once more");

  const other = await otherDevice();
  await open(other);
  await answer(other, id, "Someone else");
  await expect(other.getByText(t("joiners.error.taken"))).toBeVisible();
  await expect(other.locator('[data-tour="joiners-mine"]')).toHaveCount(0);
});

test("JS-06 a player who can't play says so: no hours, troops or heroes are asked, and the card says not available", async ({ page }) => {
  await open(page);
  await fillAccount(page, governorId(), "Away this time");
  await page.locator('[data-tour="joiners-away"]').getByRole("checkbox").check();
  // The questions that only matter to a player who comes are gone.
  await expect(hourButtons(page)).toHaveCount(0);
  await expect(page.locator('[data-tour="joiners-troops"]')).toHaveCount(0);
  await expect(page.locator('[data-tour="joiners-heroes"]')).toHaveCount(0);
  await expect(page.locator('[data-tour="joiners-auto-help"]')).toHaveCount(0);
  // And the player is reminded to shield.
  await expect(page.locator('[data-tour="joiners-shield"]')).toHaveText(t("joiners.away.shield"));
  await sendForGood(page);
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("Away this time");
  await expect(mine).toContainText(t("joiners.mine.away"));
  await expect(mine).not.toContainText(t("joiners.troop.infantry"));
  await expectHealthyPage(page, "en");

});

test("JS-08 a player sees the battle groups the council published, and filters them", async ({ page }) => {
  // The groups have their own page, so the survey stays short; locked, it shows nothing of them.
  await page.goto(at("en", "/kvk/groups"));
  await expect(page.getByLabel(t("kvk.password"))).toBeVisible();
  await expect(page.locator('[data-tour="joiners-groups"]')).toHaveCount(0);
  await unlock(page, SEED_PASSWORDS.plan);

  const groups = page.locator('[data-tour="joiners-groups"]');
  await expect(page.getByText(t("joiners.groups.hint"))).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(t("joiners.groups.title"));
  await expectHealthyPage(page, "en");
  // The survey page carries one line that leads here, and none of the groups themselves.
  await page.goto(at("en", "/kvk/joiners"));
  const link = page.locator('[data-tour="joiners-groups-link"]').getByRole("link", { name: t("joiners.groups.open") });
  await expect(link).toBeVisible();
  await expect(page.locator("li[data-group]")).toHaveCount(0);
  await link.click();
  await expect(page).toHaveURL(/\/en\/kvk\/groups$/);
  // The demo groups: two rallies and a garrison, each with its players by alliance tag and name.
  const cards = groups.locator("li[data-group]");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText(t("joiners.groups.rally"));
  await expect(cards.nth(0)).toContainText("Demo rally one");
  await expect(cards.nth(0)).toContainText("[NAM]");
  await expect(cards.nth(0)).toContainText("Aurelia");
  await expect(cards.nth(2)).toContainText(t("joiners.groups.garrison"));
  // A reserve is marked as one, and the card says what reserves are for.
  await expect(cards.nth(0).locator("[data-reserve]")).toHaveText(t("joiners.groups.reserve"));
  await expect(groups.locator("[data-legend]")).toContainText(t("joiners.groups.reserveHint"));
  // A rally whose players defend what it takes: a second set of troops, and who puts which hero first, with the portrait.
  await expect(cards.nth(0).locator("[data-hold]")).toHaveCount(4);
  // A group without a defence ratio shows no defence, and its players' troops aren't headed "Attack".
  await expect(cards.nth(1).locator("[data-hold]")).toHaveCount(0);
  // A rally that then defends is a garrison too, and says so next to "Rally"; one that only attacks doesn't.
  await expect(cards.nth(0).locator("[data-also-garrison]")).toHaveText(t("joiners.groups.garrison"));
  await expect(cards.nth(1).locator("[data-also-garrison]")).toHaveCount(0);
  await expect(cards.nth(1)).not.toContainText(t("joiners.groups.attack"));
  // A reserve knows what to bring when they step in.
  await expect(cards.nth(0).locator("li").filter({ hasText: "Ingrid" }).locator("[data-troops]").first()).toContainText("50,000");
  await expect(cards.nth(0).locator("[data-hold]").first()).toContainText("100,000");
  // Every player of the group carries a hero of the line-up, the reserve too, so the mix holds when someone is absent.
  await expect(cards.nth(0).locator("[data-hero]")).toHaveCount(4);
  await expect(cards.nth(0).locator("li").filter({ hasText: "Greta" }).locator("[data-hero]")).toContainText("Amane");
  await expect(cards.nth(0).locator("[data-hero]").first()).toHaveText(t("joiners.groups.hero").replace("{hero}", "Chenko"));
  await expect(cards.nth(0).locator("[data-hold-hero]")).toHaveText(t("joiners.groups.hero").replace("{hero}", "Amane"));
  await expect(groups.locator("[data-legend]")).toContainText(t("joiners.groups.holdHint"));
  await expect(groups.locator("[data-legend]")).toContainText(t("joiners.groups.heroHint"));
  // Whoever has no hero named sends any attack hero to a rally and any defence hero to a garrison.
  await expect(groups.locator("[data-legend]")).toContainText(t("joiners.groups.anyHero"));
  // Where it happens and the battle alliance are their own chips: a castle rally of [KvK], a turret rally of [TMP].
  await expect(cards.nth(0)).toContainText(t("joiners.groups.castle"));
  await expect(cards.nth(0)).toContainText("[KvK]");
  await expect(cards.nth(1)).toContainText(t("joiners.groups.turret"));
  await expect(cards.nth(1)).toContainText("[TMP]");
  // The first rally has a troop ratio for the whole group.
  await expect(cards.nth(0).locator("[data-group-ratio]")).toContainText("50%");
  // Its players have numbers of troops that add up to the ratio (150,000 / 60,000 / 90,000 of 300,000).
  await expect(cards.nth(0).locator("li").filter({ hasText: "Aurelia" }).locator("[data-troops]").first()).toContainText("100,000");
  await expect(cards.nth(0).locator("li").filter({ hasText: "Borin" }).locator("[data-troops]").first()).toContainText("90,000");
  // A player of the second rally has percentages instead: archers only.
  await expect(cards.nth(1).locator("li").filter({ hasText: "Dmitri" })).toContainText("100%");
  // A player may be in two groups: Aurelia is in both rallies.
  await expect(cards.nth(1)).toContainText("Aurelia");
  // Names and tags only: no Governor ID of the demo players is in the page.
  await expect(groups).not.toContainText("40000001");

  // The filter keeps the matching players and hides the other cards.
  const find = page.getByPlaceholder(t("joiners.groups.find"));
  await hydrated(find);
  // "Where do I go?": a typed name gives that player one card with every group they are in, the troops and the hero.
  const mine = page.locator('[data-tour="joiners-groups-mine"]');
  await expect(mine).toContainText(t("joiners.groups.mine.title"));
  await find.fill("aurelia");
  await expect(mine.locator("[data-player]")).toHaveCount(1);
  await expect(mine.locator("[data-place]")).toHaveCount(2);
  await expect(mine.locator("[data-place]").first()).toContainText("Demo rally one");
  await expect(mine.locator("[data-place]").first()).toContainText("100,000");
  await expect(mine.locator("[data-place]").first().locator("[data-hero]")).toContainText("Chenko");
  await expect(mine.locator("[data-place]").nth(1)).toContainText("Demo rally two");
  await find.fill("greta");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Greta");
  await expect(cards.first()).not.toContainText("Aurelia");
  // A group's name finds all its players.
  await find.fill("demo garrison");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Cyra");
  // One kind, or one group, from the dropdowns.
  await find.fill("");
  await groups.getByLabel(t("joiners.groups.kind")).selectOption("rally");
  await expect(cards).toHaveCount(2);
  await groups.getByLabel(t("joiners.groups.kind")).selectOption("");
  await groups.getByLabel(t("joiners.groups.group"), { exact: true }).selectOption({ label: "Demo rally two (3)" });
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Dmitri");
  await groups.getByLabel(t("joiners.groups.group"), { exact: true }).selectOption("");
  await groups.getByLabel(t("joiners.groups.team")).selectOption("tmp");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Demo rally two");
  // The cards start closed: a tap on a card opens it and another closes it again.
  await expect(cards.first().getByText("Dmitri")).toBeHidden();
  await cards.first().getByRole("button").click();
  await expect(cards.first().getByText("Dmitri")).toBeVisible();
  await cards.first().getByRole("button").click();
  await expect(cards.first().getByText("Dmitri")).toBeHidden();
  await groups.getByLabel(t("joiners.groups.group"), { exact: true }).selectOption("");
  // How many players each alliance has in the groups (tags are case-sensitive: [NAM] and [Nam] are two).
  await expect(groups).toContainText(t("joiners.groups.byAlliance"));
  await find.fill("nobody of that name");
  await expect(cards).toHaveCount(0);
  await expect(groups).toContainText(t("joiners.groups.noMatch"));
  await expect(mine).toContainText(t("joiners.groups.mine.none"));
});
