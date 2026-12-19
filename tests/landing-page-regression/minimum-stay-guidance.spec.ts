import { anyStayResponseFixture } from '../support/any-stay-response-fixture';
import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!['localhost', '127.0.0.1'].includes(new URL(baseURL!).hostname), 'Disposable local fixtures only');
  await page.clock.install({ time: new Date('2026-12-19T12:00:00Z') });
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.route('**/api/provisional-bookings/**', route => route.abort());
  await page.route('**/api/stay-options/', route => route.fulfill({ json: anyStayResponseFixture(route.request().postDataJSON()) }));
});

async function openDates(page: Page, path = '/listings/olrig-bank/') {
  await page.goto(path);
  await page.locator('[data-compact-date-trigger]').click();
  await expect(page.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
}

const date = (page: Page, value: string) => page.locator(`[data-date="${value}"]`);
const guidance = (page: Page) => page.locator('[data-compact-calendar-minimum]');
const tooltip = (page: Page) => page.locator('[data-compact-minimum-tooltip]');

async function tooltipFits(page: Page) {
  const bounds = await tooltip(page).boundingBox();
  const calendar = await page.locator('[data-compact-date-calendar]').boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(calendar!.x);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(calendar!.x + calendar!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
}

test('minimum-stay tooltip explains early departures on hover and keyboard focus', async ({ page }) => {
  await openDates(page);
  await expect(guidance(page)).toHaveText('2 nights minimum.');
  await date(page, '2026-12-30').click();
  await expect(guidance(page)).toHaveText('2 nights minimum · earliest permitted departure 1 January 2027.');
  const early = date(page, '2026-12-31');
  await expect(early).toHaveAttribute('aria-disabled', 'true');
  await expect(early).toHaveAccessibleName(/too early for departure, 2 nights minimum/);
  await early.hover();
  await expect(tooltip(page)).toBeVisible();
  await expect(tooltip(page)).toHaveText('2 nights minimum');
  await tooltipFits(page);
  const tipBounds = (await tooltip(page).boundingBox())!;
  const dateBounds = (await early.boundingBox())!;
  expect(tipBounds.y + tipBounds.height <= dateBounds.y || tipBounds.y >= dateBounds.y + dateBounds.height).toBe(true);
  // The tooltip remains readable when the pointer moves onto it.
  await tooltip(page).hover();
  await page.clock.runFor(150);
  await expect(tooltip(page)).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(150);
  await expect(tooltip(page)).toBeHidden();
  await early.hover();
  await page.locator('[data-compact-date-trigger]').evaluate(element => (element as HTMLElement).focus({ preventScroll: true }));
  await expect(tooltip(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip(page)).toBeHidden();
  await expect(page.locator('[data-compact-date-calendar]')).toBeVisible();
  // Native Tab reaches the early departure; it is explained rather than skipped.
  await date(page, '2026-12-30').focus();
  await page.keyboard.press('Tab');
  await expect(early).toBeFocused();
  await expect(tooltip(page)).toBeVisible();
  await expect(early).toHaveAccessibleDescription(/earliest permitted departure 1 January 2027/);
  await early.press('Enter');
  await expect(page.locator('[name="departure"]')).toHaveValue('');
  await early.press('Escape');
  await expect(tooltip(page)).toBeHidden();
  await expect(page.locator('[data-compact-date-calendar]')).toBeVisible();
  await expect(early).toBeFocused();
  await expect(date(page, '2027-01-01')).not.toHaveAttribute('aria-disabled', 'true');
  await date(page, '2027-01-01').click();
  await expect(page.locator('[name="departure"]')).toHaveValue('2027-01-01');
  await expect(page.locator('[data-compact-date-calendar]')).toBeHidden();
  await page.locator('[data-compact-date-trigger]').click();
  await expect(guidance(page)).toHaveText('2 nights minimum.');
  await expect(tooltip(page)).toBeHidden();
});

test.describe('touch interaction', () => {
  test.use({ hasTouch: true });
  test('an early departure explains the rule without changing the selection', async ({ page }) => {
    await openDates(page);
    await date(page, '2026-12-20').tap();
    await expect(guidance(page)).toContainText('earliest permitted departure 22 December 2026');
    // aria-disabled still permits a tap to reveal the explanation.
    await date(page, '2026-12-21').scrollIntoViewIfNeeded();
    const bounds = await date(page, '2026-12-21').boundingBox();
    await page.touchscreen.tap(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2);
    await expect(tooltip(page)).toBeVisible();
    await tooltipFits(page);
    await expect(page.locator('[name="arrival"]')).toHaveValue('2026-12-20');
    await expect(page.locator('[name="departure"]')).toHaveValue('');
    await date(page, '2026-12-22').tap();
    await expect(page.locator('[name="departure"]')).toHaveValue('2026-12-22');
    await expect(tooltip(page)).toBeHidden();
  });
});

test('one-night Bespoke and Any stay explain their respective minimum stays', async ({ page }) => {
  await openDates(page, '/listings/bespoke/');
  await date(page, '2026-12-20').click();
  await expect(guidance(page)).toHaveText('1 night minimum · earliest permitted departure 21 December 2026.');
  await expect(date(page, '2026-12-21')).not.toHaveAttribute('aria-disabled', 'true');
  await date(page, '2026-12-21').click();
  await expect(page.locator('[name="departure"]')).toHaveValue('2026-12-21');
  await page.evaluate(() => sessionStorage.clear());
  await openDates(page, '/listings/');
  await expect(guidance(page)).toBeHidden();
  await date(page, '2026-12-20').click();
  await expect(page.locator('[data-compact-calendar-months]')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('[data-calendar-stay-row]')).toHaveCount(3);
  await expect(date(page, '2026-12-21')).toHaveAttribute('aria-disabled', 'true');
  await expect(tooltip(page)).toBeHidden();
});

test('availability failures and blocked dates retain their separate explanations', async ({ page }) => {
  await page.route('**/api/availability/**', route => route.fulfill({ status: 503, json: { error: 'Disposable availability failure' } }));
  await openDates(page);
  await expect(page.locator('[data-compact-calendar-availability]')).toContainText('could not be loaded');
  await expect(date(page, '2026-12-20')).toBeDisabled();
  await expect(page.locator('.is-too-short')).toHaveCount(0);
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [{ startsOn: '2026-12-21', endsOn: '2026-12-24' }] } }));
  await page.locator('[data-compact-calendar-retry]').click();
  await date(page, '2026-12-20').click();
  await expect(date(page, '2026-12-21')).toBeDisabled();
  await expect(date(page, '2026-12-21')).toHaveAccessibleName(/unavailable/);
  await expect(date(page, '2026-12-21')).not.toHaveClass(/is-too-short/);
  await expect(tooltip(page)).toBeHidden();
});
