import { createHmac, randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';

export const BASE = process.env.LX_BASE_URL || 'http://127.0.0.1:6960';

/**
 * Sign in through the DEV-ONLY `dev-login` NextAuth credentials provider (NODE_ENV=development only).
 * Needs LX_DEV_LOGIN_CODE (the decrypted code; see CLAUDE.md "Local admin testing"). Returns false when unavailable
 * so specs can skip instead of failing.
 */
export async function devLogin(request: APIRequestContext): Promise<boolean> {
  const code = process.env.LX_DEV_LOGIN_CODE;
  if (!code) return false;
  const csrf = await (await request.get(`${BASE}/api/auth/csrf`)).json();
  const res = await request.post(`${BASE}/api/auth/callback/dev-login`, {
    form: { csrfToken: csrf.csrfToken, code, json: 'true' }, maxRedirects: 0,
  });
  if (res.status() >= 400) return false;
  const session = await (await request.get(`${BASE}/api/auth/session`)).json();
  return !!session?.user;
}

/** Stripe-style signed webhook body, for the entitlement flow (needs STRIPE_WEBHOOK_SECRET on both sides). */
export function stripeSigned(secret: string, orderId: string, amount: number, currency: string) {
  const body = JSON.stringify({
    id: `evt_${randomUUID()}`, type: 'checkout.session.completed',
    data: { object: { client_reference_id: orderId, payment_status: 'paid', amount_total: amount, currency: currency.toLowerCase(), payment_intent: 'pi_e2e' } },
  });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
  return { body, header: `t=${t},v1=${sig}` };
}
