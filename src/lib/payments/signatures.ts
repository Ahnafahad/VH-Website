/**
 * Webhook signature verification, pure (no DB). Each follows the provider's documented scheme.
 * Always pass the RAW request body string, never re-serialised JSON.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

function safeEq(a: string, b: string): boolean {
  const x = Buffer.from(a); const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
const hmac = (alg: 'sha256' | 'sha512', key: string, data: string) => createHmac(alg, key).update(data, 'utf8').digest('hex');

/** Stripe: header `t=<unix>,v1=<hex>[,v1=...]`; signed payload `${t}.${body}`, HMAC-SHA256 with the endpoint secret; 5 min tolerance. */
export function verifyStripe(rawBody: string, header: string | null, secret: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300): boolean {
  if (!header || !secret) return false;
  const parts = header.split(',').map((p) => p.trim().split('='));
  const t = parts.find(([k]) => k === 't')?.[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || sigs.length === 0 || !/^\d+$/.test(t)) return false;
  if (Math.abs(nowSec - Number(t)) > toleranceSec) return false;
  const expected = hmac('sha256', secret, `${t}.${rawBody}`);
  return sigs.some((s) => safeEq(s, expected));
}

/** Razorpay: `X-Razorpay-Signature` = HMAC-SHA256 hex of the raw body with the webhook secret. */
export function verifyRazorpay(rawBody: string, signature: string | null, webhookSecret: string): boolean {
  if (!signature || !webhookSecret) return false;
  return safeEq(signature, hmac('sha256', webhookSecret, rawBody));
}

/** Paystack: `X-Paystack-Signature` = HMAC-SHA512 hex of the raw body with the secret key. */
export function verifyPaystack(rawBody: string, signature: string | null, secretKey: string): boolean {
  if (!signature || !secretKey) return false;
  return safeEq(signature, hmac('sha512', secretKey, rawBody));
}

/**
 * SSLCommerz IPN: take the fields named in `verify_key` (comma list), add `store_passwd` = md5(store password),
 * sort keys alphabetically, join as `k=v&k=v`, md5 the string, compare with `verify_sign`.
 * The signed key list is attacker-chosen, so the signature only counts if it COVERS tran_id, status, amount,
 * val_id and a currency field (security review M2). The route then still calls the validation API (val_id).
 */
export const SSLCOMMERZ_REQUIRED_SIGNED = ['tran_id', 'status', 'amount', 'val_id'] as const;

export function sslcommerzSignedFieldsOk(keys: string): boolean {
  const set = new Set(keys.split(',').map((k) => k.trim()));
  return SSLCOMMERZ_REQUIRED_SIGNED.every((k) => set.has(k)) && (set.has('currency_type') || set.has('currency'));
}

export function verifySslcommerz(fields: Record<string, string>, storePassword: string): boolean {
  const { verify_sign: sign, verify_key: keys } = fields;
  if (!sign || !keys || !storePassword) return false;
  if (!sslcommerzSignedFieldsOk(keys)) return false;
  const picked: Record<string, string> = {};
  for (const k of keys.split(',')) picked[k] = fields[k] ?? '';
  picked.store_passwd = createHash('md5').update(storePassword).digest('hex');
  const str = Object.keys(picked).sort().map((k) => `${k}=${picked[k]}`).join('&');
  return safeEq(sign.toLowerCase(), createHash('md5').update(str).digest('hex'));
}

/** RevenueCat: the Authorization header must equal the secret configured in the dashboard (plain or `Bearer <secret>`). */
export function verifyRevenueCat(authHeader: string | null, secret: string): boolean {
  if (!authHeader || !secret) return false;
  return safeEq(authHeader.replace(/^Bearer\s+/i, ''), secret);
}
