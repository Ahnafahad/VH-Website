/**
 * Payments configuration (spec §6.2). Nothing here is active without env keys.
 *
 * ALL PRICES AND PROVIDER-PER-REGION CHOICES BELOW ARE DEFAULTS FROM THE SPEC:
 * CLIENT TO CONFIRM before launch. Amounts are in minor units (paisa / cents).
 */

export type Provider = 'stripe' | 'razorpay' | 'paystack' | 'sslcommerz';
export const PROVIDERS: readonly Provider[] = ['stripe', 'razorpay', 'paystack', 'sslcommerz'];

export interface Sku {
  id: string;
  label: string;
  days: number | null;            // null = no expiry
  prices: Record<string, number>; // currency -> minor units
}

export const SKUS: Record<string, Sku> = {
  // client to confirm
  exam_pass_90d_bd:     { id: 'exam_pass_90d_bd', label: '90-day exam pass (Bangladesh)', days: 90, prices: { BDT: 49900 } },
  exam_pass_90d_global: { id: 'exam_pass_90d_global', label: '90-day exam pass', days: 90, prices: { USD: 1499, INR: 99900, NGN: 2500000 } },
  annual:               { id: 'annual', label: 'Annual', days: 365, prices: { BDT: 149900, USD: 3999 } },
};

/**
 * RevenueCat store product id -> our SKU id (allowlist; anything else is rejected). CLIENT TO CONFIRM the
 * real store product ids. The SKU fixes the maximum access window; the store's expiry can only shorten it.
 */
export const REVENUECAT_PRODUCTS: Record<string, string> = {
  lexicore_exam_pass_90d: 'exam_pass_90d_global',
  lexicore_annual: 'annual',
};

/** Default provider by ISO country (client to confirm). */
export function providerForCountry(country: string | null | undefined): Provider {
  switch ((country ?? '').toUpperCase()) {
    case 'BD': return 'sslcommerz';
    case 'IN': return 'razorpay';
    case 'NG': case 'GH': case 'KE': case 'ZA': return 'paystack';
    default: return 'stripe';
  }
}

export function currencyForProvider(p: Provider): string {
  return { sslcommerz: 'BDT', razorpay: 'INR', paystack: 'NGN', stripe: 'USD' }[p];
}

export function skuPrice(skuId: string, currency: string): number | null {
  return SKUS[skuId]?.prices[currency] ?? null;
}

/** Env keys a provider needs for checkout AND webhooks; a provider is enabled only if all are present. */
const REQUIRED_ENV: Record<Provider, string[]> = {
  stripe: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
  razorpay: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
  paystack: ['PAYSTACK_SECRET_KEY'],
  sslcommerz: ['SSLCOMMERZ_STORE_ID', 'SSLCOMMERZ_STORE_PASSWORD'],
};

export function providerEnabled(p: Provider, env: Record<string, string | undefined> = process.env): boolean {
  return REQUIRED_ENV[p].every((k) => !!env[k]);
}

export function isProvider(v: string): v is Provider {
  return (PROVIDERS as readonly string[]).includes(v);
}
