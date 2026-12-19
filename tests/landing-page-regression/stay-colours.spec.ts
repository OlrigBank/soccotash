import { test, expect } from '@playwright/test';

const stays = [
  { id: 'main-house', slug: 'olrig-bank', colour: 'rgb(36, 101, 72)' },
  { id: 'whole-property', slug: 'event', colour: 'rgb(117, 67, 139)' },
  { id: 'cottage', slug: 'cottage', colour: 'rgb(34, 103, 139)' },
  { id: 'bespoke-arrangement', slug: 'bespoke', colour: 'rgb(137, 91, 24)' },
];

test('stay identities match descriptions, choices and the active calendar', async ({ page }) => {
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  for (const stay of stays) {
    await page.goto(`/listings/${stay.slug}/`);
    const description = page.locator('.listing-opening__description');
    await expect(description).toHaveAttribute('data-stay-colour', stay.id);
    await expect(description).toHaveCSS('border-inline-start-color', stay.colour);
    const panel = page.locator('[data-compact-booking-panel]').first();
    await expect(panel).toHaveAttribute('data-stay-colour', stay.id);
    const identity = panel.locator('[data-compact-calendar-stay]');
    await expect(identity).toHaveText(await panel.locator('[data-compact-stay-name]').innerText());
    expect(await identity.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe(stay.colour);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto('/listings/');
  const panel = page.locator('[data-compact-booking-panel]').first();
  for (const stay of stays) {
    await panel.locator('[data-compact-stay-menu] summary').click();
    await panel.locator(`[data-compact-stay-link="${stay.id}"]`).click();
    await expect(panel).toHaveAttribute('data-stay-colour', stay.id);
    await expect(panel.locator('[data-compact-calendar-stay]')).toHaveText(await panel.locator('[data-compact-stay-name]').innerText());
  }
});

test('selected calendar dates use the active stay colour and retain date labels', async ({ page }) => {
  await page.route('**/api/availability/**', route => route.fulfill({ json: { blocks: [] } }));
  await page.goto('/listings/event/');
  const panel = page.locator('[data-compact-booking-panel]').first();
  await panel.locator('[data-compact-date-trigger]').click();
  const calendar = panel.locator('[data-compact-date-calendar]');
  await expect(calendar.locator('[data-compact-calendar-availability]')).not.toHaveText('Loading current availability…');
  const dates = calendar.locator('[data-date]:not(:disabled)');
  await dates.first().click();
  const arrival = calendar.locator('.is-arrival');
  await expect(arrival).toHaveAttribute('aria-label', /arrival/i);
  await expect(arrival).toHaveCSS('background-color', 'rgb(243, 234, 247)');
  await expect(arrival).toHaveCSS('box-shadow', 'rgb(117, 67, 139) 0px 0px 0px 2px inset');
});
