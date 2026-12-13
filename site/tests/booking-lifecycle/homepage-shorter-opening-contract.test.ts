import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { standardStays } from '../../src/lib/stay-presentation.ts';

const source = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('Ways to stay follows the hero and precedes photographic discovery', async () => {
  const homepage = await source('src/pages/index.astro');
  const heroEnd = homepage.indexOf('</section>');
  const waysStart = homepage.indexOf('<section id="ways-to-stay"');
  const waysEnd = homepage.indexOf('</section>', waysStart);
  const galleryStart = homepage.indexOf('<HomeGallery />');

  assert.ok(heroEnd >= 0 && waysStart > heroEnd, 'Ways to stay must follow the hero and compact panel');
  assert.match(homepage.slice(heroEnd, waysStart), /CompactBookingPanel/);
  assert.ok(galleryStart > waysEnd, 'photographic discovery must follow Ways to stay');
  assert.doesNotMatch(homepage.slice(heroEnd, waysStart), /class="prose"/);
  assert.match(homepage, /There are three predefined ways to stay at Olrig Bank/);
  assert.doesNotMatch(homepage.slice(waysStart, waysEnd), /<img/);
  assert.doesNotMatch(homepage, /places-grid/);
});

test('written stay descriptions retain the approved order, characteristics and help routes', async () => {
  const homepage = await source('src/pages/index.astro');

  assert.match(homepage, /<ul class="ways-to-stay__descriptions" aria-label="Ways to stay by party size">/);
  assert.match(homepage, /standardStays\.map\(\(stay\) => <li>/);
  assert.deepEqual(standardStays.map(({ name, maximumGuests, bedrooms, bathrooms }) => ({ name, maximumGuests, bedrooms, bathrooms })), [
    { name: 'Olrig Bank', maximumGuests: 8, bedrooms: 4, bathrooms: 2 },
    { name: 'Olrig Bank Max', maximumGuests: 12, bedrooms: 6, bathrooms: 3 },
    { name: 'Cottage at Olrig Bank', maximumGuests: 4, bedrooms: 2, bathrooms: 1 },
  ]);
  assert.match(standardStays[0].description, /Available throughout the year/);
  assert.match(homepage, /generally available only when the property owners are away from Kendal/);
  assert.match(homepage, /href="\/listings\/bespoke\/">Olrig Bank Bespoke<\/a>/);
  assert.match(homepage, /href="\/contact\/">ask Jenna to help you choose<\/a>/);
});

test('written descriptions replace the horizontally scrolling comparison table', async () => {
  const homepage = await source('src/pages/index.astro');
  const waysStart = homepage.indexOf('<section id="ways-to-stay"');
  const waysEnd = homepage.indexOf('</section>', waysStart);
  const descriptions = homepage.slice(waysStart, waysEnd);

  assert.match(descriptions, /<h3>Up to \{stay.maximumGuests\} guests/);
  assert.match(descriptions, /<p>\{stay.description\}<\/p>/);
  assert.match(descriptions, /Base price per night:/);
  assert.doesNotMatch(descriptions, /<table|ways-to-stay__table-scroll|tabindex="0"/);
});
