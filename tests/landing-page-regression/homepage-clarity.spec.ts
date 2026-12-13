import { test, expect } from '@playwright/test';

test('homepage explains the three stays without document overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Secluded Victorian home in the heart of Kendal');
  const comparison = page.getByRole('list', { name: 'Ways to stay by party size' });
  await expect(comparison.getByRole('link', { name: 'Olrig Bank Max', exact: true })).toBeVisible();
  await expect(comparison).toContainText('giving 6 bedrooms and 3 bathrooms');
  await expect(comparison.locator(':scope > li')).toHaveCount(3);
  await expect(comparison.locator('h3')).toHaveText(['Up to 8 guests — Olrig Bank', 'Up to 12 guests — Olrig Bank Max', 'Up to 4 guests — Cottage at Olrig Bank']);
  await expect(comparison.locator('li').first()).toContainText('Available throughout the year.');
  await expect(page.locator('.ways-to-stay__availability')).toHaveText('Olrig Bank Max and the Cottage are generally available only when the property owners are away from Kendal.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('mobile availability expands, keeps values and restores keyboard focus', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1440) >= 700, 'Mobile sheets only');
  await page.goto('/');
  const disclosure = page.locator('.home-availability');
  const trigger = disclosure.locator('[data-compact-date-trigger]');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const state = await disclosure.locator('form').evaluate((form: HTMLFormElement) => [...new FormData(form).entries()]);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  expect(await disclosure.locator('form').evaluate((form: HTMLFormElement) => [...new FormData(form).entries()])).toEqual(state);
});

for (const outcome of ['available', 'unavailable', 'error'] as const) {
  test(`availability panel shows the ${outcome} outcome`, async ({ page }) => {
    await page.route('**/api/availability/**', route => route.fulfill(outcome === 'error'
      ? { status: 503, json: { error: 'Availability fixture offline' } }
      : { json: { blocks: outcome === 'unavailable' ? [{ startsOn: '2030-06-01', endsOn: '2030-06-08' }] : [] } }));
    await page.route('**/api/quote/**', route => route.fulfill({ json: { pricingAvailable: true, eligible: true, guestTotalPence: 140000, currency: 'GBP', nights: 4, plan: { id: 'fixture', version: 1 }, lines: [] } }));
    await page.route('**/api/provisional-bookings/**', route => route.abort());
    const arrival = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const departure = new Date(Date.now() + 34 * 86400000).toISOString().slice(0, 10);
    await page.goto(`/?propertyId=main-house&arrival=${arrival}&departure=${departure}&adults=6`);
    const disclosure = page.locator('.home-availability');
    if (outcome === 'available') {
      await expect(disclosure.getByRole('button', { name: 'Book', exact: true })).toBeVisible();
    } else {
      await expect(disclosure).toContainText(outcome === 'unavailable' ? 'Those dates are unavailable' : 'Availability fixture offline');
    }
  });
}
