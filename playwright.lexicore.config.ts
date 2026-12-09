import { defineConfig } from '@playwright/test';

// Runs against an ALREADY RUNNING dev/staging server (scratch DB), see tests/lexicore-e2e/lexicore.spec.ts.
export default defineConfig({
  testDir: './tests/lexicore-e2e',
  testMatch: ['**/*.spec.ts'],
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: process.env.LX_BASE_URL || 'http://127.0.0.1:6960',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined },
  },
});
