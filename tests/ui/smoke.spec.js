// Playwright smoke test (requires: npm i -D @playwright/test)
import { test, expect } from "@playwright/test";

test("home renders", async ({ page }) => {
  await page.goto("file://" + process.cwd().replace(/\/g, "/") + "/index.html");
  await expect(page.locator("nav.tabs")).toBeVisible();
  await expect(page.locator("button[data-route='search']")).toBeVisible();
});

test("search view opens", async ({ page }) => {
  await page.goto("file://" + process.cwd().replace(/\/g, "/") + "/index.html#search");
  await expect(page.locator("#searchInput")).toBeVisible();
});
