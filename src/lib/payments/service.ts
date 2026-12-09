/**
 * Payments service: live-entitlement check, idempotent webhook processing, checkout order creation.
 * Degrades safely when the §6.2 tables are not pushed yet (isMissingSchemaError).
 */
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { db, entitlements, paymentEvents, checkoutOrders } from '@/lib/db';
import { isMissingSchemaError } from '@/lib/vocab/exams/flag';
import { trackServerEvent } from '@/lib/telemetry';
import { SKUS, skuPrice, type Provider } from './config';
import { expiryFor, type NormalizedPayment } from './parse';

/** Additive read used by plan.ts isUnlimited: any non-revoked, started, unexpired entitlement. */
export async function hasLiveEntitlement(userId: number, now: Date = new Date()): Promise<boolean> {
  try {
    const [row] = await db.select({ id: entitlements.id }).from(entitlements)
      .where(and(
        eq(entitlements.userId, userId),
        isNull(entitlements.revokedAt),
        or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, now)),
      )).limit(1);
    return !!row;
  } catch (e) {
    if (isMissingSchemaError(e)) return false;
    throw e;
  }
}

export async function createOrder(userId: number, provider: Provider, skuId: string, currency: string) {
  const amount = skuPrice(skuId, currency);
  if (amount === null) return null;
  const id = randomBytes(16).toString('base64url');
  await db.insert(checkoutOrders).values({ id, userId, provider, sku: skuId, amountMinor: amount, currency });
  return { id, amountMinor: amount, currency };
}

/**
 * RevenueCat stub (Play / App Store). `app_user_id` must be set to our numeric user id by the app.
 * Grants on purchase/renewal events with the store's expiry; idempotent on the RevenueCat event id.
 * Product-to-SKU mapping and refund/expiry revocation are not wired yet (see PROGRESS).
 */
export async function processRevenueCat(body: { event?: Record<string, unknown> }, now: Date = new Date()): Promise<ProcessResult> {
  const ev = body.event ?? {};
  const eventId = typeof ev.id === 'string' ? ev.id : '';
  const type = typeof ev.type === 'string' ? ev.type : '';
  if (!eventId) return 'ignored';
  const userId = Number(ev.app_user_id);
  const grants = ['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE'].includes(type);
  const store = ev.store === 'PLAY_STORE' ? 'play' : ev.store === 'APP_STORE' ? 'appstore' : null;
  const expMs = typeof ev.expiration_at_ms === 'number' ? ev.expiration_at_ms : null;
  return db.transaction(async (tx) => {
    const ins = await tx.insert(paymentEvents).values({
      provider: 'revenuecat', providerEventId: eventId, eventType: type,
      userId: Number.isInteger(userId) && userId > 0 ? userId : null,
      sku: typeof ev.product_id === 'string' ? ev.product_id : null, status: 'received',
    }).onConflictDoNothing().returning({ id: paymentEvents.id });
    if (ins.length === 0) return 'duplicate' as const;
    const mark = (status: string, detail?: string) =>
      tx.update(paymentEvents).set({ status, detail: detail ?? null }).where(eq(paymentEvents.id, ins[0].id));
    if (!grants) { await mark('ignored', 'event type not a grant'); return 'ignored' as const; }
    if (!Number.isInteger(userId) || userId <= 0 || !store || typeof ev.product_id !== 'string') {
      await mark('failed', 'missing user, store or product'); return 'failed' as const;
    }
    await tx.insert(entitlements).values({
      userId, source: store, sku: ev.product_id, startsAt: now,
      expiresAt: expMs ? new Date(expMs) : null, externalRef: `rc:${eventId}`,
    }).onConflictDoNothing();
    await mark('granted');
    return 'granted' as const;
  });
}

export type ProcessResult = 'granted' | 'duplicate' | 'ignored' | 'failed';

/**
 * Idempotent: the (provider, eventId) unique index admits an event once. Grants only when the payment is
 * completed, the order exists for this provider, and amount+currency match what we charged.
 */
export async function processPayment(provider: Provider, p: NormalizedPayment, now: Date = new Date()): Promise<ProcessResult> {
  if (!p.eventId) return 'ignored';
  let granted: { userId: number; sku: string } | null = null;
  const result = await db.transaction(async (tx) => {
    const [order] = p.orderId ? await tx.select().from(checkoutOrders).where(eq(checkoutOrders.id, p.orderId)).limit(1) : [];
    const ins = await tx.insert(paymentEvents).values({
      provider, providerEventId: p.eventId, eventType: p.eventType, userId: order?.userId ?? null,
      sku: order?.sku ?? null, amountMinor: p.amountMinor, currency: p.currency, status: 'received',
    }).onConflictDoNothing().returning({ id: paymentEvents.id });
    if (ins.length === 0) return 'duplicate' as const;
    const evId = ins[0].id;
    const mark = (status: string, detail?: string) =>
      tx.update(paymentEvents).set({ status, detail: detail ?? null }).where(eq(paymentEvents.id, evId));

    if (!p.paid) { await mark('ignored', 'not a completed payment'); return 'ignored' as const; }
    if (!order || order.provider !== provider) { await mark('failed', 'unknown order'); return 'failed' as const; }
    if (order.amountMinor !== p.amountMinor || order.currency !== p.currency) {
      await mark('failed', `amount/currency mismatch: expected ${order.amountMinor} ${order.currency}`);
      return 'failed' as const;
    }
    const sku = SKUS[order.sku];
    if (!sku) { await mark('failed', 'unknown sku'); return 'failed' as const; }

    await tx.update(checkoutOrders).set({ status: 'paid', paidAt: now, providerRef: p.providerRef }).where(eq(checkoutOrders.id, order.id));
    await tx.insert(entitlements).values({
      userId: order.userId, source: provider, sku: order.sku, startsAt: now,
      expiresAt: expiryFor(sku.days, now), externalRef: `order:${order.id}`,
    }).onConflictDoNothing();
    await mark('granted');
    granted = { userId: order.userId, sku: order.sku };
    return 'granted' as const;
  });
  const g = granted as { userId: number; sku: string } | null;   // assigned inside the transaction callback
  if (g) void trackServerEvent('exam_pass_converted', { provider, sku: g.sku, amountMinor: p.amountMinor, currency: p.currency }, g.userId);
  return result;
}
