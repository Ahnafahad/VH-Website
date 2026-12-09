/**
 * POST /api/payments/webhook/:provider  (stripe | razorpay | paystack | sslcommerz | revenuecat)
 * Verifies the provider signature over the RAW body first (401 on failure), then processes idempotently.
 * Returns 404 when the provider's env secrets are not configured, so nothing is enabled by default.
 * Always 200 after a verified event (even duplicates/ignored) so providers stop retrying.
 */
import { NextRequest, NextResponse } from 'next/server';
import { isProvider, providerEnabled, type Provider } from '@/lib/payments/config';
import { verifyStripe, verifyRazorpay, verifyPaystack, verifySslcommerz, verifyRevenueCat } from '@/lib/payments/signatures';
import { parseStripe, parseRazorpay, parsePaystack } from '@/lib/payments/parse';
import { validateSslcommerz } from '@/lib/payments/sslcommerz-validate';
import { processPayment, processRevenueCat } from '@/lib/payments/service';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const env = process.env;
  const raw = await req.text();
  const unauthorized = () => NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  const ok = (result: string) => NextResponse.json({ ok: true, result });
  const parseJson = () => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } };

  try {
    if (provider === 'revenuecat') {
      if (!env.REVENUECAT_WEBHOOK_AUTH) return NextResponse.json({ error: 'not found' }, { status: 404 });
      if (!verifyRevenueCat(req.headers.get('authorization'), env.REVENUECAT_WEBHOOK_AUTH)) return unauthorized();
      const body = parseJson();
      if (!body) return NextResponse.json({ error: 'bad body' }, { status: 400 });
      return ok(await processRevenueCat(body as { event?: Record<string, unknown> }));
    }

    if (!isProvider(provider) || !providerEnabled(provider)) return NextResponse.json({ error: 'not found' }, { status: 404 });
    const p: Provider = provider;

    if (p === 'sslcommerz') {
      const fields = Object.fromEntries(new URLSearchParams(raw)) as Record<string, string>;
      if (!verifySslcommerz(fields, env.SSLCOMMERZ_STORE_PASSWORD ?? '')) return unauthorized();
      // Signature is not enough: confirm with SSLCommerz (val_id) and use ITS tran_id/amount/currency.
      const validated = await validateSslcommerz(fields, env as Record<string, string | undefined>);
      return ok(await processPayment(p, validated));
    }

    let valid = false;
    if (p === 'stripe') valid = verifyStripe(raw, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET ?? '');
    if (p === 'razorpay') valid = verifyRazorpay(raw, req.headers.get('x-razorpay-signature'), env.RAZORPAY_WEBHOOK_SECRET ?? '');
    if (p === 'paystack') valid = verifyPaystack(raw, req.headers.get('x-paystack-signature'), env.PAYSTACK_SECRET_KEY ?? '');
    if (!valid) return unauthorized();

    const body = parseJson();
    if (!body) return NextResponse.json({ error: 'bad body' }, { status: 400 });
    const norm = p === 'stripe' ? parseStripe(body)
      : p === 'razorpay' ? parseRazorpay(body, req.headers.get('x-razorpay-event-id'))
      : parsePaystack(body);
    return ok(await processPayment(p, norm));
  } catch (e) {
    // 500 makes the provider retry; the unique event key keeps retries safe.
    console.error('[payments] webhook error', provider, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'processing failed' }, { status: 500 });
  }
}
