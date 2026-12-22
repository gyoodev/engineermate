import { test, expect } from '@playwright/test';

test('offline catalog, language persistence and Ohm’s law', async ({ page }) => {
  const origin = 'http://127.0.0.1:4612';
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    errors.push(route.request().url());
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin);
  const links = page.locator('.catalog a');
  await expect(links).toHaveCount(16);
  await page.locator('header select').selectOption('bg');
  await page.reload();
  await expect(page.locator('h2').first()).toHaveText('Електрически калкулатори');
  for (const hash of await links.evaluateAll(nodes => nodes.map(n => n.getAttribute('href')))) {
    await page.locator(`a[href="${hash}"]`).click();
    await expect(page.locator('main h1').first()).toBeVisible();
    if (hash === '#ohmsLaw') {
      await page.locator('input').nth(0).fill('2');
      await page.locator('input').nth(1).fill('6');
      await page.locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
      await expect(page.getByText('12.000 V').first()).toBeVisible();
    }
    await page.locator('header a').click();
    await expect(links).toHaveCount(16);
  }
  expect(errors).toEqual([]);
});
