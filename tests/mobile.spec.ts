import { test, expect } from '@playwright/test';
import config from '../mobile/capacitor.config.json';

const origin = 'http://127.0.0.1:4612';
const production = 'https://engineermate.vercel.app/';

test('online launch opens the production site without forwarding launch parameters', async ({ page }) => {
  expect(config.server.allowNavigation).toEqual([new URL(production).hostname]);
  await page.route(production, route => route.fulfill({ contentType: 'text/html', body: 'TechMate' }));
  await page.goto(`${origin}/?url=https://example.com`, { waitUntil: 'commit' });
  await expect(page).toHaveURL(production);
});

test('offline launch stays local until the user retries', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { value: false }));
  await page.route(production, route => route.fulfill({ contentType: 'text/html', body: 'TechMate' }));
  await page.goto(origin, { waitUntil: 'commit' });
  await expect(page).toHaveURL(`${origin}/${config.server.errorPath}`);
  await page.getByRole('link', { name: 'Retry' }).click();
  await expect(page).toHaveURL(production);
});

test('offline catalog, language persistence and Ohm’s law', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    errors.push(route.request().url());
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/${config.server.errorPath}`);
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
