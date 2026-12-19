import { defineConfig } from '@playwright/test';
const origin = `http://127.0.0.1:${process.env.PUBLIC_JOURNEY_PREVIEW_PORT || 8087}`;
export default defineConfig({
  testDir: './tests/booking-regression', testMatch: 'public-booking-journey.spec.ts',
  workers: 1, timeout: 60_000, reporter: [['list']], outputDir: './test-results/public-booking-journey',
  use: { baseURL: origin, locale: 'en-GB', reducedMotion: 'reduce' },
  webServer: { command: 'npm run build && REQUEST_PREVIEW_PUBLIC_JOURNEY=yes node tests/support/request-journey-preview.mjs',
    url: `${origin}/`, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 } } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
