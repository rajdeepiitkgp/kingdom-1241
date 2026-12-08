// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { at, expectHealthyPage, t } from "./support/site";
import { expect, test } from "./support/test";

// The test server shows a made-up record (KVK_RECORD_STORE=memory): KvKs #4 to #8, #8 the newest with prep points and
// a snapshot of both kingdoms, #7 with neither.
const part = (name: string) => `[data-tour="record-${name}"]`;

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
  // Our strongest and theirs, side by side.
  const strongest = page.locator(part("strongest"));
  await expect(strongest).toContainText("Demo Falcon");
  await expect(strongest).toContainText("Demo Ironhand");
  const rows = page.locator(part("row"));
  await expect(rows).toHaveCount(5);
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
  await expect(page.locator(part("history"))).toBeVisible();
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
