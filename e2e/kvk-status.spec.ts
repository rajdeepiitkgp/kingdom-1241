// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { at, expectHealthyPage, hydrated, t } from "./support/site";
import type { Page } from "@playwright/test";
import { SEED_SETTINGS } from "@/content/seed/settings";
import type { UiKey } from "@/content/seed/ui-strings";
import { expect, test } from "./support/test";

// The test server shows a made-up record (KVK_RECORD_STORE=memory): KvKs #4 to #8, #8 the newest with prep points and
// a snapshot of both kingdoms, a prep ranking and three of its ten neighbours; #7 has neither points nor a snapshot.
/** The kingdom of the seed settings, whose neighbours the made-up record lists. */
const KINGDOM = SEED_SETTINGS.kingdomNumber;
const part = (name: string) => `[data-tour="record-${name}"]`;

/** Opens one of the page's tabs. */
async function openTab(page: Page, key: UiKey) {
  const tab = page.getByRole("tab", { name: t(key) });
  await hydrated(tab);
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}

test("REC-01 the status page shows the newest KvK, both kingdoms and the history, and each KvK opens its own page", async ({ page }) => {
  await page.goto(at("en", "/kvk/status"));
  await expect(page.getByRole("heading", { level: 1, name: t("record.title") })).toBeVisible();
  const match = page.locator(part("match"));
  await expect(match.getByRole("heading", { name: t("record.match", "en", { number: 8 }) })).toBeVisible();
  await expect(match).toContainText("#9901");
  // What was decided: the prep phase won, the castle battle lost.
  await expect(match.getByText(t("record.won"), { exact: true })).toBeVisible();
  await expect(match.getByText(t("record.lost"), { exact: true })).toBeVisible();
  await expect(page.locator(part("compare"))).toContainText(t("record.figure.power"));
  // The radar: six numbered lines, the stronger kingdom at 100 on each.
  const radar = page.locator(part("radar"));
  await expect(radar.locator("ol li")).toHaveCount(6);
  await expect(radar.locator("ol li").first()).toContainText(t("record.figure.gearPower"));
  await expect(radar.locator("ol li").nth(1)).toContainText("100");
  // Our strongest and theirs, side by side.
  const strongest = page.locator(part("strongest"));
  await expect(strongest).toContainText("Demo Falcon");
  await expect(strongest).toContainText("Demo Ironhand");
  // The history is a tab of its own; the overview's parts leave the screen with it.
  const rows = page.locator(part("row"));
  await expect(rows.first()).toBeHidden();
  await openTab(page, "record.history.title");
  await expect(rows).toHaveCount(5);
  await expect(match).toBeHidden();
  await expect(page).toHaveURL(/#history$/u);
  await expectHealthyPage(page, "en");

  // A KvK of the history opens its page; "All KvKs" leads back.
  await rows.filter({ hasText: "#9903" }).click();
  await expect(page).toHaveURL(at("en", "/kvk/status/6"));
  await expect(page.getByRole("heading", { level: 1, name: t("record.match", "en", { number: 6 }) })).toBeVisible();
  // The page before fades out while this one fades in, so for a moment both are there: the part is found by its kingdom.
  await expect(page.locator(part("compare")).filter({ hasText: "#9903" })).toBeVisible();
  await expectHealthyPage(page, "en");
  await page.getByRole("link", { name: t("record.back") }).click();
  await expect(page).toHaveURL(at("en", "/kvk/status"));
  await expect(page.locator(part("match")).filter({ hasText: "#9901" })).toBeVisible();
});

test("REC-02 prep points show for a KvK that has them, and a KvK without a snapshot says so", async ({ page }) => {
  await page.goto(at("en", "/kvk/status/8"));
  const points = page.locator(part("points"));
  await expect(points.getByRole("heading", { name: t("record.points.title") })).toBeVisible();
  // Five days, each with its status; this prep phase is over.
  await expect(points.getByText(t("record.points.ended"), { exact: true })).toHaveCount(5);
  await expect(points.getByText(t("record.points.liveNote"))).toHaveCount(0);

  await page.goto(at("en", "/kvk/status/7"));
  await expect(page.locator(part("match"))).toContainText("#9902");
  await expect(page.locator(part("points"))).toHaveCount(0);
  await expect(page.locator(part("compare"))).toHaveCount(0);
  await expect(page.getByText(t("record.noDetails"))).toBeVisible();
  await expectHealthyPage(page, "en");
});

test("REC-08 the prep ranking is a tab where the site has one: both kingdoms in one list, or one kingdom alone", async ({ page }) => {
  await page.goto(at("en", "/kvk/status"));
  await openTab(page, "record.tab.ranking");
  const ranking = page.locator(part("ranking"));
  const players = ranking.locator("ol").first().locator("li");
  await expect(players).toHaveCount(6);
  await expect(players.first()).toContainText("Demo Falcon");
  await expect(players.nth(1)).toContainText("Demo Ironhand");
  // One kingdom alone: its players keep their place over both kingdoms.
  const theirs = ranking.getByRole("button", { name: "#9901" });
  await theirs.click();
  await expect(theirs).toHaveAttribute("aria-pressed", "true");
  await expect(players).toHaveCount(3);
  await expect(players.first()).toContainText("Demo Ironhand");
  await expect(players.first()).toContainText("2");
  await expectHealthyPage(page, "en");

  // The tab's address opens it, on a KvK's own page too; a KvK without a ranking or a recap has no tabs at all.
  await page.goto(at("en", "/kvk/status/8") + "#ranking");
  await expect(page.locator(part("ranking"))).toBeVisible();
  await page.goto(at("en", "/kvk/status/4"));
  await expect(page.locator(part("match"))).toBeVisible();
  await expect(page.getByRole("tablist")).toHaveCount(0);
});

test("REC-09 the neighbouring kingdoms are a tab: each with its record and its latest KvK, and the KvK we met it in", async ({ page }) => {
  await page.goto(at("en", "/kvk/status"));
  await openTab(page, "record.tab.rivals");
  const neighbours = page.locator(part("rivals")).locator("li");
  // Three of the ten were read so far, one of them never played a KvK: only kingdoms with a KvK are listed, lowest number first.
  await expect(neighbours).toHaveCount(2);
  await expect(neighbours.first()).toContainText(`#${KINGDOM - 2}`);
  await expect(neighbours.first()).toContainText(t("record.rivals.last"));
  await expect(neighbours.first().getByRole("link")).toHaveCount(0);
  await expectHealthyPage(page, "en");
  // A neighbour we met links to that KvK's page.
  await expect(neighbours.nth(1)).toContainText(`#${KINGDOM + 3}`);
  await neighbours.nth(1).getByRole("link", { name: t("record.match", "en", { number: 4 }) }).click();
  await expect(page).toHaveURL(at("en", "/kvk/status/4"));
});

test("REC-13 a KvK with a season recap shows it on a tab, a card per heading, with its source", async ({ page }) => {
  // The overview shows the newest published recap.
  await page.goto(at("en", "/kvk/status"));
  await openTab(page, "record.tab.recap");
  const recap = page.locator(part("recap"));
  await expect(recap.getByRole("heading", { level: 2 }).first()).toHaveText("Season recap (demo, KvK #8)");
  await expect(recap.locator(".card")).toHaveCount(5);
  await expect(recap.locator(".card").nth(1)).toContainText("The season in numbers");
  // A result cell is a chip with the word alone.
  await expect(recap.locator(".recap-won")).toHaveText("Won");
  await expect(recap.locator(".recap-lost")).toHaveText("Lost");
  await expect(recap.getByRole("link", { name: "example.com" })).toHaveAttribute("href", "https://example.com/season-recap");
  await expectHealthyPage(page, "en");
  // The line on top opens another season's recap, on that KvK's own page.
  await recap.getByRole("link", { name: t("record.match", "en", { number: 6 }) }).click();
  await expect(page).toHaveURL(at("en", "/kvk/status/6#recap"));
  await expect(page.locator(part("recap")).getByRole("heading", { level: 2 }).first()).toHaveText("Season recap (demo, KvK #6)");
  // Next keeps the page we came from in the document, hidden: only the one shown counts.
  await expect(page.locator(part("recap")).locator("[aria-current=page]").filter({ visible: true })).toHaveText(t("record.match", "en", { number: 6 }));
  // A KvK without a recap has no such tab.
  await page.goto(at("en", "/kvk/status/7"));
  await expect(page.locator(part("match"))).toBeVisible();
  await expect(page.getByRole("tab", { name: t("record.tab.recap") })).toHaveCount(0);
});

test.describe("a KvK that was never played", () => {
  test.use({ consoleAllow: [/status of 404/] });

  test("REC-03 an unknown KvK number shows the not-found page", async ({ page }) => {
    for (const number of ["99", "abc"]) {
      // The page streams behind Suspense, so the first visit of an address answers 200 with the not-found page in it
      // and only later ones 404: the page is what counts.
      await page.goto(at("en", `/kvk/status/${number}`));
      await expect(page.getByRole("heading", { level: 1, name: t("notFound.title") })).toBeVisible();
    }
  });
});
