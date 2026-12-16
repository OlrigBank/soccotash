import { test, expect } from '@playwright/test';

test('generic footer retains navigation, contact links and inline request', async ({ page }) => {
  await page.goto('/contact/');
  const footer = page.locator('.site-footer');
  await expect(footer.getByRole('link', { name: 'Request a stay', exact: true })).toHaveAttribute('href', '/book/');
  await expect(footer).toContainText('It will always be the cheapest way to get a reservation');
  await expect(footer).toContainText('Request a stay or make contact in one of the ways given here.');
  await expect(footer.getByRole('link', { name: 'Telephone:' })).toHaveAttribute('href', 'tel:+447340035507');
  await expect(footer.getByRole('link', { name: 'WhatsApp:' })).toHaveAttribute('href', 'https://wa.me/447340035507');
  expect(await footer.locator('nav a').allTextContents()).toEqual(['Home', 'Guest reviews', 'Ways to stay', 'Guest information', 'Local guide', 'Contact']);
  await footer.locator('.footer-request-link').focus();
  await page.keyboard.press('Tab');
  await expect(footer.getByRole('link', { name: 'Telephone:' })).toBeFocused();
  await expect(footer.getByRole('link', { name: 'Email:' })).toHaveAttribute('href', 'mailto:olrig.bank@gmail.com');
  await expect(page.locator('main').getByRole('heading', { name: 'Contact Jenna' })).toHaveCount(0);
  await expect(footer.locator('.footer-book-direct .footer-contact')).toHaveCount(1);
  await expect(footer.locator('nav .footer-contact')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const [slug, id, name] of [
  ['olrig-bank', 'main-house', 'Olrig Bank'],
  ['cottage', 'cottage', 'Cottage at Olrig Bank'],
  ['event', 'whole-property', 'Olrig Bank Max'],
  ['bespoke', 'bespoke-arrangement', 'Request a bespoke stay'],
]) {
  test(`footer continues with the property from ${slug}`, async ({ page }) => {
    await page.goto(`/listings/${slug}/`);
    const link = page.locator('.footer-request-link');
    await expect(link).toHaveAttribute('href', `/book/?propertyId=${id}`);
    await expect(link).toHaveAccessibleName(`Request a stay — ${name}`);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/book/\\?propertyId=${id}$`));
    await expect(page.locator('.footer-book-direct')).toBeVisible();
    await expect(page.locator('.site-footer nav')).toBeVisible();
    await expect(page.locator('.site-footer .footer-contact')).toBeVisible();
    await expect(page.locator('[name="propertyId"]').first()).toHaveValue(id);
    await expect(page.locator('[data-compact-stay-name]')).toHaveText(name);
  });
}

for (const path of ['/', '/listings/', '/guest-information/', '/book/', '/plaque/', '/welcome/']) {
  test(`consistent public footer on ${path}`, async ({ page }) => {
    await page.goto(path);
    const footer = page.locator('.site-footer');
    await expect(footer.locator('.footer-book-direct')).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Request a stay', exact: true })).toHaveAttribute('href', '/book/');
    await expect(footer.getByText('Check availability', { exact: true })).toHaveCount(0);
    await expect(footer.locator('button')).toHaveCount(0);
    expect(await footer.evaluate(el => getComputedStyle(el).position)).not.toBe('fixed');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
