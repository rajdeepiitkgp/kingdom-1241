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

/** A whole answer: the first two hours, troops, the second listed hero, Alliance Auto-Help. */
async function answer(page: Page, id: string, name: string) {
  await fillAccount(page, id, name);
  await hourButtons(page).nth(0).click();
  await hourButtons(page).nth(1).click();
  await pickTroops(page);
  await heroButtons(page).nth(1).click();
  await autoHelp(page, "yes").click();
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

  const id = governorId();
  await answer(page, id, "Mina the Joiner");
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("Mina the Joiner");
  await expect(mine).toContainText(id);
  await expect(mine).toContainText("12:00–14:00 UTC");
  await expect(mine).toContainText(`${t("joiners.troop.infantry")}: T11 · TG8`);
  await expect(mine).toContainText(`${t("joiners.troop.cavalry")}: T10 · TG6`);
  await expect(mine).toContainText(`${t("joiners.troop.archers")}: ${t("joiners.tier.below")} · ${t("joiners.tg.below")}`);
  await expect(mine).toContainText(hero);
  await expect(mine).toContainText(t("joiners.autoHelp.yes"));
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
