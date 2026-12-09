/**
 * SSLCommerz order-validation API (security review M2). The IPN is only a hint: before anything is granted we
 * ask SSLCommerz about `val_id` and use ITS tran_id / amount / currency / status. Any mismatch with the IPN
 * (or any network/parse failure) yields `paid: false`, so nothing is granted and the event is recorded as ignored.
 */
import type { NormalizedPayment } from './parse';

type Fetch = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export async function validateSslcommerz(
  ipn: Record<string, string>, env: Record<string, string | undefined>, fetchImpl: Fetch = fetch as unknown as Fetch,
): Promise<NormalizedPayment> {
  const unpaid: NormalizedPayment = {
    eventId: ipn.val_id || `${ipn.tran_id}:${ipn.status}`, eventType: `ipn.${(ipn.status ?? '').toLowerCase()}`,
    orderId: ipn.tran_id || null, paid: false, amountMinor: null, currency: null, providerRef: ipn.bank_tran_id || ipn.val_id || null,
  };
  if (!ipn.val_id || !(ipn.status === 'VALID' || ipn.status === 'VALIDATED')) return unpaid;

  const host = env.SSLCOMMERZ_SANDBOX === '1' ? 'sandbox.sslcommerz.com' : 'securepay.sslcommerz.com';
  const qs = new URLSearchParams({
    val_id: ipn.val_id, store_id: env.SSLCOMMERZ_STORE_ID ?? '', store_passwd: env.SSLCOMMERZ_STORE_PASSWORD ?? '', format: 'json',
  });
  let v: Record<string, unknown>;
  try {
    const res = await fetchImpl(`https://${host}/validator/api/validationserverAPI.php?${qs}`);
    if (!res.ok) return unpaid;
    v = (await res.json()) as Record<string, unknown>;
  } catch {
    return unpaid;
  }
  const str = (x: unknown) => (typeof x === 'string' || typeof x === 'number' ? String(x) : '');
  const amount = Number(str(v.currency_amount) || str(v.amount));
  const currency = (str(v.currency_type) || str(v.currency)).toUpperCase();
  const validOk = v.status === 'VALID' || v.status === 'VALIDATED';
  const sameOrder = str(v.tran_id) === ipn.tran_id;
  const ipnAmount = Number(ipn.currency_amount ?? ipn.amount);
  const sameAmount = Number.isFinite(amount) && Number.isFinite(ipnAmount) && Math.round(amount * 100) === Math.round(ipnAmount * 100);
  const sameCurrency = currency !== '' && currency === (ipn.currency_type ?? ipn.currency ?? '').toUpperCase();
  if (!validOk || !sameOrder || !sameAmount || !sameCurrency) return unpaid;
  return { ...unpaid, paid: true, amountMinor: Math.round(amount * 100), currency };
}
