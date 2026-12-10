import { defineConfig } from '@playwright/test';

// LexiCore funnel tap-budget specs. Point LX_BASE_URL at a LOCAL or preview server, never production.
// Run: LX_BASE_URL=http://localhost:6974 npx playwright test -c playwright.lexicore.config.ts
export default defineConfig({
  testDir: './tests/lexicore',
  testMatch: ['**/*.spec.ts'],
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL: process.env.LX_BASE_URL || 'http://localhost:6974',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined },
  },
});
