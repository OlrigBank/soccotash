import { test, expect, type Page } from '@playwright/test';

const counts = { adults: 2, children: 0, infants: 0, pets: 0 };
const windowDates = { from: '2026-12-01', to: '2027-02-01' };
const complete = '/book/?stayMode=any&arrival=2026-12-21&departure=2026-12-24&adults=2&children=0&infants=0&pets=0';
const panel = (page: Page) => page.locator('[data-compact-booking-panel]').first();
const calendar = (page: Page) => panel(page).locator('[data-compact-date-calendar]');
const rows = (page: Page) => panel(page).locator('[data-calendar-stay-row]');
const choices = (page: Page) => panel(page).locator('[data-choose-calendar-stay]');
async function ready(page: Page) {
  await expect(panel(page).locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
}
async function open(page: Page, url = '/book/?stayMode=any&adults=2&children=0&infants=0&pets=0') {
  await page.goto(url);
  if (await panel(page).locator('[data-compact-date-trigger]').getAttribute('aria-expanded') !== 'true') await panel(page).locator('[data-compact-date-trigger]').click();
  await ready(page);
}
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-19T12:00:00Z') });
  await page.route('**/api/provisional-bookings/**', route => route.abort());
});

test('date-first comparison shows all three minima, checked totals and review requirements before an explicit choice', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  let quoteChecks = 0; page.on('request', request => { if (new URL(request.url()).pathname === '/api/quote/') quoteChecks++; });
  await open(page);
  await expect(panel(page).locator('[data-compact-stay-name]')).toHaveText('Any stay');
  await expect(rows(page)).toHaveCount(3);
  await panel(page).locator('[data-date="2026-12-21"]').click(); await ready(page);
  await expect(rows(page).nth(2)).toContainText('(3 nights minimum)');
  await panel(page).locator('[data-date="2026-12-24"]').click(); await ready(page);
  await expect(calendar(page)).toBeVisible();
  await expect(choices(page)).toHaveCount(3);
  expect(quoteChecks).toBe(0);
  await expect(rows(page)).toContainText(['Olrig Bank (2 nights minimum)', 'Olrig Bank Max (2 nights minimum)', 'Cottage at Olrig Bank (3 nights minimum)']);
  await expect(rows(page).nth(0)).toContainText('£600.00 total');
  await expect(rows(page).nth(1)).toContainText('£900.00 total · Review required');
  await expect(rows(page).nth(2)).toContainText('£300.00 total');
  await expect(panel(page).locator('[data-compact-date-summary]')).toHaveText('21 December 2026 – 24 December 2026 · 3 nights');
  expect(await page.evaluate(() => {
    const summary = document.querySelector('[data-compact-date-summary]')!;
    const stays = document.querySelector('[data-compact-calendar-stays]')!;
    const months = document.querySelector('[data-compact-calendar-months]')!;
    return Boolean(summary.compareDocumentPosition(stays) & Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(stays.compareDocumentPosition(months) & Node.DOCUMENT_POSITION_FOLLOWING);
  })).toBe(true);
  await expect(choices(page).first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(choices(page).nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar(page)).toBeHidden();
  await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('whole-property');
  await expect(panel(page).locator('[data-compact-quick-total-value]')).toHaveText('£900.00');
  await expect(panel(page).locator('[name="adults"]')).toHaveValue('2');
  expect(quoteChecks).toBe(1);
  await panel(page).getByRole('button', { name: 'Continue to your details', exact: true }).click();
  await expect(page.locator('[data-booking-contact]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a short range remains available through other stays while the Cottage explains its longer minimum', async ({ page }) => {
  await open(page, complete.replace('departure=2026-12-24', 'departure=2026-12-23'));
  await expect(choices(page)).toHaveCount(2);
  expect(await panel(page).evaluate(element => (element as any).bookingPanel.getCheckState().error)).toBe('');
  await expect(rows(page).nth(2)).toContainText('Requires at least 3 nights');
  await expect(rows(page).nth(2).locator('button')).toHaveCount(0);
});

test('one stay must cover the entire range; availability cannot be stitched between the house and Cottage', async ({ request, page }) => {
  const input = { ...counts, from: '2027-02-01', to: '2027-04-01', arrival: '2027-02-20', departure: '2027-02-24' };
  const body = await (await request.post('/api/stay-options/', { data: input })).json();
  expect(body.stays.map((stay: any) => stay.status)).toEqual(['unavailable', 'unavailable', 'unavailable']);
  expect(body.departureDates).not.toContain('2027-02-24');
  expect(body.departureDates).toContain('2027-02-22');
  await open(page, '/book/?stayMode=any&arrival=2027-02-20&adults=2&children=0&infants=0&pets=0');
  await expect(panel(page).locator('[data-date="2027-02-24"]')).toBeDisabled();
  await expect(panel(page).locator('[data-date="2027-02-22"]')).toBeEnabled();
});

test('published party and pet policies filter candidates and date-dependent minimum rules apply', async ({ request }) => {
  const query = async (extra: object) => (await (await request.post('/api/stay-options/', { data: { ...windowDates, ...counts, arrival: '2026-12-21', departure: '2026-12-24', ...extra } })).json());
  const sixGuests = await query({ adults: 6 });
  expect(sixGuests.stays.map((stay: any) => stay.status)).toEqual(['matching', 'matching', 'unsuitable']);
  const pet = await query({ pets: 1 });
  expect(pet.stays[2].status).toBe('unsuitable');
  const january = await query({ from: '2027-01-01', to: '2027-03-01', arrival: '2027-01-11', departure: '2027-01-14' });
  expect(january.stays[2].minimumNightsByArrival['2027-01-11']).toBe(4);
  expect(january.stays[2].status).toBe('unavailable');
  expect(january.stays.some((stay: any) => stay.propertyId === 'bespoke-arrangement')).toBe(false);
});

test('changing the party refreshes matches without choosing a stay or changing dates', async ({ page }) => {
  await open(page, complete);
  await page.keyboard.press('Escape');
  await panel(page).locator('[data-compact-guests] summary').click();
  for (let count = 0; count < 4; count++) await panel(page).getByRole('button', { name: 'Add adults', exact: true }).click();
  await panel(page).locator('[data-compact-guests-done]').click();
  await panel(page).locator('[data-compact-date-trigger]').click(); await ready(page);
  await expect(choices(page)).toHaveCount(2);
  await expect(rows(page).nth(2)).toContainText('exceeds the accommodation capacity');
  await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('');
  await expect(panel(page).locator('[name="arrival"]')).toHaveValue('2026-12-21');
});

test('closing, reopening and restoring Any stay preserves dates without confirming a quote', async ({ page }) => {
  await open(page);
  await panel(page).locator('[data-date="2026-12-21"]').click(); await ready(page);
  await panel(page).locator('[data-date="2026-12-24"]').click(); await ready(page);
  await page.keyboard.press('Escape');
  await expect(calendar(page)).toBeHidden();
  await expect(panel(page).locator('[name="departure"]')).toHaveValue('2026-12-24');
  await expect(panel(page).locator('[data-compact-quick-total-value]')).toHaveText('—');
  await page.reload();
  await expect(calendar(page)).toBeVisible(); await ready(page);
  await expect(choices(page)).toHaveCount(3);
  await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('');
});

test('listing defaults remain specific, and Any stay can be explicitly selected and restored there', async ({ page }) => {
  await open(page, complete);
  await page.goto('/listings/cottage/');
  await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('cottage');
  await page.goto('/listings/cottage/?arrival=2026-12-21&adults=2&children=0&infants=0&pets=0');
  await panel(page).locator('[data-compact-date-trigger]').click(); await ready(page);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Cottage at Olrig Bank (3 nights minimum)');
  await page.keyboard.press('Escape');
  await panel(page).locator('[data-compact-stay-menu] summary').click();
  await panel(page).locator('[data-compact-stay-link=""]').click(); await ready(page);
  await expect(rows(page)).toHaveCount(3);
  await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('');
  await open(page, '/listings/cottage/?stayMode=any&arrival=2026-12-21&departure=2026-12-24&adults=2&children=0&infants=0&pets=0');
  await expect(choices(page)).toHaveCount(3);
});

test('known matches remain selectable when one stay is unknown, and retry refreshes the comparison', async ({ page }) => {
  let first = true;
  await page.route('**/api/stay-options/', async route => {
    const response = await route.fetch();
    const body = await response.json();
    if (first) {
      first = false;
      body.stays[0] = { ...body.stays[0], status: 'unknown', reason: 'This stay could not be checked. Retry to check it.', quote: undefined, arrivalDates: [], departureDates: [], minimumNightsByArrival: {} };
    }
    await route.fulfill({ json: body });
  });
  await open(page, complete);
  await expect(choices(page)).toHaveCount(2);
  await expect(rows(page).first()).toContainText('could not be checked');
  await expect(panel(page).locator('[data-compact-calendar-availability]')).toContainText('Some stays could not be checked');
  await panel(page).locator('[data-compact-calendar-retry]').click(); await ready(page);
  await expect(choices(page)).toHaveCount(3);
});

test('failed checks expose retry without stale prices, and a known empty result offers Bespoke separately', async ({ page }) => {
  let failed = true;
  await page.route('**/api/stay-options/', route => failed ? route.fulfill({ status: 503, json: { error: 'Stay options could not be checked. Please retry.' } }) : route.continue());
  await open(page, complete);
  await expect(choices(page)).toHaveCount(0);
  await expect(panel(page).locator('[data-compact-calendar-retry]')).toBeVisible();
  await expect(panel(page).locator('[data-date="2026-12-24"]')).toBeDisabled();
  failed = false;
  await panel(page).locator('[data-compact-calendar-retry]').click(); await ready(page);
  await expect(choices(page)).toHaveCount(3);
  await open(page, complete.replace('adults=2', 'adults=13'));
  await expect(choices(page)).toHaveCount(0);
  await expect(panel(page).locator('[data-compact-calendar-availability]')).toContainText('No matching stays');
  await expect(calendar(page).getByRole('link', { name: 'Explore a bespoke stay' })).toBeVisible();
  await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('');
});

test('invalid dates, invalid party counts, cross-origin requests and unowned booking references are rejected', async ({ request }) => {
  const data = { ...windowDates, ...counts };
  for (const change of [{ adults: 0 }, { pets: -1 }, { infants: 0.5 }, { to: '2028-01-01' }, { arrival: '2026-02-30' }, { departure: '2026-12-21' }]) {
    expect((await request.post('/api/stay-options/', { data: { ...data, ...change } })).status()).toBe(400);
  }
  expect((await request.post('/api/stay-options/', { data, headers: { origin: 'https://unrelated.example' } })).status()).toBe(403);
  expect((await request.post('/api/stay-options/', { data: { ...data, bookingReference: '00000000-0000-4000-8000-000000000001' } })).status()).toBe(409);
});

test.describe('touch selection', () => {
  test.use({ hasTouch: true });
  test('a matching stay can be chosen by touch and preserves the party', async ({ page }) => {
    await open(page, complete);
    await choices(page).nth(2).tap();
    await expect(calendar(page)).toBeHidden();
    await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('cottage');
    await expect(panel(page).locator('[name="adults"]')).toHaveValue('2');
    await expect(panel(page).locator('[data-compact-quick-total-value]')).toHaveText('£300.00');
  });
});

test('obsolete Any stay responses cannot replace a subsequently chosen specific stay', async ({ page }) => {
  let release: () => void = () => {};
  const pending = new Promise<void>(resolve => { release = resolve; });
  let started: () => void = () => {};
  const requested = new Promise<void>(resolve => { started = resolve; });
  await page.route('**/api/stay-options/', async route => {
    const response = await route.fetch();
    started();
    await pending;
    await route.fulfill({ response });
  });
  try {
    await page.goto(complete); await requested;
    await page.keyboard.press('Escape');
    await panel(page).locator('[data-compact-stay-menu] summary').click();
    await panel(page).locator('[data-compact-stay-link="cottage"]').click();
    await expect(panel(page).locator('[data-compact-quick-total-value]')).toHaveText('£300.00');
    release();
    await page.clock.runFor(250);
    await expect(panel(page).locator('[name="propertyId"]')).toHaveValue('cottage');
    await expect(rows(page)).toHaveCount(1);
    await expect(panel(page).locator('[data-compact-stay-name]')).toHaveText('Cottage at Olrig Bank');
  } finally { release(); }
});

test('maximum-stay and allowed arrival/departure rules use the same decisions as individual quotes', async ({ request }) => {
  const input = { ...counts, from: '2027-03-01', to: '2027-04-01', arrival: '2027-03-02', departure: '2027-03-05' };
  const body = await (await request.post('/api/stay-options/', { data: input })).json();
  expect(body.stays.map((stay: any) => stay.status)).toEqual(['unavailable', 'unavailable', 'matching']);
  expect(body.stays[0].earliestDeparture).toBeNull();
  expect(body.stays[1].earliestDeparture).toBeNull();
  expect(body.stays[2].earliestDeparture).toBe('2027-03-05');
  for (const stay of body.stays) {
    const response = await request.post('/api/quote/', { data: { ...counts, propertyId: stay.propertyId, arrival: input.arrival, departure: input.departure } });
    const quote = await response.json();
    expect(response.status()).toBe(stay.status === 'matching' ? 200 : 422);
    expect(quote.eligible).toBe(stay.status === 'matching');
  }
});

test('only the authenticated owner can exclude an editable booking from the comparison', async ({ request }) => {
  const input = { ...counts, from: '2027-04-01', to: '2027-06-01', arrival: '2027-04-20', departure: '2027-04-23' };
  const ordinary = await (await request.post('/api/stay-options/', { data: input })).json();
  expect(ordinary.stays[0].status).toBe('unavailable');
  expect(ordinary.stays[1].status).toBe('unavailable');
  const account = await (await request.get('/__any-stay-account/')).json();
  const ownBooking = await request.post('/api/stay-options/', { data: { ...input, bookingReference: account.bookingReference } });
  expect(ownBooking.ok()).toBe(true);
  expect((await ownBooking.json()).stays.map((stay: any) => stay.status)).toEqual(['matching', 'matching', 'matching']);
});

test('malformed comparisons cannot expose stale totals or selectable dates', async ({ page }) => {
  await page.route('**/api/stay-options/', route => route.fulfill({ json: { from: '2026-12-01', to: '2027-02-01', stays: [{ propertyId: 'main-house', status: 'matching', quote: { guestTotalPence: -1 } }], arrivalDates: ['2026-12-21'], departureDates: ['2026-12-24'], tooShortDepartureDates: [] } }));
  await open(page, complete);
  await expect(choices(page)).toHaveCount(0);
  await expect(panel(page).locator('[data-compact-calendar-retry]')).toBeVisible();
  await expect(panel(page).locator('[data-date="2026-12-24"]')).toBeDisabled();
});

test('a network failure shows a useful retry message and recovers without stale totals', async ({ page }) => {
  await page.route('**/api/stay-options/', route => route.abort('failed'));
  await open(page, complete);
  await expect(panel(page).locator('[data-compact-calendar-availability]')).toHaveText('Stay options could not be checked. Please retry.');
  await expect(choices(page)).toHaveCount(0);
  await page.unroute('**/api/stay-options/');
  await panel(page).locator('[data-compact-calendar-retry]').click(); await ready(page);
  await expect(choices(page)).toHaveCount(3);
});
