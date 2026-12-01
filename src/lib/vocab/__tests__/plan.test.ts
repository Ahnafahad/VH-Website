import { describe, it, expect, vi } from 'vitest';
vi.mock('@/lib/db', () => ({}));
import { dhakaDay, normalizeTrxId, quizCaps } from '../plan';

describe('dhakaDay', () => {
  it('rolls over at midnight Dhaka (18:00 UTC), not UTC midnight', () => {
    expect(dhakaDay(new Date('2026-11-19T17:59:59Z'))).toBe('2026-11-19');
    expect(dhakaDay(new Date('2026-11-19T18:00:00Z'))).toBe('2026-11-20');
    expect(dhakaDay(new Date('2026-11-19T23:30:00Z'))).toBe('2026-11-20');
  });
});

describe('normalizeTrxId', () => {
  it('uppercases and strips spaces/dashes', () => {
    expect(normalizeTrxId(' 9jk4-abc 123 ')).toBe('9JK4ABC123');
  });
  it('rejects junk', () => {
    expect(normalizeTrxId('abc')).toBeNull();
    expect(normalizeTrxId('<script>alert1</script>')).toBeNull();
    expect(normalizeTrxId(42)).toBeNull();
  });
});

describe('quizCaps', () => {
  const before = new Date('2026-12-05T23:59:59+06:00');
  const after  = new Date('2026-12-06T00:00:00+06:00');
  it('doubles for paid and IBA users until 5 Dec, Dhaka', () => {
    expect(quizCaps(false, true, before)).toEqual({ hourly: 20, daily: 40, weekly: 200 });
    expect(quizCaps(true, false, before)).toEqual({ hourly: 120, daily: 400, weekly: 1400 });
    expect(quizCaps(true, true, before)).toEqual({ hourly: 120, daily: 400, weekly: 1400 });
  });
  it('leaves free users alone and reverts after 5 Dec', () => {
    expect(quizCaps(false, false, before)).toEqual({ hourly: 10, daily: 20, weekly: 100 });
    expect(quizCaps(false, true, after)).toEqual({ hourly: 10, daily: 20, weekly: 100 });
    expect(quizCaps(true, false, after)).toEqual({ hourly: 60, daily: 200, weekly: 700 });
  });
});
