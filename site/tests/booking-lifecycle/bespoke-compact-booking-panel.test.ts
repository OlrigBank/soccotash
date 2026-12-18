import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import YAML from 'yaml';

const source = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('the Bespoke listing is fixed to the administrator-priced arrangement', async () => {
  const [propertiesSource, listingTemplate] = await Promise.all([
    source('src/data/booking/properties.yml'),
    source('src/pages/listings/[slug].astro'),
  ]);
  const configuration = YAML.parse(propertiesSource) as {
    properties: Array<{ id: string; listingSlug: string; administratorPriced?: boolean }>;
  };
  const bespoke = configuration.properties.find((property) => property.id === 'bespoke-arrangement');

  assert.equal(bespoke?.listingSlug, 'bespoke');
  assert.equal(bespoke?.administratorPriced, true);
  assert.match(listingTemplate, /const bespokeListing = bookingProperty\?\.id === 'bespoke-arrangement'/);
  assert.match(listingTemplate, /bespokeListing \? 'Want to discuss your plans first\?'/);
});

test('Bespoke uses the shared quote outcome and exposes an enquiry when unpriced', async () => {
 const component=await source('src/components/CompactBookingPanel.astro');
 assert.match(component,/data-booking-outcome-guidance/);
 assert.match(component,/Contact Olrig Bank to enquire/);
 assert.doesNotMatch(component,/checkedQuote = \{ pricingAvailable: false, administratorPriced: true \}/);
});
