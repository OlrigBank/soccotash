import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-19T12:00:00Z') });
});

test('Cottage calendar and real availability endpoint use published restrictions rather than the two-night fallback', async ({ page, request }) => {
  const response = await request.get('/api/availability/?property=cottage&from=2026-12-19&to=2027-02-02');
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.minimumNightsByArrival['2026-12-21']).toBe(3);
  expect(body.minimumNightsByArrival['2027-01-01']).toBe(4);
  expect(body.minimumNightsByArrival['2027-02-01']).toBe(3);
  expect(body).not.toHaveProperty('rules');
  const quoteInput = { propertyId: 'cottage', arrival: '2026-12-21', adults: 2, children: 0, infants: 0, pets: 0 };
  const twoNights = await (await request.post('/api/quote/', { data: { ...quoteInput, departure: '2026-12-23' } })).json();
  expect(twoNights.restrictions).toContain('Requires at least 3 nights.');
  const threeNights = await (await request.post('/api/quote/', { data: { ...quoteInput, departure: '2026-12-24' } })).json();
  expect(threeNights.restrictions).toEqual([]);
  await page.goto('/listings/cottage/');
  const panel = page.locator('[data-compact-booking-panel]');
  await panel.locator('[data-compact-date-trigger]').click();
  await expect(panel.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
  await expect(panel.locator('[data-compact-calendar-minimum]')).toContainText('depends on your arrival date');
  await panel.locator('[data-date="2026-12-21"]').click();
  await expect(panel.locator('[data-compact-calendar-minimum]')).toHaveText('3 nights minimum · earliest permitted departure 24 December 2026.');
  await expect(panel.locator('[name="departure"]')).toHaveAttribute('min', '2026-12-24');
  await panel.locator('[data-date="2026-12-23"]').focus();
  await expect(panel.locator('[data-compact-minimum-tooltip]')).toHaveText('3 nights minimum');
  await page.keyboard.press('Enter');
  await expect(panel.locator('[name="departure"]')).toHaveValue('');
  await panel.locator('[data-date="2026-12-24"]').click();
  await expect(panel.locator('[name="departure"]')).toHaveValue('2026-12-24');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('arrival-specific published rules refresh on arrival and month changes', async ({ page }) => {
  await page.goto('/listings/cottage/?arrival=2027-01-11');
  await page.locator('[data-compact-date-trigger]').click();
  await expect(page.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('[data-compact-calendar-minimum]')).toHaveText('4 nights minimum · earliest permitted departure 15 January 2027.');
  await expect(page.locator('[data-date="2027-01-14"]')).toHaveAttribute('aria-disabled', 'true');
  await page.locator('[data-date="2027-01-15"]').click();
  await page.locator('[data-compact-date-trigger]').click();
  await page.locator('[data-date="2027-02-01"]').click();
  await expect(page.locator('[data-compact-calendar-minimum]')).toHaveText('3 nights minimum · earliest permitted departure 4 February 2027.');
});

test('without a published plan the calendar uses the configured lower bound', async ({ request }) => {
  const body = await (await request.get('/api/availability/?property=main-house&from=2026-12-19&to=2026-12-22')).json();
  expect(body.minimumNightsByArrival['2026-12-21']).toBe(2);
});
