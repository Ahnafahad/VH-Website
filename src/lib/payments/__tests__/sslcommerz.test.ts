import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { verifySslcommerz, sslcommerzSignedFieldsOk } from '../signatures';
import { validateSslcommerz } from '../sslcommerz-validate';
import { canSetStatus } from '@/lib/content-review/core';

const ipn = { tran_id: 'o1', status: 'VALID', amount: '499.00', currency_type: 'BDT', val_id: 'v1' };
const env = { SSLCOMMERZ_STORE_ID: 's', SSLCOMMERZ_STORE_PASSWORD: 'p' };
const reply = (o: Record<string, unknown>) => async () => ({ ok: true, json: async () => o });

describe('sslcommerz (M2)', () => {
  it('signature must cover tran_id, status, amount, val_id and currency', () => {
    expect(sslcommerzSignedFieldsOk('tran_id,status,amount,val_id,currency_type')).toBe(true);
    expect(sslcommerzSignedFieldsOk('tran_id,status')).toBe(false);
    const f: Record<string, string> = { ...ipn, verify_key: 'tran_id,status' };
    const str = `status=VALID&store_passwd=${createHash('md5').update('p').digest('hex')}&tran_id=o1`;
    f.verify_sign = createHash('md5').update(str).digest('hex');
    expect(verifySslcommerz(f, 'p')).toBe(false);   // correctly signed, but amount/val_id unsigned
  });
  it('grants only what the validation API confirms', async () => {
    const good = await validateSslcommerz(ipn, env, reply({ status: 'VALID', tran_id: 'o1', amount: '499.00', currency_type: 'BDT' }));
    expect(good).toMatchObject({ paid: true, amountMinor: 49900, currency: 'BDT', orderId: 'o1' });
    expect((await validateSslcommerz(ipn, env, reply({ status: 'VALID', tran_id: 'o1', amount: '1.00', currency_type: 'BDT' }))).paid).toBe(false);
    expect((await validateSslcommerz(ipn, env, reply({ status: 'VALID', tran_id: 'other', amount: '499.00', currency_type: 'BDT' }))).paid).toBe(false);
    expect((await validateSslcommerz(ipn, env, reply({ status: 'INVALID_TRANSACTION' }))).paid).toBe(false);
    expect((await validateSslcommerz(ipn, env, async () => { throw new Error('net'); })).paid).toBe(false);
  });
});

describe('content review publish gate (M5)', () => {
  it('staff may approve but only admins publish', () => {
    expect(canSetStatus('instructor', 'approved')).toBe(true);
    expect(canSetStatus('instructor', 'published')).toBe(false);
    expect(canSetStatus('admin', 'published')).toBe(true);
    expect(canSetStatus('super_admin', 'published')).toBe(true);
  });
});
