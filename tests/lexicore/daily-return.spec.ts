import { expect, test } from '@playwright/test';
import { assertNotProd, tapCounter } from './tap-budget';

/**
 * Flow 3: a returning, signed-in user opens the app, starts Today's card and finishes the flashcards.
 * Set LX_SESSION_COOKIE to a next-auth.session-token for a user in a LOCAL test database who finished
 * onboarding. Skipped when it is not set.
 *
 * Budget: 1 tap from Home to the first session screen, then at most 2 taps per card (flip + rate).
 */
const TAPS_HOME_TO_SESSION = 1;
const TAPS_PER_CARD = 2;

test('daily return loop stays within its tap budget', async ({ page, context, baseURL }) => {
  assertNotProd(baseURL);
  test.skip(!process.env.LX_SESSION_COOKIE, 'LX_SESSION_COOKIE not set');
  await context.addCookies([{ name: 'next-auth.session-token', value: process.env.LX_SESSION_COOKIE!, domain: new URL(baseURL!).hostname, path: '/' }]);
  await context.addInitScript(() => {
    localStorage.setItem('lx-dossier-' + new Date().toISOString().slice(0, 10), '1');
    localStorage.setItem('lx-dossier-introduced', '1');
  });
  const tap = tapCounter();

  await page.goto('/vocab/home');
  await expect(page.locator('.lx-next-action')).toBeVisible();
  await tap.click(page.locator('.lx-next-action button'));
  await page.waitForURL(/\/vocab\/(study|practice|review)/);
  tap.expectWithin(TAPS_HOME_TO_SESSION, 'home to first session screen');

  // Flashcards: flip, then rate "Got it" until the flip hint is gone (session complete).
  let cards = 0;
  const flipHint = page.getByText('Tap the card to reveal');
  while (await flipHint.isVisible().catch(() => false) && cards < 30) {
    await tap.click(flipHint.locator('xpath=preceding::*[@role="button"][1]'));
    await tap.click(page.getByRole('button', { name: /got it/i }));
    cards += 1;
  }
  tap.expectWithin(TAPS_HOME_TO_SESSION + cards * TAPS_PER_CARD, 'flashcard session');
});
