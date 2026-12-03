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

async function fillAccount(page: Page, id: string, name: string) {
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(id);
  await page.getByLabel(t("retro.name")).fill(name);
  await page.getByLabel(t("retro.alliance")).selectOption({ index: 1 });
}

async function pickTroops(page: Page) {
  await troopCard(page, "infantry").getByText("T11", { exact: true }).click();
  await troopCard(page, "infantry").getByText("TG8", { exact: true }).click();
  await troopCard(page, "cavalry").getByText("T10", { exact: true }).click();
  await troopCard(page, "cavalry").getByText("TG6", { exact: true }).click();
  await troopCard(page, "archers").getByText(t("joiners.tier.below"), { exact: true }).click();
  await troopCard(page, "archers").getByText(t("joiners.tg.below"), { exact: true }).click();
}

/** A whole answer: the first two hours, troops, the second listed hero. */
async function answer(page: Page, id: string, name: string) {
  await fillAccount(page, id, name);
  await hourButtons(page).nth(0).click();
  await hourButtons(page).nth(1).click();
  await pickTroops(page);
  await heroButtons(page).nth(1).click();
  await send(page).click();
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
  await pickTroops(page);
  await send(page).click();
  await expect(page.locator('[data-tour="joiners-hours"]').getByText(t("joiners.error.hours"))).toBeVisible();
  await expect(page.locator('[data-tour="joiners-mine"]')).toHaveCount(0);

  await page.getByRole("button", { name: t("joiners.hours.all"), exact: true }).click();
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
  await send(page).click();
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("No hours yet");
  await expect(mine).toContainText(t("joiners.hours.all"));
  // None of the heroes: the card says so.
  await expect(mine).toContainText(t("joiners.mine.noHeroes"));
  await expectHealthyPage(page, "en");
});

test("JS-03 the device that answered changes and withdraws its answer; another device can't take the Governor ID", async ({ page, otherDevice }) => {
  await open(page);
  const id = governorId();
  await answer(page, id, "Owner of the answer");
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("Owner of the answer");

  // Another browser with the password can't answer for the same Governor ID.
  const other = await otherDevice();
  await open(other);
  await answer(other, id, "Someone else");
  await expect(other.getByText(t("joiners.error.taken"))).toBeVisible();
  await expect(other.locator('[data-tour="joiners-mine"]')).toHaveCount(0);

  // Change: the form opens with what was saved; one more hour and a higher Truegold level are picked.
  await mine.getByRole("button", { name: t("joiners.mine.edit") }).click();
  await expect(hourButtons(page).nth(0).getByRole("checkbox")).toBeChecked();
  await expect(hourButtons(page).nth(2).getByRole("checkbox")).not.toBeChecked();
  await expect(troopCard(page, "infantry").getByRole("radio", { name: "T11", exact: true })).toBeChecked();
  await expect(heroButtons(page).nth(1).getByRole("checkbox")).toBeChecked();
  await hourButtons(page).nth(4).click();
  await troopCard(page, "cavalry").getByText("TG7", { exact: true }).click();
  await page.getByRole("button", { name: t("joiners.save") }).click();
  await expect(mine).toContainText("12:00–14:00, 16:00–17:00 UTC");
  await expect(mine).toContainText(`${t("joiners.troop.cavalry")}: T10 · TG7`);

  // Withdraw takes two taps.
  await mine.getByRole("button", { name: t("joiners.mine.withdraw"), exact: true }).click();
  await mine.getByRole("button", { name: t("joiners.mine.withdraw.confirm") }).click();
  await expect(page.locator('[data-tour="joiners-mine"]')).toHaveCount(0);
  await expect(send(page)).toBeVisible();
});

test("JS-06 a player who can't play says so: no hours, troops or heroes are asked, and the card says not available", async ({ page }) => {
  await open(page);
  await fillAccount(page, governorId(), "Away this time");
  await page.locator('[data-tour="joiners-away"]').getByRole("checkbox").check();
  // The questions that only matter to a player who comes are gone.
  await expect(hourButtons(page)).toHaveCount(0);
  await expect(page.locator('[data-tour="joiners-troops"]')).toHaveCount(0);
  await expect(page.locator('[data-tour="joiners-heroes"]')).toHaveCount(0);
  // And the player is reminded to shield.
  await expect(page.locator('[data-tour="joiners-shield"]')).toHaveText(t("joiners.away.shield"));
  await send(page).click();
  const mine = page.locator('[data-tour="joiners-mine"]');
  await expect(mine).toContainText("Away this time");
  await expect(mine).toContainText(t("joiners.mine.away"));
  await expect(mine).not.toContainText(t("joiners.troop.infantry"));
  await expectHealthyPage(page, "en");

  // Plans change: the form opens on "can't play", and unticking it brings the questions back.
  await mine.getByRole("button", { name: t("joiners.mine.edit") }).click();
  const away = page.locator('[data-tour="joiners-away"]').getByRole("checkbox");
  await expect(away).toBeChecked();
  await away.uncheck();
  await expect(hourButtons(page)).toHaveCount(5);
  await hourButtons(page).nth(0).click();
  await pickTroops(page);
  await heroButtons(page).nth(0).click();
  await page.getByRole("button", { name: t("joiners.save") }).click();
  await expect(mine).toContainText("12:00–13:00 UTC");
  await expect(mine).toContainText(`${t("joiners.troop.infantry")}: T11 · TG8`);
});
