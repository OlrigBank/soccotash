import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { parse } from 'yaml';

const source = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const heroAssetUrl = new URL('../../public/media/images/listings/house.jpeg', import.meta.url);

test('the homepage uses the approved image-led hero with one direct booking action', async () => {
  const [homepage, content, asset] = await Promise.all([
    source('src/pages/index.astro'),
    source('src/content/pages/home.md'),
    stat(heroAssetUrl),
  ]);

  assert.ok(asset.size > 0, 'the approved hero asset must be present');
  assert.match(homepage, /class="home-hero"/);
  assert.match(homepage, /src="\/media\/images\/listings\/house\.jpeg"/);
  assert.match(homepage, /width="1440"/);
  assert.match(homepage, /height="1085"/);
  assert.match(homepage, /loading="eager"/);
  assert.match(homepage, /fetchpriority="high"/);
  const hero = homepage.match(/<section class="home-hero">([\s\S]*?)<\/section>/)?.[1] ?? '';
  assert.equal((hero.match(/class="home-direct-action"/g) ?? []).length, 1);
  assert.match(hero, /class="home-direct-action" href="\/book\/">Request a stay<\/a>/);
  assert.match(hero, /Book direct for our lowest price/);
  assert.doesNotMatch(hero, /View ways to stay/);
  assert.match(homepage, /<CompactBookingPanel[\s\S]*source="homepage"[\s\S]*\/>/);
  assert.match(homepage, /heading=""/);
  assert.match(homepage, /submitLabel="Check availability"/);
  assert.match(homepage, /id="ways-to-stay"/);
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  assert.ok(frontmatter, 'the homepage must contain YAML frontmatter');
  const pageContent = parse(frontmatter);
  assert.equal(pageContent.heroTitle, 'Secluded Victorian home in the heart of Kendal');
  assert.match(pageContent.heroText, /^Looking for easy access to the stunning Lake District/);
  assert.match(pageContent.heroText, /\n\nAnd for a stay that brings everyone together/);
  assert.match(pageContent.heroText, /sleeps up to 12 family and friends in comfort/);
  assert.equal(pageContent.heroFacts, undefined, 'the simplified homepage omits the optional facts strapline');
  assert.equal(pageContent.waysToStayGroupFit, undefined, 'the simplified homepage omits the optional group-fit introduction');
  assert.match(homepage, /class="home-hero__facts">\{page\.data\.heroFacts\}<\/p>/);
  assert.doesNotMatch(content, /Choose your dates and tell us who is coming/);
  assert.doesNotMatch(content, /waysToStayIntro:/);
  assert.doesNotMatch(content, /availibil|availble|accomodation|suites you/i);
});

test('the compact panel sits in one shared band between the hero and Ways to stay', async () => {
  const homepage = await source('src/pages/index.astro');
  const heroEnd = homepage.indexOf('</section>');
  const panel = homepage.indexOf('<CompactBookingPanel');
  const ways = homepage.indexOf('<section id="ways-to-stay"');
  assert.ok(panel > heroEnd && ways > panel);
  assert.match(homepage, /class="home-booking-band quick-check-band"[\s\S]*mobileDock=\{true\}/);
});

test('the homepage uses the shared centred shell without the persistent sidebar', async () => {
  const [homepage, layout, listing] = await Promise.all([
    source('src/pages/index.astro'),
    source('src/layouts/BaseLayout.astro'),
    source('src/pages/listings/index.astro'),
  ]);

  assert.match(homepage, /<BaseLayout[\s\S]*showSidebar=\{false\}/);
  assert.match(layout, /showSidebar = true/);
  assert.match(layout, /showSidebar \? 'has-sidebar' : 'no-sidebar'/);
  assert.match(layout, /\.page-grid\.no-sidebar\s*\{[\s\S]*grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(listing, /showSidebar=\{false\}/, 'public discovery pages should now share the landing-page shell');
});

test('the homepage follows Check availability with stay descriptions then photographic discovery', async () => {
  const homepage = await source('src/pages/index.astro');

  assert.match(homepage, /<HomeGallery \/>/);
  const ways = homepage.indexOf('<section id="ways-to-stay"');
  const gallery = homepage.indexOf('<HomeGallery />');
  assert.ok(ways >= 0 && gallery > ways, 'Ways to stay must precede photographic discovery');
  assert.match(homepage, /<h2>Choosing your stay<\/h2>[\s\S]*<ul class="ways-to-stay__descriptions"/);
  assert.doesNotMatch(homepage, /<ListingCard|<OfferingCard|Featured local guide/);
  assert.match(homepage, /kendalcastle\.png[\s\S]*Plan your stay[\s\S]*Our local guide/);
});

test('the suggested stay confirms availability without exposing quote details', async () => {
  const compactPanel = await source('src/components/CompactBookingPanel.astro');

  assert.match(compactPanel, /const suggestedStay = panel\.dataset\.autoSelectProperty === 'true'/);
  assert.match(compactPanel, /if \(!suggestedStay\) heading\.append\(total\)/);
  assert.match(compactPanel, /if \(body\.lines\?\.length && !suggestedStay\)/);
  assert.match(compactPanel, /if \(body\.estimatedPricing && !suggestedStay\)/);
  assert.doesNotMatch(compactPanel, /Suggested stay arrangement/);
  assert.match(compactPanel, /\.sort\(\(a, b\) => a\.maximumGuests - b\.maximumGuests\)/);
  assert.match(compactPanel, /for \(const candidate of candidates\)/);
  assert.doesNotMatch(compactPanel, /continueLink\('Reserve'\)/);
  assert.match(compactPanel, /quickTotalValue\.textContent = money\(guestTotalPence, currency\)/);
  assert.match(compactPanel, /submit\.textContent = requestPage \? 'Continue to your details' : 'Book'/);
  assert.match(compactPanel, /result\.hidden = true/);
  assert.match(compactPanel, /if \(quickTotal && body\.estimatedPricing\)/);
  assert.match(compactPanel, /renderSuggestedResult\([\s\S]*body\.estimatedPricing\.guestTotalPence/);
  assert.match(compactPanel, /You won't be charged yet/);
  assert.match(compactPanel, /Those dates are unavailable\. Please choose different dates\./);
  assert.match(compactPanel, /String\(date\.getUTCDate\(\)\)\.padStart\(2, '0'\)/);
});

test('the homepage hero preserves its crop and localises contrast behind the copy', async () => {
  const homepage = await source('src/pages/index.astro');

  assert.match(homepage, /aspect-ratio:\s*16 \/ 9/);
  assert.match(homepage, /object-fit:\s*cover/);
  assert.match(homepage, /object-position:\s*center 46%/);
  assert.match(homepage, /class="home-hero__copy"/);
  assert.match(homepage, /\.home-hero__copy\s*\{[\s\S]*background:\s*rgba\(19, 35, 27, 0\.66\)/);
  assert.doesNotMatch(homepage, /\.home-hero::after/);
  assert.match(homepage, /@media \(min-width: 700px\)/);
  assert.match(homepage, /@media \(min-width: 1000px\)[\s\S]*\.home-hero__content\s*\{[\s\S]*justify-content:\s*flex-start/);
  assert.match(homepage, /@media \(min-width: 1000px\)[\s\S]*\.home-hero__content\s*\{[\s\S]*padding:\s*0/);
  assert.match(homepage, /@media \(min-width: 1000px\)[\s\S]*\.home-hero__copy\s*\{[\s\S]*width:\s*27%[\s\S]*max-width:\s*21rem/);
});
