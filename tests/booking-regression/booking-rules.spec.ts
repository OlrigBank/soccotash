import { test, expect } from '@playwright/test';

test('Max proceeds to payment, promo codes do not force review, and explicit review is separate', async ({page}) => {
  await page.goto('/__rules-preview/');
  await page.getByRole('button',{name:'Continue to your details',exact:true}).click();
  await expect(page.locator('[data-progress-step="3"]')).toContainText('Make a payment');
  await page.getByLabel('Booker name').fill('Rule Example');
  await page.getByLabel('Booker email').fill('journey@example.test');
  await page.getByLabel('Promo code (optional)').fill('SUMMER');
  await expect(page.getByRole('button',{name:'Continue to payment',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'Continue to payment',exact:true}).click();
  await expect(page).toHaveURL(/\/payment\//);
  await page.goto('/__rules-preview/?mode=review');
  const continueStay=page.getByRole('button',{name:'Continue to your details',exact:true});
  await expect(page.locator('[data-compact-quick-total-value]')).toHaveText('£1,200.00');
  if(await continueStay.isVisible()) await continueStay.click();
  await expect(page.locator('[data-booking-contact]')).toBeVisible();
  await expect(page.locator('[data-progress-step="3"]')).toContainText('Review and send request');
  await page.getByLabel('Booker name').fill('Review Example');
  await page.getByLabel('Booker email').fill('journey@example.test');
  await page.getByRole('button',{name:'Continue to review',exact:true}).click();
  await page.getByRole('button',{name:'Request booking',exact:true}).click();
  await expect(page).toHaveURL(/\/booking\/manage\//);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('unavailable, unsuitable and unpriced stays cannot continue and offer recovery', async ({page}) => {
  await page.goto('/__rules-preview/?block=cottage');
  await expect(page.locator('[data-compact-booking-status]')).toContainText('unavailable');
  await expect(page.getByRole('button',{name:'Continue to your details',exact:true})).toHaveCount(0);
  await page.goto('/__rules-preview/?mode=unpriced');
  await expect(page.locator('[data-compact-booking-status]')).toContainText('published price is unavailable');
  const contact=page.getByRole('link',{name:'Contact Olrig Bank to enquire'});
  await expect(contact).toBeVisible(); await contact.focus();
  expect(await contact.evaluate(e=>getComputedStyle(e).outlineStyle)).toBe('solid');
  await expect(page.getByRole('button',{name:'Continue to your details',exact:true})).toHaveCount(0);
  await page.goto('/__rules-preview/?property=cottage');
  await page.locator('[data-compact-guests] summary').click();
  for(let i=0;i<3;i++)await page.getByRole('button',{name:'Add adults',exact:true}).click();
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await expect(page.locator('[data-compact-booking-status]')).toContainText('maximum of 4');
  await expect(page.getByRole('link',{name:'Compare other stays'})).toBeVisible();
});

test('review setting is draft-only and takes effect on publishing', async ({page}) => {
  await page.goto('/__admin-preview/');
  await page.goto('/admin/pricing/?property=whole-property');
  const setting=page.getByRole('checkbox',{name:'Require review before payment',exact:true});
  await expect(setting).toBeDisabled();
  await page.getByRole('button',{name:'Duplicate as draft',exact:true}).click();
  await expect(setting).toBeEnabled();await setting.check();
  await page.getByRole('button',{name:'Save booking setting',exact:true}).click();
  await expect(page.getByText('Booking setting saved in this draft. Publish the plan to make it live.',{exact:true})).toBeVisible();
  const input={propertyId:'whole-property',arrival:'2099-06-10',departure:'2099-06-14',adults:2};
  let response=await page.request.post('/api/quote/',{data:input});
  expect((await response.json()).bookingOutcome).toBe('payment');
  page.on('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Publish plan',exact:true}).click();
  await expect(setting).toBeDisabled();
  response=await page.request.post('/api/quote/',{data:input});
  expect((await response.json()).bookingOutcome).toBe('review');
});


test('Max edits exclude its own resources and a newly published review plan blocks stale acceptance', async ({page}) => {
  await page.goto('/__rules-preview/');
  await page.getByRole('button',{name:'Continue to your details',exact:true}).click();
  await page.getByLabel('Booker name').fill('Saved Max Example');
  await page.getByLabel('Booker email').fill('journey@example.test');
  await page.getByRole('button',{name:'Continue to payment',exact:true}).click();
  await expect(page).toHaveURL(/\/payment\//);
  const paymentUrl=page.url();
  await page.getByRole('link',{name:'Edit stay dates and guests',exact:true}).click();
  await expect(page.getByRole('button',{name:'Continue to your details',exact:true})).toBeVisible();
  await expect(page.locator('[data-compact-quick-total-value]')).toHaveText('£1,200.00');
  await page.goto('/__admin-preview/');
  await page.goto('/admin/pricing/?property=whole-property');
  await page.getByRole('button',{name:'Duplicate as draft',exact:true}).click();
  await page.getByRole('checkbox',{name:'Require review before payment',exact:true}).check();
  await page.getByRole('button',{name:'Save booking setting',exact:true}).click();
  await expect(page.getByText('Booking setting saved in this draft. Publish the plan to make it live.',{exact:true})).toBeVisible();
  page.on('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Publish plan',exact:true}).click();
  await expect(page.getByRole('checkbox',{name:'Require review before payment',exact:true})).toBeDisabled();
  await page.goto(paymentUrl+'?method=bank');
  await page.getByRole('checkbox',{name:/I have reviewed and accept/}).check();
  await page.getByRole('button',{name:'Request bank transfer details',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('has changed');
  await expect(page.getByText('Disposable preview account',{exact:true})).toHaveCount(0);
});

test('an incoming oversized party has accessible recovery in a contained dock', async ({browser,baseURL,page}) => {
  const context = await browser.newContext({viewport:page.viewportSize()!});
  try {
    const initial = await context.newPage();
    await initial.goto(`${baseURL}/listings/cottage/?adults=5&children=0&infants=0&arrival=2099-06-10&departure=2099-06-14`);
    await expect(initial.getByRole('navigation',{name:'Booking alternatives'})).toBeVisible();
    await expect(initial.locator('[data-compact-booking-status]')).toContainText('maximum of 4');
    await expect(initial.getByRole('link',{name:'Compare other stays'})).toHaveAttribute('href',/adults=5/);
    expect(await initial.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const enquiry = await initial.getByRole('link',{name:'Contact Olrig Bank to enquire'}).boundingBox();
    expect(enquiry!.height).toBeGreaterThanOrEqual(44);
  } finally { await context.close(); }
});
