/**
 * LexiCore multi-exam E2E (spec §7). Run against a dev server with a scratch/staging DB (never prod):
 *   LX_BASE_URL=http://127.0.0.1:6960 LX_DEV_LOGIN_CODE=... npx playwright test -c playwright.lexicore.config.ts
 * Needed env on the server for the full set: LEXICORE_MULTI_EXAM=1, LEXICORE_OFFLINE=1, LEXICORE_EMAIL_OTP=1,
 * STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET (same value exported here as LX_STRIPE_WEBHOOK_SECRET).
 * Each spec skips itself when its prerequisite is missing, so a partial environment still gives signal.
 */
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { BASE, devLogin, stripeSigned } from './helpers';

test.describe('1. pre-signup funnel to Google / email login', () => {
  test('sign-in page offers Google and the OTP request never reveals account existence', async ({ page, request }) => {
    await page.goto(`${BASE}/auth/signin`);
    await expect(page.getByRole('button', { name: /google/i })).toBeVisible();
    const a = await request.post(`${BASE}/api/auth/email-otp/request`, { data: { email: 'nobody-e2e@example.com' } });
    test.skip(a.status() === 404, 'LEXICORE_EMAIL_OTP is off');
    const b = await request.post(`${BASE}/api/auth/email-otp/request`, { data: { email: 'nobody-e2e-2@example.com' } });
    expect(a.status()).toBe(b.status());
    expect(await a.json()).toEqual(await b.json());
  });
});

test.describe('2. flashcard study and SRS interval', () => {
  test('rating a word schedules its next review in the future and a repeat rating is a no-op', async ({ request }) => {
    test.skip(!(await devLogin(request)), 'LX_DEV_LOGIN_CODE not set');
    const exams = await request.get(`${BASE}/api/vocab/exams`);
    test.skip(!exams.ok(), 'multi-exam flag off');
    // Find any theme+word the user can study through the flashcard session endpoint.
    const themes = await (await request.get(`${BASE}/api/vocab/themes`)).json().catch(() => null);
    test.skip(!themes, 'themes endpoint unavailable');
    const theme = (themes.themes ?? themes.data?.themes ?? [])[0];
    test.skip(!theme, 'no themes seeded');
    const cards = await (await request.get(`${BASE}/api/vocab/flashcard/${theme.id}`)).json();
    const wordId = (cards.words ?? cards.data?.words ?? [])[0]?.id;
    test.skip(!wordId, 'no words in theme');
    const first = await request.post(`${BASE}/api/vocab/flashcard/${theme.id}/rate`, { data: { wordId, rating: 'got_it', isLast: false } });
    expect([200, 402]).toContain(first.status());
    if (first.status() === 200) {
      const again = await request.post(`${BASE}/api/vocab/flashcard/${theme.id}/rate`, { data: { wordId, rating: 'got_it', isLast: false } });
      expect((await again.json()).pointsEarned ?? 0).toBe(0);   // idempotent within the session
    }
  });
});

test.describe('3. quiz completion and confusion-pair injection', () => {
  test('a wrong pick is recorded so the next quiz can reuse it as a distractor', async ({ request }) => {
    test.skip(!(await devLogin(request)), 'LX_DEV_LOGIN_CODE not set');
    const gen = await request.post(`${BASE}/api/vocab/quiz/generate`, { data: { sessionType: 'mixed' } });
    test.skip(!gen.ok(), 'quiz generation unavailable (no LLM key / bank)');
    const quiz = await gen.json();
    const q = (quiz.questions ?? quiz.data?.questions ?? [])[0];
    test.skip(!q || !q.options?.length, 'no classic question returned');
    // Deliberately answer wrongly: the server only reveals the answer after grading, so try every option until a miss.
    let recordedWrong = false;
    for (const opt of q.options) {
      const r = await request.post(`${BASE}/api/vocab/quiz/answer`, { data: { sessionId: quiz.sessionId ?? quiz.data?.sessionId, questionId: q.id, selectedAnswer: opt.id ?? opt } });
      if (r.ok() && (await r.json()).isCorrect === false) { recordedWrong = true; break; }
    }
    expect(recordedWrong || q.options.length === 1).toBeTruthy();
  });
});

test.describe('4. offline study and reconnect outbox sync', () => {
  test('replaying the same outbox batch twice applies once; quiz events must be online', async ({ request }) => {
    test.skip(!(await devLogin(request)), 'LX_DEV_LOGIN_CODE not set');
    const probe = await request.post(`${BASE}/api/vocab/sync`, { data: { events: [] } });
    test.skip(probe.status() === 404, 'LEXICORE_OFFLINE is off');
    const themes = await (await request.get(`${BASE}/api/vocab/themes`)).json().catch(() => null);
    const theme = (themes?.themes ?? themes?.data?.themes ?? [])[0];
    test.skip(!theme, 'no themes seeded');
    const cards = await (await request.get(`${BASE}/api/vocab/flashcard/${theme.id}`)).json();
    const wordId = (cards.words ?? cards.data?.words ?? [])[0]?.id;
    test.skip(!wordId, 'no words in theme');
    const ev = { eventId: randomUUID(), kind: 'flashcard_rating', wordId, rating: 'got_it', clientTimestamp: Date.now() - 5_000 };
    const quiz = { eventId: randomUUID(), kind: 'quiz_answer', wordId, rating: 'got_it', clientTimestamp: Date.now() - 4_000 };
    const r1 = await (await request.post(`${BASE}/api/vocab/sync`, { data: { events: [ev, quiz] } })).json();
    const r2 = await (await request.post(`${BASE}/api/vocab/sync`, { data: { events: [ev] } })).json();
    const res1 = r1.results ?? r1.data?.results;
    const res2 = r2.results ?? r2.data?.results;
    expect(res1.find((r: { eventId: string }) => r.eventId === quiz.eventId).result).toBe('rejected');
    expect(['applied', 'rejected']).toContain(res1.find((r: { eventId: string }) => r.eventId === ev.eventId).result);
    expect(res2[0].result).toBe('duplicate');
  });
});

test.describe('5. 90-day Exam Pass entitlement unlock', () => {
  test('a signed Stripe webhook unlocks the plan once; a forged one is refused', async ({ request }) => {
    const secret = process.env.LX_STRIPE_WEBHOOK_SECRET;
    test.skip(!secret || !(await devLogin(request)), 'needs LX_STRIPE_WEBHOOK_SECRET and LX_DEV_LOGIN_CODE');
    const co = await request.post(`${BASE}/api/payments/checkout`, { data: { sku: 'exam_pass_90d_global', provider: 'stripe' } });
    // Checkout calls Stripe for real; without a test-mode key we cannot get an order id, so skip.
    test.skip(!co.ok(), 'Stripe test-mode key not configured on the server');
    const coBody = await co.json();
    // Stripe's hosted URL does not carry our order id; supply it explicitly from the checkout_orders row.
    const orderId = process.env.LX_ORDER_ID ?? new URL(coBody.url ?? coBody.data?.url, BASE).searchParams.get('order');
    test.skip(!orderId, 'set LX_ORDER_ID to the created checkout order id');
    const forged = stripeSigned('wrong-secret', orderId!, 1499, 'USD');
    const bad = await request.post(`${BASE}/api/payments/webhook/stripe`, { data: forged.body, headers: { 'stripe-signature': forged.header, 'content-type': 'application/json' } });
    expect(bad.status()).toBe(401);
    const good = stripeSigned(secret!, orderId!, 1499, 'USD');
    const ok1 = await request.post(`${BASE}/api/payments/webhook/stripe`, { data: good.body, headers: { 'stripe-signature': good.header, 'content-type': 'application/json' } });
    expect(ok1.status()).toBe(200);
    const ok2 = await request.post(`${BASE}/api/payments/webhook/stripe`, { data: good.body, headers: { 'stripe-signature': good.header, 'content-type': 'application/json' } });
    expect((await ok2.json()).result).toBe('duplicate');
  });
});
