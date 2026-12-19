import { anyStayResponseFixture } from '../support/any-stay-response-fixture';
import { expect, test, type Page } from '@playwright/test';

const url = '/book/?propertyId=main-house&arrival=2026-10-19&departure=2026-10-23&adults=6&children=0&infants=0&pets=0';
const panel = '[data-compact-booking-panel]';
const quote = { pricingAvailable: true, eligible: true, guestTotalPence: 173000, currency: 'GBP', nights: 4, plan: { id: 'fixture', version: 1 }, lines: [{ label: 'Accommodation', amountPence: 158000 }, { label: 'Cleaning', amountPence: 15000 }] };
const blocks = [{ startsOn: '2026-10-24', endsOn: '2026-10-30' }];

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!['localhost', '127.0.0.1'].includes(new URL(baseURL!).hostname), 'Local-only response fixtures');
  await page.route('**/api/booker/session/**', route => route.fulfill({ json: { signedIn: true, identities: [{ channel: 'sms', identifier: '+441632960123' }, { channel: 'email', identifier: 'fixture@example.test' }], grants: [] } }));
  await page.route('**/api/booker/request-code/**', route => route.fulfill({ status: 503, json: { error: 'No delivery from this presentation fixture.' } }));
  await page.clock.install({ time: new Date('2026-09-08T12:00:00Z') });
  await page.route('**/api/availability/**', route => {
    const params = new URL(route.request().url()).searchParams;
    return route.fulfill({ json: { blocks: blocks.filter(block => block.startsOn < params.get('to')! && block.endsOn > params.get('from')!) } });
  });
  await page.route('**/api/quote/**', route => route.fulfill({ json: quote }));
  await page.route('**/api/stay-options/', route => route.fulfill({ json: anyStayResponseFixture(route.request().postDataJSON()) }));
  // No request is created by these UI tests, even on an unexpected submission.
  await page.route('**/api/provisional-bookings/**', route => route.fulfill({ status: 500, json: { error: 'Fixture: request not saved.' } }));
});

async function openDates(page: Page) {
  await page.locator('[data-compact-date-trigger]').click();
  await expect(page.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
}
async function continueToDetails(page: Page) {
  await page.getByRole('button', { name: 'Continue to your details', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Booking request' })).toBeFocused();
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  expect(await page.evaluate(() => {
    const shell = document.querySelector('.mobile-first-shell')!;
    return /auto|scroll/.test(getComputedStyle(shell).overflowY) && shell.scrollHeight > shell.clientHeight;
  })).toBe(false);
}

test('incoming stay is freshly checked and continues inline to validated request details', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  let checks = 0; await page.route('**/api/quote/**', route => { checks++; return route.fulfill({ json: quote }); });
  await page.goto(url);
  await expect(page.locator('[data-compact-quick-total-value]')).toHaveText('£1,730.00');
  expect(checks).toBe(1);
  await expect(page.locator(panel)).toHaveCount(1);
  await expect(page.locator('form form')).toHaveCount(0);
  await expect(page.locator('[data-booking-contact]')).toBeHidden();
  await noOverflow(page);
  await continueToDetails(page);
  await expect(page).toHaveURL(url);
  await expect(page.locator('[data-pet-details]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Continue to review' })).toBeDisabled();
  await page.getByLabel('Booker name').fill('Disposable browser fixture');
  await expect(page.getByRole('button', { name: 'Continue to review' })).toBeDisabled();
  await page.getByLabel('Mobile number').fill('01632 960123');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  const request = page.waitForRequest('**/api/provisional-bookings/**');
  await page.getByRole('button', { name: 'Request booking' }).click();
  expect((await request).postDataJSON()).toMatchObject({ propertyId: 'main-house', adults: 6, pets: 0, petDetails: [], reviewedPricing: { planId: 'fixture', planVersion: 1, guestTotalPence: 173000 } });
  await expect(page.locator('[data-booking-status]')).toHaveText('Fixture: request not saved.');
  expect(errors).toEqual([]);
});

test('calendar shows two months, blocks occupied nights and permits a boundary departure', async ({ page }) => {
  await page.goto(url); await openDates(page);
  await expect(page.locator('[data-compact-calendar-months] h3')).toHaveText(['October 2026', 'November 2026']);
  await expect(page.locator('[data-date="2026-10-25"]')).toBeDisabled();
  await page.locator('[data-date="2026-10-22"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-date="2026-10-22"]')).toBeFocused();
  await expect(page.locator('[data-date="2026-10-24"]')).toHaveAccessibleName(/available as departure/);
  await page.locator('[data-date="2026-10-23"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-compact-minimum-tooltip]')).toHaveText('2 nights minimum');
  await expect(page.locator('[data-compact-calendar-minimum]')).toContainText('earliest permitted departure 24 October 2026');
  await page.locator('[data-date="2026-10-31"]').click();
  await expect(page.locator('[data-compact-calendar-message]')).toContainText('unavailable nights');
  await page.locator('[data-date="2026-10-24"]').click();
  await expect(page.locator('[name="departure"]')).toHaveValue('2026-10-24');
  await expect(page.locator('[data-compact-date-trigger]')).toBeFocused();
  await openDates(page); await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-compact-date-calendar]')).toBeHidden();
  await expect(page.locator('[data-compact-date-trigger]')).toBeFocused();
});

test('two-month picker selects across months and navigates across the year boundary', async ({ page }) => {
  await page.goto(url); await openDates(page);
  await page.locator('[data-date="2026-10-31"]').click();
  await page.locator('[data-date="2026-11-03"]').click();
  await expect(page.locator('[name="departure"]')).toHaveValue('2026-11-03');
  await openDates(page);
  await page.getByRole('button', { name: 'Show next month' }).click();
  await page.getByRole('button', { name: 'Show next month' }).click();
  await expect(page.locator('[data-compact-calendar-months] h3')).toHaveText(['December 2026', 'January 2027']);
});

test('availability errors, retry and refreshed conflicts preserve selected dates', async ({ page }) => {
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'Continue to your details', exact: true })).toBeVisible();
  await page.route('**/api/availability/**', route => route.fulfill({ status: 503, json: { error: 'Offline fixture' } }));
  await openDates(page);
  await expect(page.locator('[data-compact-calendar-availability]')).toContainText('could not be loaded');
  await expect(page.locator('[data-date="2026-10-19"]')).toBeDisabled();
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [{ startsOn: '2026-10-20', endsOn: '2026-10-22' }], refreshWarning: 'Latest refresh failed.' } }));
  await page.getByRole('button', { name: 'Retry availability' }).click();
  await expect(page.locator('[data-compact-calendar-availability]')).toContainText('no longer available');
  await expect(page.locator('[data-compact-calendar-availability]')).toContainText('Latest refresh failed');
  await expect(page.locator('[name="arrival"]')).toHaveValue('2026-10-19');
  await expect(page.locator('[data-compact-quick-total]')).toBeVisible();
  await expect(page.locator('[data-compact-quick-total]').locator('[data-compact-quick-total-value]')).toHaveText('—');
});

test('changing stay rejects obsolete calendar responses', async ({ page }) => {
  await page.goto(url);
  let release: () => void = () => {}; const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/availability/**', async route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('property') === 'main-house') { await pending; return route.fulfill({ json: { blocks: [{ startsOn: '2026-10-01', endsOn: '2026-12-01' }] } }); }
    return route.fulfill({ json: { blocks: [] } });
  });
  await page.locator('[data-compact-date-trigger]').click();
  await expect(page.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'true');
  // Close the picker before opening the shared stay menu; its response remains pending.
  await page.locator('[data-compact-date-calendar]').press('Escape');
  await page.locator('[data-compact-stay-menu] summary').click();
  await page.locator('[data-compact-stay-link="whole-property"]').click();
  await page.locator('[data-compact-date-trigger]').click();
  await expect(page.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
  release();
  await expect(page.locator('[data-date="2026-10-19"]')).toBeEnabled();
  await expect(page.locator('[data-compact-calendar-availability]')).not.toContainText('no longer available');
});

test('pet answers and contact details survive edits and rechecking', async ({ page }) => {
  await page.goto(url.replace('pets=0', 'pets=1')); await continueToDetails(page);
  await page.getByLabel('Booker name').fill('Retained fixture');
  await page.locator('[data-pet-breed]').fill('Labrador');
  await page.getByRole('button', { name: 'Edit stay', exact: true }).click();
  await page.locator('[data-compact-guests] summary').click();
  await noOverflow(page);
  await page.getByRole('button', { name: 'Add children' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('[data-continue-review]')).toBeDisabled();
  await page.locator('[data-compact-booking-submit]').click(); await continueToDetails(page);
  await expect(page.getByLabel('Booker name')).toHaveValue('Retained fixture');
  await expect(page.locator('[data-pet-breed]')).toHaveValue('Labrador');
  await page.getByRole('button', { name: 'Edit stay', exact: true }).click();
  await page.locator('[data-compact-guests] summary').click();
  await page.getByRole('button', { name: 'Remove pets' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.locator('[data-compact-booking-submit]').click(); await continueToDetails(page);
  await expect(page.locator('[data-pet-details]')).toBeHidden();
  await expect(page.locator('[data-pet-row]')).toHaveCount(0);
});

test('changed quote needs another explicit submission and safe continuation uses returned private path', async ({ page }) => {
  await page.goto(url); await continueToDetails(page);
  await page.getByLabel('Booker name').fill('Changed quote fixture');
  await page.getByLabel('Mobile number').fill('01632 960123');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  let submissions = 0;
  const privatePath = '/booking/manage/11111111-1111-4111-8111-111111111111/';
  const paymentPath = `${privatePath}payment/`;
  await page.route('**/api/provisional-bookings/**', route => {
    submissions++;
    if (submissions === 1) return route.fulfill({ status: 409, json: { error: 'Price changed. Review the new total.', quote: { ...quote, guestTotalPence: 180000, plan: { id: 'fixture', version: 2 } } } });
    expect(route.request().postDataJSON().reviewedPricing).toMatchObject({ guestTotalPence: 180000, planVersion: 2 });
    return route.fulfill({ status: 201, json: { managePath: privatePath } });
  });
  await page.route(`**${paymentPath}`, route => route.fulfill({ contentType: 'text/html', body: '<h1>Disposable continuation fixture</h1>' }));
  await page.getByRole('button', { name: 'Request booking' }).click();
  await expect(page.locator('[data-booking-submit-review]')).toContainText('£1,800.00');
  await expect(page.locator('[data-booking-submit-review]')).toBeFocused();
  expect(submissions).toBe(1);
  await page.getByRole('button', { name: 'Edit details' }).click();
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.getByLabel('Booker name')).toHaveValue('Changed quote fixture');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await expect(page).toHaveURL(paymentPath);
  await page.reload(); await expect(page.getByRole('heading')).toHaveText('Disposable continuation fixture');
});

test('unpriced Bespoke checks dates but stays outside the payment journey', async ({page})=>{
 await page.route('**/api/quote/**',route=>route.fulfill({json:{pricingAvailable:false,bookingOutcome:'price_unavailable',message:'A published price is unavailable for this stay.'}}));
 await page.goto(url.replace('main-house','bespoke-arrangement'));await openDates(page);
 await expect(page.locator('[data-compact-calendar-months] h3')).toHaveCount(2);
 await expect(page.locator('[data-date="2026-10-25"]')).toBeDisabled();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('link',{name:'Contact Olrig Bank to enquire'})).toBeVisible();
 await expect(page.locator('[data-booking-contact]')).toBeHidden();
});

test('empty generic selection shows current and next month with the three standard stays', async ({ page }) => {
  await page.goto('/book/'); await openDates(page);
  await expect(page.locator('[data-compact-calendar-months] h3')).toHaveText(['September 2026', 'October 2026']);
  await expect(page.locator('[data-calendar-stay-row]')).toHaveCount(3);
  await expect(page.locator('[data-compact-stay-name]')).toHaveText('Any stay');
  await expect(page.locator('[data-compact-calendar-availability]')).toContainText('one stay can accommodate your whole visit');
  await noOverflow(page);
});

test('responsive calendar stays inside the page at the dock breakpoint', async ({ page }) => {
  for (const route of [url, '/listings/cottage/?arrival=2026-10-19&departure=2026-10-23&adults=2&children=0&infants=0&pets=0']) {
    await page.goto(route);
    for (const width of [699, 700]) {
      await page.setViewportSize({ width, height: 900 });
      await openDates(page);
      await noOverflow(page);
      await expect(page.locator('[data-compact-calendar-months] h3')).toHaveCount(2);
      await page.keyboard.press('Escape');
    }
  }
});

test('Any stay retains its comparison until the guest explicitly chooses a match', async ({ page }) => {
  await page.goto(url.replace('propertyId=main-house&', '').replace('adults=6', 'adults=2'));
  await expect(page.locator('[data-compact-date-calendar]')).toBeVisible();
  await expect(page.locator('[data-choose-calendar-stay]')).toHaveCount(3);
  await expect(page.locator('[name="propertyId"]')).toHaveValue('');
  await page.locator('[data-choose-calendar-stay="cottage"]').click();
  await expect(page.locator('[name="propertyId"]')).toHaveValue('cottage');
  await expect(page.locator('[data-compact-date-calendar]')).toBeHidden();
  await openDates(page);
  await expect(page.locator('[data-date="2026-10-25"]')).toBeDisabled();
  await expect(page.locator('[data-date="2026-10-25"]')).toHaveAccessibleName(/unavailable/);
});

test('checked continuation opens details during recheck and recovers without losing answers', async ({ page }) => {
  let release: () => void = () => {};
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/quote/**', async route => { await pending; return route.fulfill({ status: 503, json: { error: 'Price service temporarily unavailable.' } }); });
  await page.goto(url + '&bookingContinue=checked');
  await expect(page.locator('[data-progress-step="2"]')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[data-stay-editor]')).toBeHidden();
  await expect(page.locator('[data-stay-check-status]')).toContainText('Checking');
  await page.getByLabel('Booker name').fill('Retained during check');
  await page.getByLabel('Mobile number').fill('01632 960123');
  await expect(page.getByRole('button', { name: 'Continue to payment', exact: true })).toBeDisabled();
  release();
  await expect(page.locator('[data-stay-check-status]')).toContainText('temporarily unavailable');
  await page.route('**/api/quote/**', route => route.fulfill({ json: quote }));
  await page.getByRole('button', { name: 'Retry stay check' }).click();
  await expect(page.getByRole('button', { name: 'Continue to review' })).toBeEnabled();
  await expect(page.getByLabel('Booker name')).toHaveValue('Retained during check');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.locator('[data-progress-step="3"]')).toHaveAttribute('aria-current', 'step');
  await noOverflow(page);
});

test('matching checked session opens details, mismatched or expired sessions do not', async ({ page }) => {
  await page.goto('/book/');
  for (const kind of ['matching', 'mismatched', 'expired']) {
    await page.evaluate(({ selection, quote, kind }) => sessionStorage.setItem('olrig-quick-check-result', JSON.stringify({
      version: 1, selection: kind === 'mismatched' ? selection.replace('adults=6', 'adults=4') : selection,
      checkedAt: new Date('2026-09-08T12:00:00Z').getTime() - (kind === 'expired' ? 16 * 60 * 1000 : 0), quote,
    })), { selection: url, quote, kind });
    await page.goto(url);
    await expect(page.locator(`[data-progress-step="${kind === 'matching' ? 2 : 1}"]`)).toHaveAttribute('aria-current', 'step');
  }
});

test('successful continuation carries intent when session storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('Storage unavailable'); }; Storage.prototype.getItem = () => { throw new Error('Storage unavailable'); }; });
  // Incoming dates are checked automatically; wait for the checked action
  // before clicking so the test cannot continue twice.
  await page.goto(url.replace('/book/', '/contact/'));
  await expect(page.locator('[data-compact-quick-total-value]')).toHaveText('£1,730.00');
  await expect(page.getByRole('button', { name: 'Book', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Book', exact: true }).click();
  await expect(page).toHaveURL(/bookingContinue=checked/);
  await expect(page.locator('[data-booking-contact]')).toBeVisible();
});

test('review includes all answers and editing preserves them without applying a promo discount', async ({ page }) => {
  await page.goto(url.replace('pets=0', 'pets=1') + '&bookingContinue=checked');
  await page.getByLabel('Booker name').fill('Review fixture');
  await page.getByLabel('Booker email').fill('fixture@example.test');
  await page.getByLabel('Mobile number').fill('+441632960123');
  await expect(page.locator('[name="whatsappConsent"]')).toHaveCount(0);
  await page.locator('[data-pet-breed]').fill('Labrador');
  await page.getByLabel('Promo code (optional)').fill('  AutumnCase  ');
  await page.getByLabel('Message to Olrig Bank (optional)').fill('Review fixture message');
  expect(await page.locator('[data-booking-contact] input').evaluateAll(inputs => inputs.slice(0, 3).map(input => input.getAttribute('name')))).toEqual(['name', 'email', 'telephone']);
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.locator('[data-booking-answers]')).toContainText('AutumnCase');
  await expect(page.locator('[data-booking-answers]')).toContainText('Labrador');
  await expect(page.locator('[data-booking-answers]')).not.toContainText('WhatsApp');
  await expect(page.locator('[data-booking-submit-review]')).toContainText('£1,730.00');
  await page.getByRole('button', { name: 'Edit details' }).click();
  await expect(page.getByLabel('Promo code (optional)')).toHaveValue('  AutumnCase  ');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await page.getByRole('button', { name: 'Edit stay', exact: true }).click();
  await continueToDetails(page);
  await expect(page.getByLabel('Booker name')).toHaveValue('Review fixture');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  const request = page.waitForRequest('**/api/provisional-bookings/**');
  await page.getByRole('button', { name: 'Request booking' }).click();
  const payload = (await request).postDataJSON();
  expect(payload).toMatchObject({ promoCode: '  AutumnCase  ', message: 'Review fixture message', reviewedPricing: { guestTotalPence: 173000 } });
  expect(payload).not.toHaveProperty('whatsappConsent');
});

test('submission conflict opens stay correction and retains booker details', async ({ page }) => {
  await page.goto(url + '&bookingContinue=checked');
  await page.getByLabel('Booker name').fill('Conflict fixture');
  await page.getByLabel('Mobile number').fill('01632 960123');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await page.route('**/api/provisional-bookings/**', route => route.fulfill({ status: 409, json: { error: 'Those dates are no longer available.' } }));
  await page.getByRole('button', { name: 'Request booking' }).click();
  await expect(page.locator('[data-progress-step="1"]')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[data-booking-status]')).toContainText('no longer available');
  await expect(page.getByLabel('Booker name')).toHaveValue('Conflict fixture');
});

test('verified contact becomes a completed card and changing it requires verification again', async ({ page }) => {
  let deliveries = 0;
  await page.route('**/api/booker/request-code/**', route => { deliveries++; return route.fulfill({ status: 503, json: { error: 'Verification is temporarily unavailable. Please try again later.' } }); });
  await page.goto(url); await continueToDetails(page);
  await expect(page.locator('[data-verification-complete]')).toBeHidden();
  await page.getByLabel('Booker name').fill('Disposable browser fixture');
  await page.getByLabel('Booker email').fill('fixture@example.test');
  await expect(page.getByRole('heading', { name: 'Email verified', exact: true })).toBeVisible();
  await expect(page.locator('[data-verified-contact]')).toHaveText('fixture@example.test');
  await expect(page.locator('[data-verification-instructions]')).toBeHidden();
  await expect(page.locator('[data-send-code]')).toBeHidden();
  await expect(page.locator('[data-verification-next]')).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: 'Change contact' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Booker email')).toBeFocused();
  await page.getByLabel('Booker email').fill('changed@example.test');
  await expect(page.locator('[data-verification-complete]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Continue to review' })).toBeDisabled();
  await page.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await expect(page.locator('[data-verification-status]')).toContainText('temporarily unavailable');
  expect(deliveries).toBe(1);
  await page.getByLabel('Booker email').fill('fixture@example.test');
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page.locator('[data-booking-review]')).toBeVisible();
  expect(deliveries).toBe(1);
});

test('new code verification hides obsolete controls and expiry restores the verification flow', async ({ page }) => {
  await page.route('**/api/booker/session/**', route => route.fulfill({ json: { identities: [], grants: [] } }));
  await page.route('**/api/booker/request-code/**', route => route.fulfill({ json: { challengeId: 'fixture', message: 'Code sent.' } }));
  let attempts = 0;
  await page.route('**/api/booker/verify-code/**', route => {
    attempts++;
    return route.fulfill(attempts === 1 ? { status: 400, json: { error: 'The code is invalid.' } } : { json: { expiresIn: 60 } });
  });
  await page.goto(url); await continueToDetails(page);
  await page.getByLabel('Booker name').fill('Disposable browser fixture');
  await page.getByLabel('Booker email').fill('new@example.test');
  await page.getByRole('button', { name: 'Send verification code', exact: true }).click();
  await expect(page.locator('[data-code-entry]')).toBeVisible();
  await page.getByLabel('Verification code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify code', exact: true }).click();
  await expect(page.locator('[data-verification-status]')).toContainText('invalid');
  await page.getByRole('button', { name: 'Verify code', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Email verified', exact: true })).toBeVisible();
  await expect(page.locator('[data-code-entry]')).toBeHidden();
  await expect(page.locator('[data-send-code]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Continue to review' })).toBeFocused();
  await noOverflow(page);
  await page.clock.fastForward(61_000);
  await expect(page.locator('[data-verification-complete]')).toBeHidden();
  await expect(page.locator('[data-verification-status]')).toContainText('expired');
  await expect(page.locator('[data-send-code]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue to review' })).toBeDisabled();
});


test('mobile in-page stay check has a spacious dialog and cancels partial date changes', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 700, 'Mobile dialog behaviour');
  await page.goto(url);
  await expect(page.locator(panel)).not.toHaveClass(/mobile-dock/);
  const formBounds = await page.locator('[data-compact-booking-form]').boundingBox();
  const dateBounds = await page.locator('[data-compact-date-trigger]').boundingBox();
  expect(dateBounds!.width).toBeGreaterThan(formBounds!.width - 2);
  await openDates(page);
  const dialog = page.getByRole('dialog', { name: 'Choose arrival and departure' });
  await expect(dialog).toBeVisible();
  const bounds = await dialog.boundingBox();
  expect(bounds!.width).toBeGreaterThan(page.viewportSize()!.width - 24);
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  await expect(page.getByRole('button', { name: 'Close date selection', exact: true })).toBeFocused();
  await page.locator('[data-date="2026-10-22"]').click();
  await page.getByRole('button', { name: 'Close date selection', exact: true }).click();
  await expect(page.locator('[name="arrival"]')).toHaveValue('2026-10-19');
  await expect(page.locator('[name="departure"]')).toHaveValue('2026-10-23');
  await expect(page.locator('[data-compact-date-trigger]')).toBeFocused();
  await openDates(page);
  await page.locator('[data-date="2026-10-22"]').click();
  await page.locator('[data-date="2026-10-24"]').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-compact-quick-total-value]')).toHaveText('—');
  await expect(page.locator('[data-compact-booking-submit]')).toHaveText('Check availability');
  await page.locator('[data-compact-booking-submit]').click();
  await page.getByRole('button', { name: 'Continue to your details', exact: true }).click();
  await expect(page.locator('[data-booking-contact]')).toBeVisible();
  await page.getByRole('button', { name: 'Edit stay', exact: true }).click();
  await expect(page.locator('[name="arrival"]')).toHaveValue('2026-10-22');
  await expect(page.locator('[name="departure"]')).toHaveValue('2026-10-24');
  await page.locator('[data-compact-stay-menu] summary').click();
  await page.locator('[data-compact-stay-link="cottage"]').click();
  await expect(page.locator('[data-compact-stay-name]')).toHaveText('Cottage at Olrig Bank');
  await expect(page.locator('[name="propertyId"]')).toHaveValue('cottage');
  await expect(page.locator('[name="arrival"]')).toHaveValue('2026-10-22');
  await expect(page.locator('[name="adults"]')).toHaveValue('6');
  await noOverflow(page);
});


test('exploring a stay from the request editor carries dates and guests to its listing', async ({ page }) => {
  await page.goto(url);
  await continueToDetails(page);
  await page.getByRole('button', { name: 'Edit stay', exact: true }).click();
  await page.locator('[data-compact-stay-menu] summary').click();
  await page.locator('[data-compact-stay-link="cottage"]').click();
  const explore = page.getByRole('link', { name: 'Explore stay — Cottage at Olrig Bank', exact: true });
  await explore.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/listings\/cottage\//);
  const params = new URL(page.url()).searchParams;
  expect(params.get('arrival')).toBe('2026-10-19');
  expect(params.get('departure')).toBe('2026-10-23');
  expect(params.get('adults')).toBe('6');
  await expect(page.locator('[name="propertyId"]')).toHaveValue('cottage');
  await expect(page.locator('[name="arrival"]')).toHaveValue('2026-10-19');
  await expect(page.locator('[name="adults"]')).toHaveValue('6');
  await noOverflow(page);
});
