import { defineConfig } from '@playwright/test';
import publicExperience from './playwright.landing-page.config';

export default defineConfig({
  ...publicExperience,
  testDir: './tests/minimum-stay-rules',
  outputDir: './test-results/minimum-stay-rules',
  use: { ...publicExperience.use, baseURL: 'http://127.0.0.1:8089' },
  reporter: [['list']],
  webServer: {
    command: 'npm run build && node --experimental-strip-types tests/support/minimum-stay-preview.mjs',
    url: 'http://127.0.0.1:8089/listings/cottage/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
