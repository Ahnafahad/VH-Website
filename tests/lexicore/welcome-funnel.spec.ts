import { expect, test } from '@playwright/test';
import { assertNotProd, tapCounter } from './tap-budget';

/**
 * Flow 1: signed-out /lexicore welcome to the sign-in screen (the first study session starts after sign-in).
 * Needs a server with the vocab word bank seeded (the diagnostic pool and demo card come from the DB).
 *
 * Current budget (traced): 4 fixed taps (Show me, flip card, This is my card, Keep going) plus Good/Bad
 * answers in the diagnostic (time-boxed to 60 s or 5 wrong answers). Proposed target: 3 fixed taps.
 */
const FIXED_TAP_BUDGET = 4;
const DIAGNOSTIC_TAP_BUDGET = 40;

test('welcome funnel stays within its tap budget', async ({ page, baseURL }) => {
  assertNotProd(baseURL);
  const tap = tapCounter();
  await page.goto('/lexicore');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await tap.click(page.getByRole('button', { name: 'Show me' }));

  // Card stage: tap the card to flip, then confirm. (No demo word means a single "Start" button.)
  const start = page.getByRole('button', { name: 'Start', exact: true });
  if (await start.isVisible().catch(() => false)) {
    await tap.click(start);
  } else {
    await tap.click(page.getByText('Tap the card.').locator('xpath=following::*[@role="button" or self::button][1]'));
    await tap.click(page.getByRole('button', { name: 'This is my card' }));
  }

  // Diagnostic: answer Good until L's read appears.
  let answers = 0;
  const keepGoing = page.getByRole('button', { name: 'Keep going' });
  while (!(await keepGoing.isVisible().catch(() => false)) && answers < DIAGNOSTIC_TAP_BUDGET) {
    const good = page.getByRole('button', { name: 'Good', exact: true });
    if (await good.isVisible().catch(() => false)) { await good.click(); answers += 1; }
    else await page.waitForTimeout(200);
  }
  await expect(keepGoing).toBeVisible();

  await tap.click(keepGoing);
  await expect(page.getByRole('button', { name: /Continue with Google|Open in/ })).toBeVisible();

  tap.expectWithin(FIXED_TAP_BUDGET, 'fixed taps before sign-in');
  expect(answers, 'diagnostic answers').toBeLessThanOrEqual(DIAGNOSTIC_TAP_BUDGET);
});

test('a returning user can reach sign-in from the first screen', async ({ page, baseURL }) => {
  assertNotProd(baseURL);
  await page.goto('/lexicore');
  await expect(page.getByRole('button', { name: /Already have an account\? Sign in/ })).toBeVisible();
});
