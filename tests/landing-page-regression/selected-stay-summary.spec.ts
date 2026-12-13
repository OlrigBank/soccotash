import { expect, test } from '@playwright/test';

const stays = [
  ['cottage', 'cottage', 'Up to 4 guests', '2 bedrooms', '1 bathroom'],
  ['olrig-bank', 'main-house', 'Up to 8 guests', '4 bedrooms', '2 bathrooms'],
  ['event', 'whole-property', 'Up to 12 guests', '6 bedrooms', '3 bathrooms'],
] as const;

test('selected stay parameters follow each listing and bespoke has no invented room counts', async ({ page }) => {
  for (const [slug, , guests, bedrooms, bathrooms] of stays) {
    await page.goto(`/listings/${slug}/`);
    const summary = page.locator('[data-stay-parameters]');
    await expect(summary).toBeVisible();
    await expect(summary.locator('[data-stay-guests]')).toHaveText(guests);
    await expect(summary.locator('[data-stay-bedrooms]')).toHaveText(bedrooms);
    await expect(summary.locator('[data-stay-bathrooms]')).toHaveText(bathrooms);
    await expect(summary.locator('[data-stay-base-price]')).toHaveText(/Ask for price|£.*\/night base price/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
  await page.goto('/listings/bespoke/');
  await expect(page.locator('[data-stay-parameters]')).toBeHidden();
  await expect(page.locator('[data-stay-bespoke]')).toHaveText('Arrangement to be agreed · Price on request');
});

test('Total stays above Book at every width, including after quote invalidation', async ({ page }) => {
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.route('**/api/quote/**', route => route.fulfill({ json: { pricingAvailable: true, eligible: true, guestTotalPence: 123400, currency: 'GBP', nights: 4, lines: [] } }));
  await page.goto('/listings/cottage/?arrival=2030-06-10&departure=2030-06-14&adults=2');
  const book = page.locator('[data-compact-booking-submit]');
  const total = page.locator('[data-compact-quick-total]');
  await expect(book).toHaveText('Book');
  await expect(total).toContainText('£1,234');
  const layout = await page.locator('[data-compact-booking-form]').evaluate(form => {
    const action = form.querySelector('[data-compact-booking-submit]')!;
    const total = form.querySelector('[data-compact-quick-total]')!;
    const stay = form.querySelector('[data-compact-quick-stay]')!;
    return { datesBottom: form.querySelector('.compact-booking-date-picker')!.getBoundingClientRect().bottom, guestsBottom: form.querySelector('[data-compact-guests]')!.getBoundingClientRect().bottom, totalBottom: total.getBoundingClientRect().bottom, before: Boolean(action.compareDocumentPosition(total) & Node.DOCUMENT_POSITION_FOLLOWING), actionTop: action.getBoundingClientRect().top, stayTop: stay.getBoundingClientRect().top, totalTop: total.getBoundingClientRect().top };
  });
  expect(layout.before).toBe(false);
  expect(Math.abs(layout.datesBottom - layout.totalBottom)).toBeLessThan(2);
  expect(Math.abs(layout.guestsBottom - layout.totalBottom)).toBeLessThan(2);
  expect(layout.totalTop).toBeLessThan(layout.stayTop);
  expect(layout.actionTop).toBeGreaterThan(layout.totalTop);
  await page.locator('[data-compact-guests] summary').click();
  await page.getByRole('button', { name: 'Add children' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(total).toBeVisible();
  await expect(total.locator('[data-compact-quick-total-value]')).toHaveText('£0');
  await expect(book).not.toHaveText('Book');
});

test('booking-page selection changes and reloads keep the correct parameters', async ({ page }) => {
  await page.goto('/book/?propertyId=cottage');
  const select = page.locator('select[name="propertyId"]');
  await expect(page.locator('[data-stay-bedrooms]')).toHaveText('2 bedrooms');
  await select.selectOption('whole-property');
  await expect(page.locator('[data-stay-bedrooms]')).toHaveText('6 bedrooms');
  await expect(page.locator('[data-stay-guests]')).toHaveText('Up to 12 guests');
  await select.selectOption('bespoke-arrangement');
  await expect(page.locator('[data-stay-parameters]')).toBeHidden();
  await expect(page.locator('[data-stay-bespoke]')).toBeVisible();
  await page.goto('/listings/cottage/');
  await page.reload();
  await expect(page.locator('[data-stay-bedrooms]')).toHaveText('2 bedrooms');
});

test('static listing summaries refresh published base prices independently of the quote total', async ({ page }) => {
  await page.route('**/api/stay-base-prices/', route => route.fulfill({ json: { cottage: '£200', 'main-house': '£395', 'whole-property': '£595' } }));
  await page.goto('/listings/event/');
  await expect(page.locator('[data-stay-base-price]')).toHaveText('£595/night base price');
  await expect(page.locator('[data-compact-quick-total]')).toBeVisible();
  await expect(page.locator('[data-compact-quick-total]').locator('[data-compact-quick-total-value]')).toHaveText('£0');
  await page.goto('/listings/cottage/');
  await expect(page.locator('[data-stay-base-price]')).toHaveText('£200/night base price');
});
