import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/db', async () => (await import('@/lib/__tests__/test-db')).mockDbModule());
vi.mock('@/lib/telemetry', () => ({ trackServerEvent: vi.fn() }));

import { db, entitlements } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { planRevenueCat } from '../revenuecat';
import { processRevenueCat, hasLiveEntitlement } from '../service';

const NOW = new Date('2026-06-01T00:00:00Z');
const DAY = 86_400_000;
const ev = (o: Record<string, unknown>) => ({
  id: 'e1', type: 'INITIAL_PURCHASE', app_user_id: '42', product_id: 'lexicore_exam_pass_90d', store: 'PLAY_STORE',
  environment: 'PRODUCTION', expiration_at_ms: NOW.getTime() + 90 * DAY, purchased_at_ms: NOW.getTime(), ...o,
});

describe('planRevenueCat (H2)', () => {
  it('grants a production purchase mapped to a SKU', () => {
    expect(planRevenueCat(ev({}), NOW)).toMatchObject({ action: 'grant', userId: 42, sku: 'exam_pass_90d_global', source: 'play' });
  });
  it('rejects sandbox unless allowed', () => {
    expect(planRevenueCat(ev({ environment: 'SANDBOX' }), NOW).action).toBe('reject');
    expect(planRevenueCat(ev({ environment: 'SANDBOX' }), NOW, { allowSandbox: true }).action).toBe('grant');
    expect(planRevenueCat(ev({ environment: undefined }), NOW, { allowSandbox: true }).action).toBe('reject');
  });
  it('rejects unknown products and anonymous users', () => {
    expect(planRevenueCat(ev({ product_id: 'free_everything' }), NOW).action).toBe('reject');
    expect(planRevenueCat(ev({ app_user_id: '$RCAnonymousID:abc' }), NOW).action).toBe('reject');
  });
  it('never grants a time-limited SKU without an expiry, and caps absurd expiries', () => {
    expect(planRevenueCat(ev({ expiration_at_ms: undefined }), NOW).action).toBe('reject');
    const nr = planRevenueCat(ev({ type: 'NON_RENEWING_PURCHASE', expiration_at_ms: undefined }), NOW);
    expect(nr).toMatchObject({ action: 'grant', expiresAt: new Date(NOW.getTime() + 90 * DAY) });
    const far = planRevenueCat(ev({ expiration_at_ms: NOW.getTime() + 9999 * DAY }), NOW);
    expect(far.action === 'grant' && far.expiresAt!.getTime()).toBeLessThanOrEqual(NOW.getTime() + 97 * DAY);
  });
  it('maps refund, cancellation and expiration', () => {
    expect(planRevenueCat(ev({ type: 'REFUND' }), NOW).action).toBe('revoke');
    expect(planRevenueCat(ev({ type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT' }), NOW).action).toBe('revoke');
    expect(planRevenueCat(ev({ type: 'CANCELLATION', cancel_reason: 'UNSUBSCRIBE' }), NOW).action).toBe('shorten');
    expect(planRevenueCat(ev({ type: 'EXPIRATION' }), NOW)).toMatchObject({ action: 'shorten', to: NOW });
  });
});

describe('processRevenueCat revocation (H2)', () => {
  it('grants, then a refund revokes access; replay is a duplicate', async () => {
    const grant = ev({ id: 'g1', app_user_id: '7' });
    expect(await processRevenueCat({ event: grant }, NOW, {})).toBe('granted');
    expect(await processRevenueCat({ event: grant }, NOW, {})).toBe('duplicate');
    expect(await hasLiveEntitlement(7, NOW)).toBe(true);
    expect(await processRevenueCat({ event: ev({ id: 'r1', app_user_id: '7', type: 'REFUND' }) }, NOW, {})).toBe('granted');
    expect(await hasLiveEntitlement(7, NOW)).toBe(false);
    const [row] = await db.select().from(entitlements).where(eq(entitlements.userId, 7));
    expect(row.revokedAt).not.toBeNull();
  });
  it('expiration shortens the expiry to now', async () => {
    await processRevenueCat({ event: ev({ id: 'g2', app_user_id: '8' }) }, NOW, {});
    await processRevenueCat({ event: ev({ id: 'x2', app_user_id: '8', type: 'EXPIRATION', expiration_at_ms: NOW.getTime() }) }, NOW, {});
    expect(await hasLiveEntitlement(8, new Date(NOW.getTime() + 1000))).toBe(false);
  });
  it('a sandbox event grants nothing', async () => {
    expect(await processRevenueCat({ event: ev({ id: 's1', app_user_id: '9', environment: 'SANDBOX' }) }, NOW, {})).toBe('failed');
    expect(await hasLiveEntitlement(9, NOW)).toBe(false);
  });
});

describe('hasLiveEntitlement scope (M1)', () => {
  it('ignores future-dated and other-exam entitlements', async () => {
    await db.insert(entitlements).values({ userId: 20, source: 'manual', sku: 'x', startsAt: new Date(NOW.getTime() + DAY), expiresAt: null });
    expect(await hasLiveEntitlement(20, NOW)).toBe(false);
    await db.insert(entitlements).values({ userId: 21, source: 'cohort', sku: 'cohort_seat', examId: 5, startsAt: NOW, expiresAt: null, externalRef: 'c:21' });
    expect(await hasLiveEntitlement(21, NOW, 5)).toBe(true);
    expect(await hasLiveEntitlement(21, NOW, 6)).toBe(false);
  });
});
