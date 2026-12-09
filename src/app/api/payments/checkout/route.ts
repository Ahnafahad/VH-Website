/**
 * POST /api/payments/checkout  { sku, provider? }  -> { url }
 * Creates a pending order and a hosted checkout at the provider. Disabled (404) unless the chosen provider's
 * env keys are all present. Provider defaults from the visitor's country; prices come from payments/config.ts
 * (client to confirm). The user is granted access only by the signed webhook, never by this route.
 */
import { NextRequest } from 'next/server';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireUser } from '@/lib/tests/route-helpers';
import { rateLimit } from '@/lib/rate-limit';
import { trackServerEvent } from '@/lib/telemetry';
import { SKUS, currencyForProvider, isProvider, providerEnabled, providerForCountry } from '@/lib/payments/config';
import { createOrder } from '@/lib/payments/service';
import { createProviderCheckout } from '@/lib/payments/checkout';

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const user = await requireUser();
    if (!(await rateLimit(`checkout:${user.id}`, 10, 3_600_000))) throw new ApiException('Too many attempts', 429);
    const body = (await req.json().catch(() => null)) as { sku?: unknown; provider?: unknown } | null;
    const sku = typeof body?.sku === 'string' ? body.sku : '';
    if (!SKUS[sku]) throw new ApiException('Unknown plan', 400);
    const provider = typeof body?.provider === 'string' && isProvider(body.provider)
      ? body.provider : providerForCountry(req.headers.get('x-vercel-ip-country'));
    if (!providerEnabled(provider)) throw new ApiException('Online payment is not available', 404);

    const currency = currencyForProvider(provider);
    const order = await createOrder(user.id, provider, sku, currency);
    if (!order) throw new ApiException('That plan is not sold in your region', 400);
    try {
      const url = await createProviderCheckout(provider, {
        orderId: order.id, amountMinor: order.amountMinor, currency, label: SKUS[sku].label,
        email: user.email, name: user.name ?? 'Student', baseUrl: req.nextUrl.origin,
      });
      void trackServerEvent('exam_pass_checkout_started', { sku, provider, currency, amountMinor: order.amountMinor }, user.id);
      return { url };
    } catch {
      throw new ApiException('Could not start checkout', 502);
    }
  });
}
