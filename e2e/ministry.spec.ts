// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Page } from "@playwright/test";
import { at, expectHealthyPage, hydrated, SEED_PASSWORDS, t, unlock } from "./support/site";
import { expect, test } from "./support/test";

/**
 * The ministry sign-ups (/kvk/ministry). The test server keeps them in its own
 * memory (MINISTRY_STORE=memory): the round after the current one is open and
 * the buff days follow the template (construction Day 1, research Day 2,
 * training Day 4). Construction and research take sign-ups (deadlines weeks
 * ahead on any date); the training day is past its deadline, so its six demo
 * players have their appointments and the roster shows. Its other half-hours
 * are free, and MIN-08 takes some of them on every device, so the roster's
 * counts are read from the page, never fixed numbers.
 */

/** A Governor ID no other test uses (tests run side by side on one server). */
const governorId = () => String(60_000_000 + Math.floor(Math.random() * 30_000_000));

async function open(page: Page) {
  await page.goto(at("en", "/kvk/ministry"));
  await unlock(page, SEED_PASSWORDS.plan);
  await expect(page.locator('[data-tour="ministry-round"]')).toBeVisible();
}

const dayCard = (page: Page, index: number) => page.locator('[data-tour="ministry-day"]').nth(index);
/** The picker's 48 half-hour buttons of a day card, in day order: `nth(21)` is 10:30–11:00 UTC whatever clock the picker shows. */
const slotButtons = (page: Page, index: number) => dayCard(page, index).locator('[data-tour="ministry-slots"] button[data-slot]');
/** The number a picked button carries: its place in the player's order of preference. */
const rankOf = (page: Page, index: number, slot: number) => slotButtons(page, index).nth(slot).locator("[data-rank]");

/** Fills the account and the construction day (the first card) and sends the form. */
async function signUp(page: Page, id: string, name: string) {
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(id);
  await page.getByLabel(t("retro.name")).fill(name);
  await page.getByLabel(t("retro.alliance")).selectOption({ index: 1 });
  await dayCard(page, 0).getByRole("switch").click();
  await dayCard(page, 0).getByLabel(t("prep.item.truegold"), { exact: true }).fill("1200");
  // 10:30–11:00 UTC first (the time wanted most), then 04:00–04:30.
  await slotButtons(page, 0).nth(21).click();
  await slotButtons(page, 0).nth(8).click();
  await page.getByRole("button", { name: t("ministry.submit"), exact: true }).click();
}

test("MIN-01 a player signs up for a buff day behind the battle plan's password, and the device keeps the sign-up", async ({ page }) => {
  await page.goto(at("en", "/kvk/ministry"));
  // Locked: the password card and nothing of the round.
  await expect(page.getByLabel(t("kvk.password"))).toBeVisible();
  await expect(page.locator('[data-tour="ministry-round"]')).toHaveCount(0);
  await unlock(page, SEED_PASSWORDS.plan);
  // The round's three buff days, each with its own card.
  const round = page.locator('[data-tour="ministry-round"]');
  for (const buff of ["construction", "research", "training"] as const) await expect(round).toContainText(t(`prep.council.${buff}`));
  await expect(page.locator('[data-tour="ministry-day"]')).toHaveCount(3);

  const id = governorId();
  await signUp(page, id, "Mina the Tester");
  const mine = page.locator('[data-tour="ministry-mine"]');
  await expect(mine).toContainText("Mina the Tester");
  await expect(mine).toContainText(id);
  // Two half-hours, shown as their UTC times.
  await expect(mine).toContainText("04:00–04:30, 10:30–11:00 UTC");
  // A tile per buff day taken, with the day and, until its sign-ups close, where the appointment will show.
  await expect(mine).toContainText(t("ministry.mine.times"));
  await expect(mine).toContainText(t("ministry.mine.pending"));
  await expect(mine.getByRole("status")).toBeVisible();
  await expectHealthyPage(page, "en");
  // The device remembers its sign-up; the form makes way for it.
  await page.reload();
  await expect(page.locator('[data-tour="ministry-mine"]')).toContainText("Mina the Tester");
  await expect(page.getByRole("button", { name: t("ministry.submit"), exact: true })).toHaveCount(0);
});

test("MIN-02 a day needs an amount and a time, and the message sits on that day", async ({ page }) => {
  await open(page);
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(governorId());
  await page.getByLabel(t("retro.name")).fill("Nobody yet");
  await page.getByLabel(t("retro.alliance")).selectOption({ index: 1 });
  const send = page.getByRole("button", { name: t("ministry.submit"), exact: true });
  // No day at all.
  await send.click();
  await expect(page.getByText(t("ministry.error.sections"))).toBeVisible();
  // A day with neither an amount nor a time.
  await dayCard(page, 1).getByRole("switch").click();
  await send.click();
  await expect(dayCard(page, 1).getByText(t("ministry.error.noSlots"))).toBeVisible();
  await slotButtons(page, 1).first().click();
  await send.click();
  await expect(dayCard(page, 1).getByText(t("ministry.error.noAmount"))).toBeVisible();
  await expect(page.locator('[data-tour="ministry-mine"]')).toHaveCount(0);
  await expectHealthyPage(page, "en");
});

test("MIN-03 the device that signed up changes and withdraws its entry; another device can't take the Governor ID", async ({ page, otherDevice }) => {
  await open(page);
  const id = governorId();
  await signUp(page, id, "Owner of the entry");
  const mine = page.locator('[data-tour="ministry-mine"]');
  await expect(mine).toContainText("Owner of the entry");

  // Another browser with the password can't sign the same Governor ID up again.
  const other = await otherDevice();
  await open(other);
  await signUp(other, id, "Someone else");
  await expect(other.getByText(t("ministry.error.taken"))).toBeVisible();
  await expect(other.locator('[data-tour="ministry-mine"]')).toHaveCount(0);

  // Change: the form opens with what was saved, in the order it was tapped; one more half-hour is added.
  await mine.getByRole("button", { name: t("ministry.mine.edit") }).click();
  await expect(dayCard(page, 0).getByLabel(t("prep.item.truegold"), { exact: true })).toHaveValue("1200");
  await expect(slotButtons(page, 0).nth(21)).toHaveAttribute("aria-pressed", "true");
  await expect(rankOf(page, 0, 21)).toHaveText("1");
  await expect(rankOf(page, 0, 8)).toHaveText("2");
  await slotButtons(page, 0).nth(44).click();
  await expect(rankOf(page, 0, 44)).toHaveText("3");
  await page.getByRole("button", { name: t("ministry.save") }).click();
  await expect(mine).toContainText("04:00–04:30, 10:30–11:00, 22:00–22:30 UTC");

  // Withdraw takes two taps.
  const withdraw = mine.getByRole("button", { name: t("ministry.mine.withdraw"), exact: true });
  await withdraw.click();
  await mine.getByRole("button", { name: t("ministry.mine.withdraw.confirm") }).click();
  await expect(page.locator('[data-tour="ministry-mine"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: t("ministry.submit"), exact: true })).toBeVisible();
});

test("MIN-06 after a day's deadline its roster shows: every player in a time they picked, free times marked, found by name or Governor ID", async ({ page }) => {
  await open(page);
  const roster = page.locator('[data-tour="ministry-roster"]');
  await expect(roster).toContainText(t("prep.council.training"));
  // A table from 00:00 to 24:00 UTC: every half-hour with its start and end, its player or "Free".
  const rows = roster.locator("tbody tr");
  await expect(rows).toHaveCount(48);
  await expect(rows.first()).toContainText("00:00–00:30");
  await expect(rows.last()).toContainText("23:30–24:00");
  // Six demo players (and whoever took a free time since, MIN-08): the count above the table is the table's own.
  const free = await rows.filter({ hasText: t("ministry.roster.free") }).count();
  expect(free).toBeLessThanOrEqual(42);
  expect(free).toBeGreaterThan(30);
  await expect(roster).toContainText(t("ministry.roster.filled").replace("{filled}", String(48 - free)).replace("{total}", "48"));
  // The free ones can still be taken in the form on the page.
  await expect(roster.getByText(t("ministry.roster.freeNote.take"))).toBeVisible();
  // The visitor's own time has a column of its own, named.
  await expect(roster.getByRole("columnheader", { name: t("ministry.roster.col.utc") })).toBeVisible();
  // On a narrow table with AM and PM times (a twelve-hour phone) it stands under the UTC time instead, with the same name.
  const localColumn = roster.getByRole("columnheader", { name: t("ministry.roster.col.local") });
  if (await localColumn.isVisible()) await expect(localColumn).toBeVisible();
  else await expect(rows.first()).toContainText(t("ministry.roster.col.local"));
  // The highest score has the first of her own times (12:00–20:00 UTC).
  await expect(rows.filter({ hasText: "Aurelia" })).toContainText("12:00–12:30");
  // Everyone sits inside the times they picked: Eun-ji picked 04:00–10:00.
  const eunji = await rows.filter({ hasText: "Eun-ji" }).innerText();
  expect(Number(eunji.slice(0, 2))).toBeGreaterThanOrEqual(4);
  expect(Number(eunji.slice(0, 2))).toBeLessThan(10);

  // By name: only the match stays.
  const find = roster.getByLabel(t("ministry.roster.find"));
  await hydrated(find);
  await find.fill("bor");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("[NAM] Borin");
  // By Governor ID (the roster itself carries none): looked up on the server.
  await find.fill("40000006");
  await find.press("Enter");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("Farid");
  await find.fill("nobody-of-that-name");
  await expect(roster.getByText(t("ministry.roster.find.none"))).toBeVisible();
  // The free times alone.
  await find.fill("");
  await roster.getByRole("button", { name: t("ministry.roster.onlyFree") }).click();
  await expect(rows).toHaveCount(free);
  await expectHealthyPage(page, "en");
});

test("MIN-08 after a day's deadline a player takes one of its free appointments: the first free half-hour among the times tapped, theirs and on the roster at once", async ({ page }) => {
  await open(page);
  // The training day (the third card) is past its deadline: no sign-ups, but its free appointments are offered.
  const card = dayCard(page, 2);
  await expect(card.getByText(t("ministry.deadline.passed"))).toBeVisible();
  await expect(card.locator('[data-tour="ministry-late"]')).toHaveText(t("ministry.late.note"));

  const id = governorId();
  const name = `Late ${id}`;
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(id);
  await page.getByLabel(t("retro.name")).fill(name);
  await page.getByLabel(t("retro.alliance")).selectOption({ index: 1 });
  await card.getByRole("switch").click();
  await card.locator('input[name="training.days"]').fill("12");
  // One button per appointment: Aurelia holds 12:00–12:30, so that one can't be picked; the half-hour after it can.
  const noon = slotButtons(page, 2).nth(24);
  await expect(noon).toHaveAttribute("data-free", "0");
  await expect(noon).toBeDisabled();
  await expect(slotButtons(page, 2).nth(25)).toHaveAttribute("data-free", "1");
  await expect(slotButtons(page, 2).nth(25)).toBeEnabled();
  // After the deadline there is no "All day": a time is picked on purpose.
  await expect(card.getByRole("button", { name: t("ministry.slots.all") })).toHaveCount(0);
  await expect(card.getByText(t("ministry.late.hint"))).toBeVisible();
  // 14:00–16:00 has nobody (the tests on the other devices take theirs here too, so which half-hour it is depends on who was first).
  // A half-hour another device's test has taken by now is struck out here; the others are tapped.
  for (const slot of [28, 29, 30, 31]) {
    const button = slotButtons(page, 2).nth(slot);
    if (await button.isEnabled()) await button.click();
  }
  // It can't be given back here, so a popup asks first: Cancel saves nothing, Yes takes the time.
  const send = page.getByRole("button", { name: t("ministry.submit"), exact: true });
  await send.click();
  const popup = page.getByRole("dialog", { name: t("ministry.late.confirm.title") });
  await expect(popup).toContainText(t("ministry.late.confirm"));
  await popup.getByRole("button", { name: t("ministry.cancel") }).click();
  await expect(popup).toBeHidden();
  await expect(page.locator('[data-tour="ministry-mine"]')).toHaveCount(0);
  await send.click();
  await popup.getByRole("button", { name: t("ministry.late.confirm.yes") }).click();

  // The appointment is theirs at once: a half-hour inside the time picked, with the note to tell a moderator.
  const mine = page.locator('[data-tour="ministry-mine"]');
  await expect(mine).toContainText(name);
  const appointment = mine.locator("[data-appointment]");
  await expect(appointment).toHaveCount(1);
  const slot = Number(await appointment.getAttribute("data-appointment"));
  expect(slot).toBeGreaterThanOrEqual(28);
  expect(slot).toBeLessThan(32);
  await expect(appointment).toContainText(t("ministry.mine.late"));
  await expect(mine.getByRole("status")).toHaveText(t("ministry.saved.late").replace("{name}", name));
  await expectHealthyPage(page, "en");

  // The roster on the page has it at once, in that half-hour, and finds the player by name.
  const rows = page.locator('[data-tour="ministry-roster"] tbody tr');
  await expect(rows.nth(slot)).toContainText(name);
  const find = page.locator('[data-tour="ministry-roster"]').getByLabel(t("ministry.roster.find"));
  await find.fill(name);
  await expect(rows).toHaveCount(1);
  await find.fill("");
  // Everyone else sees it too (a fresh load); the account can't take a second one on the day.
  await page.reload();
  await expect(rows.nth(slot)).toContainText(name);
  await expect(rows.filter({ hasText: name })).toHaveCount(1);
  const again = page.locator('[data-tour="ministry-mine"]');
  await hydrated(again.getByRole("button", { name: t("ministry.mine.edit") }));
  await again.getByRole("button", { name: t("ministry.mine.edit") }).click();
  await expect(dayCard(page, 2).locator('[data-tour="ministry-late"]')).toHaveCount(0);
  await expect(dayCard(page, 2).getByText(t("ministry.closedDay"))).toBeVisible();
});

test("MIN-13 the order of tapping is the order of preference: numbered on the buttons, changed with the arrows, kept by the sign-up", async ({ page }) => {
  await open(page);
  const id = governorId();
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(id);
  await page.getByLabel(t("retro.name")).fill("Picky Player");
  await page.getByLabel(t("retro.alliance")).selectOption({ index: 1 });
  const card = dayCard(page, 0);
  await card.getByRole("switch").click();
  await card.getByLabel(t("prep.item.truegold"), { exact: true }).fill("900");
  const picker = card.locator('[data-tour="ministry-slots"]');
  // The rule stands above the buttons, with how many times are picked so far.
  const rule = picker.locator('[data-tour="ministry-slots-rule"]');
  await expect(rule).toContainText(t("ministry.slots.hint"));
  await expect(rule).toContainText(t("ministry.slots.picked").replace("{n}", "0"));
  // No order list before there is an order.
  const order = picker.locator('[data-tour="ministry-slots-order"]');
  await expect(order).toHaveCount(0);

  for (const slot of [40, 12, 30]) await slotButtons(page, 0).nth(slot).click();
  await expect(rankOf(page, 0, 40)).toHaveText("1");
  await expect(rankOf(page, 0, 12)).toHaveText("2");
  await expect(rankOf(page, 0, 30)).toHaveText("3");
  await expect(rule).toContainText(t("ministry.slots.picked").replace("{n}", "3"));

  // The list is open by itself; the third time moves to the top with its arrow.
  await expect(order).toContainText(t("ministry.slots.order.hint"));
  const rows = order.locator("ol li");
  await expect(rows).toHaveCount(3);
  await rows.nth(2).getByRole("button", { name: t("ministry.slots.order.up") }).click();
  await rows.nth(1).getByRole("button", { name: t("ministry.slots.order.up") }).click();
  await expect(rankOf(page, 0, 30)).toHaveText("1");
  await expect(rankOf(page, 0, 40)).toHaveText("2");
  await expect(rankOf(page, 0, 12)).toHaveText("3");
  // Removing one closes the gap.
  await rows.nth(1).getByRole("button", { name: t("ministry.slots.order.remove") }).click();
  await expect(slotButtons(page, 0).nth(40)).toHaveAttribute("aria-pressed", "false");
  await expect(rankOf(page, 0, 12)).toHaveText("2");
  await expect(card.locator('input[type="hidden"][name="slots.1"]')).toHaveValue("30,12");

  // The picker opens on the visitor's own clock, written the way the device writes times; UTC is one tap away and 24-hour.
  const twelveHours = await page.evaluate(() => new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 === true);
  const label = slotButtons(page, 0).nth(30);
  if (twelveHours) await expect(label).toContainText(/AM|PM/);
  else await expect(label).toContainText(/^\d\d:\d\d–\d\d:\d\d$/);
  await picker.getByRole("button", { name: t("ministry.slots.utc"), exact: true }).click();
  await expect(label).toHaveText(/15:00–15:30/);
  await expect(picker.locator('[data-clock="utc"]')).toContainText("UTC");
  await expect(rows.first()).toContainText("15:00–15:30 UTC");

  // The sign-up keeps the order: the change form opens with it.
  await page.getByRole("button", { name: t("ministry.submit"), exact: true }).click();
  const mine = page.locator('[data-tour="ministry-mine"]');
  await expect(mine).toContainText("06:00–06:30, 15:00–15:30 UTC");
  // Under the UTC times, the same times on the player's own clock, as the picker showed them.
  await expect(mine.locator("[data-local-times]")).toContainText(t("ministry.slots.local"));
  await expect(mine.locator("[data-local-times]")).toContainText(/\d{1,2}:\d{2}/);
  await mine.getByRole("button", { name: t("ministry.mine.edit") }).click();
  await expect(rankOf(page, 0, 30)).toHaveText("1");
  await expect(rankOf(page, 0, 12)).toHaveText("2");
  await expectHealthyPage(page, "en");
});

/** Signs an account up for the research day (the second card) with the given Truegold Dust and half-hours. */
async function signUpForResearch(page: Page, name: string, dust: string, slots: number[]) {
  const idField = page.getByLabel(t("retro.governorId"));
  await hydrated(idField);
  await idField.fill(governorId());
  await page.getByLabel(t("retro.name")).fill(name);
  await page.getByLabel(t("retro.alliance")).selectOption({ index: 1 });
  await dayCard(page, 1).getByRole("switch").click();
  await dayCard(page, 1).getByLabel(t("prep.item.tgDust"), { exact: true }).fill(dust);
  for (const slot of slots) await slotButtons(page, 1).nth(slot).click();
  await page.getByRole("button", { name: t("ministry.submit"), exact: true }).click();
}

test("MIN-16 while a day takes sign-ups, a player's entry says when more times would help, and nothing else about where it stands", async ({ page, otherDevice }, testInfo) => {
  // A half-hour of the research day nobody else's test picks alone, one per device (they share the server).
  const slot = 4 + ["desktop-chromium", "phone-chromium", "phone-webkit"].indexOf(testInfo.project.name);
  await open(page);
  await signUpForResearch(page, "Brings a lot", "900000", [slot]);
  // An entry that would get one of its times is told nothing: no promise a later sign-up could break.
  const strongCard = page.locator('[data-tour="ministry-mine"]');
  await expect(strongCard).toContainText(t("ministry.mine.pending"));
  await expect(strongCard.locator("[data-standing]")).toHaveCount(0);
  await expectHealthyPage(page, "en");

  // A second player with less, and only the same half-hour: it would go to the other player.
  const other = await otherDevice();
  await open(other);
  await signUpForResearch(other, "Brings a little", "1", [slot]);
  const weakCard = other.locator('[data-tour="ministry-mine"]');
  const weak = weakCard.locator("[data-standing]");
  await expect(weak).toHaveAttribute("data-standing", "moreTimes");
  await expect(weak).toContainText(t("ministry.standing.title"));
  await expect(weak).toContainText(t("ministry.standing.moreTimes").replace("{button}", t("ministry.mine.edit")));
  // Always with the line that this is how it looks now, not the result.
  await expect(weak).toContainText(t("ministry.standing.note"));
  // Nothing about the other player: no name, no score.
  await expect(weakCard).not.toContainText("Brings a lot");
  await expectHealthyPage(other, "en");

  // One more time picked, and the note is gone.
  await weakCard.getByRole("button", { name: t("ministry.mine.edit") }).click();
  await slotButtons(other, 1).nth(slot + 16).click();
  await other.getByRole("button", { name: t("ministry.save") }).click();
  await expect(weakCard).toContainText(t("ministry.mine.pending"));
  await expect(weak).toHaveCount(0);
});
