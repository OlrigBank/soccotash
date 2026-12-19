import { defineConfig } from '@playwright/test';
import publicExperience from './playwright.landing-page.config';

export default defineConfig({
  ...publicExperience,
  testDir: './tests/any-stay',
  outputDir: './test-results/any-stay',
  use: { ...publicExperience.use, baseURL: 'http://127.0.0.1:8091' },
  reporter: [['list']],
  webServer: {
    command: 'npm run build && node --experimental-strip-types tests/support/any-stay-preview.mjs',
    url: 'http://127.0.0.1:8091/listings/', reuseExistingServer: !process.env.CI, timeout: 120_000,
  },
});
