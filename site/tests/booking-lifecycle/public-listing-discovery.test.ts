import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { standardStays } from '../../src/lib/stay-presentation.ts';

const source = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const listingPaths = ['/listings/olrig-bank/', '/listings/event/', '/listings/cottage/'];

test('the home page contains descriptive standard links to every accommodation', async () => {
  const homepage = await source('src/pages/index.astro');
  assert.deepEqual(standardStays.map(stay => `/listings/${stay.listingSlug}/`), listingPaths);
  assert.match(homepage, /href=\{`\/listings\/\$\{stay.listingSlug\}\/`\}>\{stay.name\}<\/a>/);
  assert.match(homepage, /Built in 1879 as a family home for George MacKay/);
});

test('public supporting pages provide crawlable contextual listing links', async () => {
  const [guestInformation, contact, localGuide] = await Promise.all([
    source('src/content/pages/guest-information.md'),
    source('src/content/pages/contact.md'),
    source('src/pages/local-guide/index.astro'),
  ]);

  for (const path of listingPaths) {
    assert.match(guestInformation, new RegExp(`\\]\\(${path}\\)`));
    assert.match(contact, new RegExp(`\\]\\(${path}\\)`));
    assert.match(localGuide, new RegExp(`href="${path}"`));
  }
  const publicLinks = [
    ...`${guestInformation}\n${contact}`.matchAll(/\]\((\/[^)]+)\)/g),
    ...localGuide.matchAll(/href="(\/[^"{]+)"/g),
  ].map((match) => match[1]);
  assert.doesNotMatch(publicLinks.join('\n'), /\/admin\/|\/booking\/manage\/|\/planner\//);
});

test('the shared public menu and sidebar retain the listings destination', async () => {
  const [layout, sideMenu] = await Promise.all([
    source('src/layouts/BaseLayout.astro'),
    source('src/components/SideMenu.astro'),
  ]);

  assert.match(layout, /class="mobile-site-menu"[\s\S]*href="\/listings\/"/);
  assert.doesNotMatch(layout, /class="top-nav[^"]*"/, 'the compact header must not duplicate navigation at desktop width');
  assert.match(sideMenu, /href="\/listings\/"/);
});
