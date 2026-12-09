import { describe, it, expect } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import { verifyStripe, verifyRazorpay, verifyPaystack, verifySslcommerz, verifyRevenueCat } from '../signatures';
import { parseStripe, parseRazorpay, parsePaystack, parseSslcommerz, expiryFor } from '../parse';
import { providerEnabled, providerForCountry, skuPrice } from '../config';

const body = '{"id":"evt_1","type":"checkout.session.completed"}';

describe('signatures', () => {
  it('stripe: valid, tampered, stale', () => {
    const t = 1_700_000_000;
    const sig = createHmac('sha256', 'whsec').update(`${t}.${body}`).digest('hex');
    expect(verifyStripe(body, `t=${t},v1=${sig}`, 'whsec', t + 10)).toBe(true);
    expect(verifyStripe(body + ' ', `t=${t},v1=${sig}`, 'whsec', t + 10)).toBe(false);
    expect(verifyStripe(body, `t=${t},v1=${sig}`, 'whsec', t + 1000)).toBe(false);
    expect(verifyStripe(body, null, 'whsec')).toBe(false);
  });
  it('razorpay sha256 and paystack sha512', () => {
    expect(verifyRazorpay(body, createHmac('sha256', 's').update(body).digest('hex'), 's')).toBe(true);
    expect(verifyRazorpay(body, 'bad', 's')).toBe(false);
    expect(verifyPaystack(body, createHmac('sha512', 'k').update(body).digest('hex'), 'k')).toBe(true);
    expect(verifyPaystack(body, createHmac('sha256', 'k').update(body).digest('hex'), 'k')).toBe(false);
  });
  it('sslcommerz verify_sign', () => {
    const pass = 'pw';
    const f: Record<string, string> = { tran_id: 'o1', status: 'VALID', amount: '499.00', verify_key: 'tran_id,status,amount,val_id,currency_type', val_id: 'v1', currency_type: 'BDT' };
    const str = `amount=499.00&currency_type=BDT&status=VALID&store_passwd=${createHash('md5').update(pass).digest('hex')}&tran_id=o1&val_id=v1`;
    f.verify_sign = createHash('md5').update(str).digest('hex');
    expect(verifySslcommerz(f, pass)).toBe(true);
    expect(verifySslcommerz({ ...f, amount: '1.00' }, pass)).toBe(false);
    expect(verifySslcommerz(f, 'other')).toBe(false);
  });
  it('revenuecat', () => {
    expect(verifyRevenueCat('Bearer abc', 'abc')).toBe(true);
    expect(verifyRevenueCat('abd', 'abc')).toBe(false);
  });
});

describe('parsers', () => {
  it('stripe paid only on completed+paid', () => {
    const n = parseStripe({ id: 'e', type: 'checkout.session.completed', data: { object: { client_reference_id: 'o', payment_status: 'paid', amount_total: 1499, currency: 'usd' } } });
    expect(n).toMatchObject({ paid: true, orderId: 'o', amountMinor: 1499, currency: 'USD' });
    expect(parseStripe({ id: 'e', type: 'checkout.session.completed', data: { object: { payment_status: 'unpaid' } } }).paid).toBe(false);
  });
  it('razorpay, paystack, sslcommerz', () => {
    expect(parseRazorpay({ event: 'payment.captured', payload: { payment: { entity: { id: 'p', status: 'captured', amount: 100, currency: 'INR', notes: { order_id: 'o' } } } } }, 'h').orderId).toBe('o');
    expect(parsePaystack({ event: 'charge.success', data: { id: 1, reference: 'o', status: 'success', amount: 5, currency: 'NGN' } }).paid).toBe(true);
    expect(parseSslcommerz({ tran_id: 'o', status: 'VALID', val_id: 'v', amount: '499.00', currency_type: 'BDT' })).toMatchObject({ paid: true, amountMinor: 49900 });
  });
  it('expiry', () => {
    expect(expiryFor(null, new Date())).toBeNull();
    expect(expiryFor(90, new Date(0))!.getTime()).toBe(90 * 86_400_000);
  });
});

describe('config', () => {
  it('nothing enabled without keys; region defaults', () => {
    expect(providerEnabled('stripe', {})).toBe(false);
    expect(providerEnabled('paystack', { PAYSTACK_SECRET_KEY: 'x' })).toBe(true);
    expect(providerForCountry('bd')).toBe('sslcommerz');
    expect(providerForCountry(null)).toBe('stripe');
    expect(skuPrice('annual', 'XXX')).toBeNull();
  });
});
