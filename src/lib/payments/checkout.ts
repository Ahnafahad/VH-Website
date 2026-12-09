/**
 * Hosted-checkout creation per provider. Returns the URL to redirect the user to.
 * Our checkout_orders.id is passed through each provider's reference field so the webhook can map back.
 * Request shapes follow each provider's public docs; verify each in the provider's sandbox before going live.
 */
import type { Provider } from './config';

export interface CheckoutInput {
  orderId: string; amountMinor: number; currency: string; label: string;
  email: string; name: string; baseUrl: string;
}

async function jsonOrThrow(res: Response, what: string): Promise<Record<string, unknown>> {
  const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(`${what} failed (${res.status})`);
  return j;
}

export async function createProviderCheckout(p: Provider, i: CheckoutInput, env = process.env): Promise<string> {
  const back = `${i.baseUrl}/vocab/upgrade?order=${encodeURIComponent(i.orderId)}`;
  switch (p) {
    case 'stripe': {
      const f = new URLSearchParams({
        mode: 'payment', client_reference_id: i.orderId, customer_email: i.email,
        success_url: `${back}&status=success`, cancel_url: `${back}&status=cancelled`,
        'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': i.currency.toLowerCase(),
        'line_items[0][price_data][unit_amount]': String(i.amountMinor), 'line_items[0][price_data][product_data][name]': i.label,
      });
      const j = await jsonOrThrow(await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST', headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: f,
      }), 'Stripe checkout');
      return String(j.url);
    }
    case 'razorpay': {
      const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const j = await jsonOrThrow(await fetch('https://api.razorpay.com/v1/payment_links', {
        method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: i.amountMinor, currency: i.currency, reference_id: i.orderId, description: i.label,
          customer: { name: i.name, email: i.email }, notes: { order_id: i.orderId },
          callback_url: `${back}&status=success`, callback_method: 'get',
        }),
      }), 'Razorpay payment link');
      return String(j.short_url);
    }
    case 'paystack': {
      const j = await jsonOrThrow(await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST', headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: i.email, amount: i.amountMinor, currency: i.currency, reference: i.orderId, callback_url: `${back}&status=success` }),
      }), 'Paystack initialize');
      return String((j.data as Record<string, unknown>).authorization_url);
    }
    case 'sslcommerz': {
      const host = env.SSLCOMMERZ_SANDBOX === '1' ? 'sandbox.sslcommerz.com' : 'securepay.sslcommerz.com';
      const f = new URLSearchParams({
        store_id: env.SSLCOMMERZ_STORE_ID ?? '', store_passwd: env.SSLCOMMERZ_STORE_PASSWORD ?? '',
        total_amount: (i.amountMinor / 100).toFixed(2), currency: i.currency, tran_id: i.orderId,
        success_url: `${i.baseUrl}/api/payments/return/sslcommerz?to=success&order=${i.orderId}`,
        fail_url: `${i.baseUrl}/api/payments/return/sslcommerz?to=failed&order=${i.orderId}`,
        cancel_url: `${i.baseUrl}/api/payments/return/sslcommerz?to=cancelled&order=${i.orderId}`,
        ipn_url: `${i.baseUrl}/api/payments/webhook/sslcommerz`,
        cus_name: i.name, cus_email: i.email, cus_add1: 'N/A', cus_city: 'Dhaka', cus_country: 'Bangladesh', cus_phone: '01000000000',
        shipping_method: 'NO', product_name: i.label, product_category: 'education', product_profile: 'non-physical-goods',
      });
      const j = await jsonOrThrow(await fetch(`https://${host}/gwprocess/v4/api.php`, { method: 'POST', body: f }), 'SSLCommerz session');
      if (!j.GatewayPageURL) throw new Error('SSLCommerz returned no gateway URL');
      return String(j.GatewayPageURL);
    }
  }
}
