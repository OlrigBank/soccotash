import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!['localhost', '127.0.0.1'].includes(new URL(baseURL!).hostname), 'Local fixtures only');
  await page.clock.install({ time: new Date('2026-11-29T12:00:00Z') });
  await page.route('**/api/provisional-bookings/**', route => route.abort());
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.route('**/api/quote/**', route => route.fulfill({ json: { pricingAvailable: true, eligible: true, guestTotalPence: 123400, currency: 'GBP', nights: 4, lines: [] } }));
});

test('comparison precedes one in-flow booking form at every width', async ({ page }) => {
  await page.goto('/listings/');
  await expect(page).toHaveTitle('Ways to stay at Olrig Bank');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ways to stay at Olrig Bank');
  await expect(page.locator('.hero')).toContainText('three predefined ways');
  await expect(page.locator('.hero')).toContainText('request a bespoke stay');
  await expect(page.locator('.grid .card')).toHaveCount(4);
  const panel = page.locator('[data-compact-booking-panel]');
  await expect(panel).toHaveCount(1);
  await expect(panel.getByRole('heading')).toHaveText('Check availability');
  await expect(page.locator('[data-mobile-dock="true"]')).toHaveCount(0);
  const layout = await panel.evaluate(el => ({
    afterCards: el.getBoundingClientRect().top >= document.querySelector('.grid')!.getBoundingClientRect().bottom,
    position: getComputedStyle(el).position,
    overflow: document.documentElement.scrollWidth > innerWidth,
  }));
  expect(layout.afterCards).toBe(true);
  expect(layout.position).not.toBe('fixed');
  expect(layout.overflow).toBe(false);
  await panel.getByRole('button', { name: 'Check availability', exact: true }).click();
  expect(await panel.locator('[name="propertyId"]').evaluate((el: HTMLSelectElement) => el.validity.valueMissing)).toBe(true);
  await panel.getByLabel('Stay arrangement').selectOption('cottage');
  await panel.getByLabel('Arrival', { exact: true }).click();
  await panel.locator('[data-date="2026-12-10"]').click();
  await panel.locator('[data-date="2026-12-14"]').click();
  await panel.getByRole('heading').click();
  await panel.getByRole('button', { name: 'Check availability', exact: true }).click();
  const continuation = panel.getByRole('link', { name: 'Continue with request' });
  await expect(continuation).toBeVisible();
  await continuation.click();
  await expect(page).toHaveURL(/\/book\/\?.*propertyId=cottage/);
  await expect(page.locator('select[name="propertyId"]').first()).toHaveValue('cottage');
});

test('unavailable dates offer no booking continuation', async ({ page }) => {
  await page.goto('/listings/');
  const panel = page.locator('[data-compact-booking-panel]');
  await panel.getByLabel('Stay arrangement').selectOption('main-house');
  await panel.getByLabel('Arrival', { exact: true }).click();
  await panel.locator('[data-date="2026-12-10"]').click();
  await panel.locator('[data-date="2026-12-14"]').click();
  await panel.getByRole('heading').click();
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [{ startsOn: '2026-12-10', endsOn: '2026-12-14' }] } }));
  await panel.getByRole('button', { name: 'Check availability', exact: true }).click();
  await expect(panel.locator('[data-compact-booking-status]')).toContainText('unavailable');
  await expect(panel.getByRole('link', { name: 'Continue with request' })).toHaveCount(0);
});
