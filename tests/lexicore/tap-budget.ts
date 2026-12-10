import { expect, type Locator } from '@playwright/test';

/** Refuse to run against production: these specs click through real flows and inject session cookies. */
export function assertNotProd(baseURL: string | undefined) {
  if (!baseURL || /vh-beyondthehorizons\.org/i.test(baseURL)) {
    throw new Error('LexiCore funnel specs must not run against production. Set LX_BASE_URL to a local or preview server.');
  }
}

/** Counts every tap the test makes, so a budget can be asserted. Use tap.click() instead of locator.click(). */
export function tapCounter() {
  let taps = 0;
  return {
    get taps() { return taps; },
    async click(target: Locator) {
      await target.click();
      taps += 1;
    },
    expectWithin(budget: number, label: string) {
      expect(taps, `${label}: ${taps} taps, budget ${budget}`).toBeLessThanOrEqual(budget);
    },
  };
}
