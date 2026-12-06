import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!['localhost', '127.0.0.1'].includes(new URL(baseURL!).hostname), 'Local fixtures only');
  await page.route('**/api/provisional-bookings/**', route => route.abort());
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.route('**/api/quote/**', route => route.fulfill({ json: { pricingAvailable: true, eligible: true, guestTotalPence: 123400, currency: 'GBP', nights: 4, lines: [] } }));
});

const panel = '[data-compact-booking-panel]';
test('public pages share one responsive booking panel', async ({ page }) => {
  for (const path of ['/', '/listings/', '/listings/olrig-bank/', '/contact/', '/local-guide/', '/plaque/', '/welcome/']) {
    await page.goto(path);
    await expect(page.locator(panel)).toHaveCount(1);
    const layout = await page.locator('.quick-check-band').evaluate(el => ({ position: getComputedStyle(el).position, bottom: el.getBoundingClientRect().bottom, height: innerHeight, mobile: innerWidth < 700, overflow: document.documentElement.scrollWidth > innerWidth }));
    expect(layout.position).toBe(layout.mobile ? 'fixed' : 'relative');
    if (layout.mobile) expect(layout.bottom).toBeCloseTo(layout.height, 0);
    expect(layout.overflow).toBe(false);
  }
  await page.goto('/book/');
  await expect(page.locator('.quick-check-band')).toHaveCount(0);
});

test('untouched guests follow stay capacity; edited guests persist and remain invalid for Cottage', async ({ page }) => {
  await page.goto('/listings/olrig-bank/');
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('8');
  await page.goto('/contact/');
  await expect(page.locator(`${panel} [name="propertyId"]`).first()).toHaveValue('main-house');
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('8');
  await page.goto('/listings/cottage/');
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('4');
  await page.goto('/listings/olrig-bank/');
  await page.locator('[data-compact-guests] > summary').click();
  await page.locator('[data-compact-guest-adjust="adults"][data-direction="-1"]').click();
  await page.locator('[data-compact-guests-done]').click();
  await page.goto('/listings/cottage/');
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('7');
  await expect(page.locator('[data-compact-booking-status]')).toContainText('maximum of 4 guests');
  await page.reload();
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('7');
  await page.goBack();
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('7');
});

test('checked dates survive navigation and get a stay-specific result', async ({ page }) => {
  const arrival = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const departure = new Date(Date.now() + 34 * 86400000).toISOString().slice(0, 10);
  await page.goto(`/listings/olrig-bank/?arrival=${arrival}&departure=${departure}&adults=6&children=0&infants=0&pets=0`);
  await expect(page.locator('[data-compact-booking-submit]')).toHaveText('Book');
  await page.goto('/listings/cottage/');
  await expect(page.locator(`${panel} [name="arrival"]`)).toHaveValue(arrival);
  await expect(page.locator(`${panel} [name="adults"]`)).toHaveValue('6');
  await expect(page.locator('[data-compact-booking-status]')).toContainText('maximum of 4 guests');
  await expect(page.locator('[data-compact-booking-submit]')).not.toHaveText('Book');
  await page.goto('/contact/');
  await expect(page.locator(`${panel} [name="propertyId"]`).first()).toHaveValue('cottage');
  await expect(page.locator('[data-compact-booking-status]')).toContainText('maximum of 4 guests');
});
