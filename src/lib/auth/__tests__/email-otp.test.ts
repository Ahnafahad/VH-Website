import { describe, it, expect, vi, beforeAll } from 'vitest';

vi.mock('@/lib/db', async () => (await import('@/lib/__tests__/test-db')).mockDbModule());
vi.mock('@/lib/rate-limit', () => ({ rateLimit: vi.fn(async () => true) }));
vi.mock('resend', () => ({ Resend: class {} }));

import { db, authEmailCodes } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { hashCode, OTP_MAX_ATTEMPTS } from '../email-otp-core';
import { verifyEmailCode } from '../email-otp';
import { rateLimit } from '@/lib/rate-limit';

const SECRET = 'test-secret';
const WRONG = ['000001', '000002', '000003', '000004', '000005', '000006', '000007', '000008'];

async function seed(email: string, code: string): Promise<number> {
  const [r] = await db.insert(authEmailCodes).values({
    email, codeHash: hashCode(email, code, SECRET), attempts: 0, expiresAt: new Date(Date.now() + 600_000),
  }).returning({ id: authEmailCodes.id });
  return r.id;
}

beforeAll(() => { process.env.NEXTAUTH_SECRET = SECRET; });

describe('email OTP attempt cap (H3)', () => {
  it('parallel wrong guesses never exceed the cap; the right code is then locked out', async () => {
    const id = await seed('a@example.com', '123456');
    const verdicts = await Promise.all(WRONG.map((g) => verifyEmailCode('a@example.com', g)));
    expect(verdicts.filter((v) => v === 'wrong').length).toBeLessThanOrEqual(OTP_MAX_ATTEMPTS);
    const [row] = await db.select().from(authEmailCodes).where(eq(authEmailCodes.id, id));
    expect(row.attempts).toBeLessThanOrEqual(OTP_MAX_ATTEMPTS);
    expect(['locked', 'used', 'expired']).toContain(await verifyEmailCode('a@example.com', '123456'));
  });

  it('a correct code is single-use even under parallel submission', async () => {
    await seed('b@example.com', '654321');
    const verdicts = await Promise.all([1, 2, 3, 4].map(() => verifyEmailCode('b@example.com', '654321')));
    expect(verdicts.filter((v) => v === 'ok')).toHaveLength(1);
  });

  it('is denied when the strict limiter says no', async () => {
    await seed('c@example.com', '111111');
    vi.mocked(rateLimit).mockResolvedValueOnce(false);
    expect(await verifyEmailCode('c@example.com', '111111')).toBe('locked');
  });
});
