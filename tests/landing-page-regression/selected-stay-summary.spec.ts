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
  await expect(total.locator('[data-compact-quick-total-value]')).toHaveText('—');
  await expect(book).not.toHaveText('Book');
});

test('booking-page selection changes and reloads keep the correct parameters', async ({ page }) => {
  await page.goto('/book/?propertyId=cottage');
  await expect(page.locator('[data-stay-bedrooms]')).toHaveText('2 bedrooms');
  await page.locator('[data-compact-stay-menu] summary').click();
  await page.locator('[data-compact-stay-link="whole-property"]').click();
  await expect(page.locator('[data-stay-bedrooms]')).toHaveText('6 bedrooms');
  await expect(page.locator('[data-stay-guests]')).toHaveText('Up to 12 guests');
  await page.locator('[data-compact-stay-menu] summary').click();
  await page.locator('[data-compact-stay-link="bespoke-arrangement"]').click();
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
  await expect(page.locator('[data-compact-quick-total]').locator('[data-compact-quick-total-value]')).toHaveText('—');
  await page.goto('/listings/cottage/');
  await expect(page.locator('[data-stay-base-price]')).toHaveText('£200/night base price');
});


test('review quotes use a request action and phone dates fill their column', async ({ page }) => {
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.route('**/api/quote/**', route => route.fulfill({ json: { pricingAvailable: true, hostDecisionRequired: true, reviewReason: 'Additional accommodation availability requires review.', guestTotalPence: 312500, currency: 'GBP' } }));
  await page.goto('/listings/event/?arrival=2030-01-18&departure=2030-01-23&adults=12');
  await expect(page.locator('[data-compact-booking-submit]')).toHaveText('Request to book');
  await expect(page.locator('[data-compact-quick-total-value]')).toHaveText('£3,125.00');
  await page.reload();
  await expect(page.locator('[data-compact-booking-submit]')).toHaveText('Request to book');
  await expect(page.locator('[data-compact-booking-status]')).toContainText('requires review');
  if ((page.viewportSize()?.width || 0) < 700) {
    const measurements = await page.locator('.compact-booking-date-picker').evaluate(picker => ({ column: picker.getBoundingClientRect().width, button: picker.querySelector('button')!.getBoundingClientRect().width }));
    expect(Math.abs(measurements.column - measurements.button)).toBeLessThan(1);
    const datesFit = await page.locator('.compact-booking-date-trigger strong').evaluateAll(dates => dates.every(date => date.scrollWidth <= date.clientWidth));
    expect(datesFit).toBe(true);
    await expect(page.locator('[data-stay-parameters]')).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});


test('stay selection preserves the landing page and party until Explore stay is chosen', async ({ page }) => {
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.route('**/api/quote/**', route => route.fulfill({ json: { pricingAvailable: true, guestTotalPence: 312500, currency: 'GBP' } }));
  await page.goto('/?arrival=2030-01-18&departure=2030-01-23&adults=12');
  const panel = page.locator('[data-compact-booking-panel]');
  if (await panel.locator('[data-compact-date-trigger]').getAttribute('aria-expanded') === 'true') await panel.locator('[data-compact-date-calendar]').press('Escape');
  await panel.locator('[data-compact-stay-menu] summary').click();
  await panel.getByRole('button', { name: 'Olrig Bank', exact: true }).click();
  await expect(page).toHaveURL(/\/\?arrival=/);
  await expect(panel.locator('[data-compact-stay-name]')).toHaveText('Olrig Bank');
  await expect(panel.locator('[name="adults"]')).toHaveValue('12');
  await expect(panel.locator('[data-compact-booking-status]')).toContainText('maximum of 8 guests');
  await expect(panel.locator('[data-stay-guests]')).toBeVisible();
  await panel.locator('[data-compact-stay-menu] summary').click();
  await panel.getByRole('button', { name: 'Olrig Bank Max', exact: true }).click();
  await expect(panel.locator('[data-compact-quick-total-value]')).toHaveText('£3,125.00');
  await expect(page).toHaveURL(/\/\?arrival=/);
  await panel.getByRole('link', { name: 'Explore stay — Olrig Bank Max' }).click();
  await expect(page).toHaveURL(/\/listings\/event\//);
  await expect(panel.locator('[name="adults"]')).toHaveValue('12');
});
