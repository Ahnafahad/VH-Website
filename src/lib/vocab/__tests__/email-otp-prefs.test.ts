import { describe, it, expect } from 'vitest';
import {
  generateCode, hashCode, judgeAttempt, looksLikeEmail, OTP_MAX_ATTEMPTS, OTP_TTL_MS,
} from '../../auth/email-otp-core';
import { validateNickname, normalizeCountry, publicName } from '../profile-prefs';

const SECRET = 'test-secret';
const row = (over: Partial<Parameters<typeof judgeAttempt>[0] & object> = {}, code = '123456', email = 'a@b.co') => ({
  codeHash: hashCode(email, code, SECRET), attempts: 0, expiresAt: new Date(Date.now() + OTP_TTL_MS), usedAt: null, ...over,
});

describe('email OTP core', () => {
  it('generates 6-digit codes', () => {
    for (let i = 0; i < 50; i++) expect(generateCode()).toMatch(/^\d{6}$/);
  });
  it('hash is salted by email and secret, never the clear code', () => {
    const h = hashCode('a@b.co', '123456', SECRET);
    expect(h).not.toContain('123456');
    expect(h).not.toBe(hashCode('x@b.co', '123456', SECRET));
    expect(h).not.toBe(hashCode('a@b.co', '123456', 'other'));
    expect(hashCode('A@B.co ', '123456', SECRET)).toBe(h);
  });
  it('accepts the right code and rejects a wrong one', () => {
    expect(judgeAttempt(row(), 'a@b.co', '123456', SECRET)).toBe('ok');
    expect(judgeAttempt(row(), 'a@b.co', '654321', SECRET)).toBe('wrong');
  });
  it('rejects expired, used and locked codes even when correct', () => {
    expect(judgeAttempt(row({ expiresAt: new Date(Date.now() - 1) }), 'a@b.co', '123456', SECRET)).toBe('expired');
    expect(judgeAttempt(row({ usedAt: new Date() }), 'a@b.co', '123456', SECRET)).toBe('used');
    expect(judgeAttempt(row({ attempts: OTP_MAX_ATTEMPTS }), 'a@b.co', '123456', SECRET)).toBe('locked');
    expect(judgeAttempt(undefined, 'a@b.co', '123456', SECRET)).toBe('expired');
  });
  it('allows exactly 5 attempts', () => {
    expect(judgeAttempt(row({ attempts: OTP_MAX_ATTEMPTS - 1 }), 'a@b.co', '123456', SECRET)).toBe('ok');
  });
  it('validates email shape', () => {
    expect(looksLikeEmail('a@b.co')).toBe(true);
    expect(looksLikeEmail('nope')).toBe(false);
    expect(looksLikeEmail(5)).toBe(false);
  });
});

describe('profile prefs', () => {
  it('validates nicknames', () => {
    expect(validateNickname('Ahnaf_K')).toEqual({ ok: true, value: 'Ahnaf_K' });
    expect(validateNickname('ab').ok).toBe(false);
    expect(validateNickname('<script>').ok).toBe(false);
    expect(validateNickname('x'.repeat(21)).ok).toBe(false);
    expect(validateNickname('  Word  Hunter ')).toEqual({ ok: true, value: 'Word Hunter' });
  });
  it('normalises country codes', () => {
    expect(normalizeCountry('bd')).toBe('BD');
    expect(normalizeCountry('BGD')).toBeNull();
    expect(normalizeCountry(null)).toBeNull();
  });
  it('masks real names on public boards', () => {
    expect(publicName('Ahnaf Ahad Khan', null)).toBe('Ahnaf K.');
    expect(publicName('Ahnaf', null)).toBe('Ahnaf');
    expect(publicName('Ahnaf Khan', 'WordWizard')).toBe('WordWizard');
    expect(publicName(null, null)).toBe('Anonymous');
  });
});
