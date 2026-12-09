/**
 * RevenueCat webhook decisions, pure (no DB). The service applies the returned plan.
 *
 * Rules (security review H2):
 *  - only PRODUCTION events, unless REVENUECAT_ALLOW_SANDBOX is set (TestFlight / licence testers are free);
 *  - product_id must be in the REVENUECAT_PRODUCTS allowlist; the SKU fixes the maximum window;
 *  - app_user_id must be our numeric user id (anonymous ids are rejected);
 *  - a non-lifetime SKU always gets an expiry (store expiry, capped to the SKU window; non-renewing
 *    purchases without a store expiry get the SKU duration from the purchase time);
 *  - REFUND (or CANCELLATION for customer support) revokes; EXPIRATION / other CANCELLATION shorten.
 */
import { REVENUECAT_PRODUCTS, SKUS } from './config';

export type RevenueCatPlan =
  | { action: 'ignore'; reason: string; userId: number | null; sku: string | null }
  | { action: 'reject'; reason: string; userId: number | null; sku: string | null }
  | { action: 'grant'; userId: number | null; sku: string | null; source: 'play' | 'appstore'; expiresAt: Date | null }
  | { action: 'revoke'; userId: number | null; sku: string | null; source: 'play' | 'appstore' }
  | { action: 'shorten'; userId: number | null; sku: string | null; source: 'play' | 'appstore'; to: Date };

export function revenuecatSandboxAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.REVENUECAT_ALLOW_SANDBOX === '1' || env.REVENUECAT_ALLOW_SANDBOX === 'true';
}

const GRANT = ['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE'];
const GRACE_MS = 7 * 86_400_000;
const DAY_MS = 86_400_000;

export function planRevenueCat(
  ev: Record<string, unknown>, now: Date = new Date(), opts: { allowSandbox?: boolean } = {},
): RevenueCatPlan {
  const type = typeof ev.type === 'string' ? ev.type : '';
  const appUser = typeof ev.app_user_id === 'string' ? ev.app_user_id : typeof ev.app_user_id === 'number' ? String(ev.app_user_id) : '';
  const userId = /^\d{1,12}$/.test(appUser) && Number(appUser) > 0 ? Number(appUser) : null;
  const skuId = typeof ev.product_id === 'string' ? REVENUECAT_PRODUCTS[ev.product_id] ?? null : null;
  const base = { userId, sku: skuId };
  const isGrant = GRANT.includes(type);
  const isEnd = type === 'REFUND' || type === 'CANCELLATION' || type === 'EXPIRATION';
  if (!isGrant && !isEnd) return { action: 'ignore', reason: 'event type not handled', ...base };

  if (ev.environment !== 'PRODUCTION' && !(ev.environment === 'SANDBOX' && opts.allowSandbox)) {
    return { action: 'reject', reason: `environment ${String(ev.environment ?? 'missing')} not accepted`, ...base };
  }
  const source = ev.store === 'PLAY_STORE' ? 'play' : ev.store === 'APP_STORE' ? 'appstore' : null;
  if (!source) return { action: 'reject', reason: 'unsupported store', ...base };
  if (userId === null) return { action: 'reject', reason: 'app_user_id is not a user id', ...base };
  if (!skuId || !SKUS[skuId]) return { action: 'reject', reason: 'product not in SKU allowlist', ...base };
  const sku = SKUS[skuId];
  const expMs = typeof ev.expiration_at_ms === 'number' && Number.isFinite(ev.expiration_at_ms) ? ev.expiration_at_ms : null;
  const nowMs = now.getTime();
  const purchasedMs = typeof ev.purchased_at_ms === 'number' && Number.isFinite(ev.purchased_at_ms)
    ? Math.min(ev.purchased_at_ms, nowMs) : nowMs;

  if (isGrant) {
    if (sku.days === null) return { action: 'grant', ...base, source, expiresAt: null };
    let exp = expMs;
    if (exp === null && type === 'NON_RENEWING_PURCHASE') exp = purchasedMs + sku.days * DAY_MS;
    if (exp === null) return { action: 'reject', reason: 'no expiry for a time-limited SKU', ...base };
    exp = Math.min(exp, purchasedMs + sku.days * DAY_MS + GRACE_MS);
    if (exp <= nowMs) return { action: 'reject', reason: 'already expired', ...base };
    return { action: 'grant', ...base, source, expiresAt: new Date(exp) };
  }

  const refunded = type === 'REFUND' || (type === 'CANCELLATION' && ev.cancel_reason === 'CUSTOMER_SUPPORT');
  if (refunded) return { action: 'revoke', ...base, source };
  if (type === 'CANCELLATION' && expMs === null) return { action: 'ignore', reason: 'cancellation without expiry', ...base };
  // EXPIRATION ends access now (or at the store's earlier expiry); CANCELLATION keeps access until the store expiry.
  const to = type === 'EXPIRATION' ? Math.min(expMs ?? nowMs, nowMs) : (expMs as number);
  return { action: 'shorten', ...base, source, to: new Date(to) };
}
