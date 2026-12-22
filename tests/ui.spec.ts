import { test, expect } from "@playwright/test";

test('iPhone Home Screen opens the full site with sign-in and Mate+', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const site = 'http://127.0.0.1:9002';
  const manifest = await (await page.request.get(`${site}/manifest.webmanifest`)).json();
  expect(manifest).toMatchObject({ start_url: '/', scope: '/', display: 'standalone', name: 'TechMate' });
  await page.goto(site + manifest.start_url);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png');
  await expect(page.locator('header a[href="/mateplus"]:visible')).toBeVisible();
  await expect(page.locator('header a[href="/login"]:visible')).toBeVisible();
});

test.describe("TechMate mobile WebView", () => {
  test.use({ userAgent: "Mozilla/5.0 (Android) TechMateApp/1.1", viewport: { width: 390, height: 844 } });

  test("opens account forms and the Mate+ catalog from the home screen", async ({ page }) => {
    const root = "http://127.0.0.1:9002";
    await page.goto(root);
    const nav = page.locator('header nav').filter({ has: page.locator('a[href="/login"]') });
    await expect(nav.locator('a[href="/register"]')).toBeVisible();
    await nav.locator('a[href="/login"]').click();
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible();
    await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
    await page.goBack();
    await nav.locator('a[href="/mateplus"]').click();
    await expect(page).toHaveURL(`${root}/mateplus`);
    await expect(page.locator('main h1').first()).toBeVisible();
  });
});

test("checkout and scheduled work require authorization before any writes", async ({request})=>{
  const api="http://127.0.0.1:9002/api";
  for (const action of ["create-order","capture-order"]) {
    const response=await request.post(`${api}/paypal/${action}`,{data:{}});
    expect(response.status()).toBe(401);
  }
  const cron=`${api}/cron/check-subscriptions`;
  expect((await request.get(cron)).status()).toBe(401);
  expect((await request.post(cron)).status()).toBe(403);
});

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
