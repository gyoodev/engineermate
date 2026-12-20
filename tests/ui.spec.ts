import { test, expect } from "@playwright/test";
test("mobile search, calculator, saved results", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("http://127.0.0.1:9002");
  await page.waitForSelector("html[data-search-ready]");
  await page.getByRole("button", { name: /Find a tool/ }).click();
  await page.getByPlaceholder("Search pages and tools").fill("PT100");
  await page.getByRole("button", { name: "PT100 / PT1000" }).click();
  await expect(page.locator("output")).toContainText("138.5055");
  await page.getByRole("button", { name: "Save on device" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove" })).toBeVisible();
});
