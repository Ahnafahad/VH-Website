// Usage: node design-lab/lms/tools/shots.mjs [baseUrl=http://localhost:6960]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const base = process.argv[2] || 'http://localhost:6960';
const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../shots');
mkdirSync(outDir, { recursive: true });

const states = (process.env.STATES || 'empty,normal,heavy').split(',');
const widths = [390, 768, 1440];

const leaderboard = {
  batch: { name: 'IBA 2026-27' },
  boards: {
    latestTest: {
      testTitle: 'IBA Mock 5',
      entries: [
        { rank: 1, userId: 7, displayName: 'Nusrat J.', value: 91 },
        { rank: 2, userId: 8, displayName: 'Rafiul Islam', value: 88.5 },
        { rank: 3, userId: 9, displayName: 'Sabrina A.', value: 85 },
        { rank: 4, userId: 10, displayName: 'Tanvir H.', value: 80 },
        { rank: 5, userId: 11, displayName: 'Mehzabin K.', value: 77.5 },
        { rank: 14, userId: 1, displayName: 'Tahmid Rahman', value: 71.5 },
      ],
    },
  },
};

// Playwright's bundled browser revision may differ from what is preinstalled;
// set PW_CHROMIUM=/path/to/chrome to override.
const browser = await chromium.launch(
  process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
);
const log = [];
for (const state of states) {
  for (const width of widths) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    await page.route('**/api/**', (route) => {
      const url = route.request().url();
      if (url.includes('/api/leaderboard')) {
        return route.fulfill({ json: leaderboard });
      }
      return route.fulfill({ json: {} });
    });
    await page.goto(`${base}/dev/lms-preview?state=${state}`, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForTimeout(1500); // let staggered entrance animations settle
    await page.screenshot({ path: path.join(outDir, `${state}-${width}.png`), fullPage: true });
    log.push(`## ${state}-${width}: ${errs.length} console error(s)`, ...errs.map((e) => `  ${e}`));
    await ctx.close();
  }
}
await browser.close();
writeFileSync(path.join(outDir, 'console.txt'), log.join('\n') + '\n');
console.log(log.join('\n'));
