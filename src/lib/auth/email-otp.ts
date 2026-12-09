/**
 * Email one-time sign-in codes (spec §6.1) - DB + delivery. Pure rules live in
 * email-otp-core.ts. Everything is behind LEXICORE_EMAIL_OTP.
 */

import { and, desc, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import { Resend } from 'resend';
import { db, authEmailCodes } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';
import {
  OTP_TTL_MS, OTP_MAX_ATTEMPTS, generateCode, hashCode, judgeAttempt, normalizeEmail, type OtpVerdict,
} from './email-otp-core';

function secret(): string {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error('NEXTAUTH_SECRET is required for email codes');
  return s;
}

/** Issue a code. Returns false when rate limited. Never reveals whether the address is known. */
export async function requestEmailCode(rawEmail: string, ip: string | null): Promise<boolean> {
  const email = normalizeEmail(rawEmail);
  // strict: shared DB counters, fail closed (security review H3)
  if (!(await rateLimit(`${email}:email_otp_request`, 5, 60 * 60_000, { strict: true }))) return false;
  if (ip && !(await rateLimit(`${ip}:email_otp_request_ip`, 20, 60 * 60_000, { strict: true }))) return false;

  const code = generateCode();
  const now = new Date();
  // One live code per address: expire earlier unused ones.
  await db.update(authEmailCodes).set({ usedAt: now })
    .where(and(eq(authEmailCodes.email, email), isNull(authEmailCodes.usedAt)));
  await db.insert(authEmailCodes).values({
    email, codeHash: hashCode(email, code, secret()), attempts: 0, expiresAt: new Date(now.getTime() + OTP_TTL_MS),
  });

  if (!process.env.RESEND_API_KEY) {
    console.error('[email-otp] RESEND_API_KEY missing; code not delivered');
    return true;
  }
  await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'VH Beyond the Horizons <noreply@vh-beyondthehorizons.org>',
    to: email,
    subject: `Your LexiCore sign-in code: ${code}`,
    text: `Your sign-in code is ${code}. It expires in 10 minutes. If you did not ask for it, ignore this email.`,
    html: `<p>Your LexiCore sign-in code is <b style="font-size:20px;letter-spacing:3px">${code}</b>.</p><p>It expires in 10 minutes. If you did not ask for it, ignore this email.</p>`,
  });
  return true;
}

/**
 * Check a code. Counts the attempt ATOMICALLY: one `UPDATE ... SET attempts = attempts + 1 WHERE attempts < 5`
 * claims an attempt slot, so parallel guesses cannot exceed 5 per code (security review H3). The per-email
 * limiter spans re-issued codes (10 checks / 15 min) and is strict (shared DB, fail closed).
 */
export async function verifyEmailCode(rawEmail: string, code: string): Promise<OtpVerdict> {
  const email = normalizeEmail(rawEmail);
  if (!/^\d{6}$/.test(code)) return 'wrong';
  if (!(await rateLimit(`${email}:email_otp_verify`, 10, 15 * 60_000, { strict: true }))) return 'locked';

  const now = new Date();
  const [row] = await db.select().from(authEmailCodes)
    .where(and(eq(authEmailCodes.email, email), isNull(authEmailCodes.usedAt), gt(authEmailCodes.expiresAt, now)))
    .orderBy(desc(authEmailCodes.id)).limit(1);
  const verdict = judgeAttempt(row, email, code, secret(), now);
  if (!row || verdict === 'expired' || verdict === 'used' || verdict === 'locked') return verdict;

  const claimed = await db.update(authEmailCodes).set({ attempts: sql`${authEmailCodes.attempts} + 1` })
    .where(and(eq(authEmailCodes.id, row.id), lt(authEmailCodes.attempts, OTP_MAX_ATTEMPTS), isNull(authEmailCodes.usedAt)))
    .returning({ attempts: authEmailCodes.attempts });
  if (claimed.length === 0) return 'locked';          // lost the race for the last attempt slot

  if (verdict === 'ok') {
    // single-use: only one concurrent winner can flip used_at
    const used = await db.update(authEmailCodes).set({ usedAt: now })
      .where(and(eq(authEmailCodes.id, row.id), isNull(authEmailCodes.usedAt))).returning({ id: authEmailCodes.id });
    return used.length === 1 ? 'ok' : 'used';
  }
  if (claimed[0].attempts >= OTP_MAX_ATTEMPTS) {
    await db.update(authEmailCodes).set({ usedAt: now }).where(eq(authEmailCodes.id, row.id));
  }
  return 'wrong';
}
