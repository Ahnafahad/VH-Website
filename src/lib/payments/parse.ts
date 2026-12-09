/**
 * Normalise each provider's webhook into one shape. Pure. `orderId` is OUR checkout_orders.id, which we
 * hand to every provider (client_reference_id / notes / reference / tran_id) at checkout creation.
 */

export interface NormalizedPayment {
  eventId: string;
  eventType: string;
  orderId: string | null;
  paid: boolean;               // true only for a completed, captured payment
  amountMinor: number | null;
  currency: string | null;
  providerRef: string | null;
}

type J = Record<string, unknown>;
const o = (v: unknown): J => (v && typeof v === 'object' ? (v as J) : {});
const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : typeof v === 'number' ? String(v) : null);

export function parseStripe(body: J): NormalizedPayment {
  const obj = o(o(body.data).object);
  return {
    eventId: str(body.id) ?? '',
    eventType: str(body.type) ?? '',
    orderId: str(obj.client_reference_id),
    paid: body.type === 'checkout.session.completed' && obj.payment_status === 'paid',
    amountMinor: typeof obj.amount_total === 'number' ? obj.amount_total : null,
    currency: str(obj.currency)?.toUpperCase() ?? null,
    providerRef: str(obj.payment_intent) ?? str(obj.id),
  };
}

export function parseRazorpay(body: J, eventIdHeader: string | null): NormalizedPayment {
  const pay = o(o(o(body.payload).payment).entity);
  const notes = o(pay.notes);
  const type = str(body.event) ?? '';
  return {
    eventId: eventIdHeader ?? `${type}:${str(pay.id) ?? ''}`,
    eventType: type,
    orderId: str(notes.order_id),
    paid: type === 'payment.captured' && pay.status === 'captured',
    amountMinor: typeof pay.amount === 'number' ? pay.amount : null,
    currency: str(pay.currency)?.toUpperCase() ?? null,
    providerRef: str(pay.id),
  };
}

export function parsePaystack(body: J): NormalizedPayment {
  const d = o(body.data);
  const type = str(body.event) ?? '';
  return {
    eventId: `${type}:${str(d.id) ?? str(d.reference) ?? ''}`,
    eventType: type,
    orderId: str(d.reference),
    paid: type === 'charge.success' && d.status === 'success',
    amountMinor: typeof d.amount === 'number' ? d.amount : null,
    currency: str(d.currency)?.toUpperCase() ?? null,
    providerRef: str(d.id),
  };
}

export function parseSslcommerz(f: Record<string, string>): NormalizedPayment {
  const amount = Number(f.currency_amount ?? f.amount);
  return {
    eventId: f.val_id || `${f.tran_id}:${f.status}`,
    eventType: `ipn.${(f.status ?? '').toLowerCase()}`,
    orderId: f.tran_id || null,
    paid: f.status === 'VALID' || f.status === 'VALIDATED',
    amountMinor: Number.isFinite(amount) ? Math.round(amount * 100) : null,
    currency: (f.currency_type ?? f.currency)?.toUpperCase() ?? null,
    providerRef: f.bank_tran_id || f.val_id || null,
  };
}

/** Grant window for a SKU from a start date. */
export function expiryFor(days: number | null, from: Date): Date | null {
  return days == null ? null : new Date(from.getTime() + days * 86_400_000);
}
