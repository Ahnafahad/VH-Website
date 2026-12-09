/**
 * Email one-time sign-in codes (spec §6.1) - DB + delivery. Pure rules live in
 * email-otp-core.ts. Everything is behind LEXICORE_EMAIL_OTP.
 */

import { and, desc, eq, gt, isNull } from 'drizzle-orm';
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
  if (!(await rateLimit(`${email}:email_otp_request`, 5, 60 * 60_000))) return false;
  if (ip && !(await rateLimit(`${ip}:email_otp_request_ip`, 20, 60 * 60_000))) return false;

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

/** Check a code (counts the attempt). 'ok' consumes it. */
export async function verifyEmailCode(rawEmail: string, code: string): Promise<OtpVerdict> {
  const email = normalizeEmail(rawEmail);
  if (!/^\d{6}$/.test(code)) return 'wrong';
  if (!(await rateLimit(`${email}:email_otp_verify`, 20, 60 * 60_000))) return 'locked';

  const now = new Date();
  const [row] = await db.select().from(authEmailCodes)
    .where(and(eq(authEmailCodes.email, email), isNull(authEmailCodes.usedAt), gt(authEmailCodes.expiresAt, now)))
    .orderBy(desc(authEmailCodes.id)).limit(1);
  const verdict = judgeAttempt(row, email, code, secret(), now);
  if (!row) return verdict;
  if (verdict === 'ok') {
    await db.update(authEmailCodes).set({ usedAt: now }).where(eq(authEmailCodes.id, row.id));
  } else if (verdict === 'wrong') {
    await db.update(authEmailCodes).set({ attempts: row.attempts + 1 }).where(eq(authEmailCodes.id, row.id));
    if (row.attempts + 1 >= OTP_MAX_ATTEMPTS) await db.update(authEmailCodes).set({ usedAt: now }).where(eq(authEmailCodes.id, row.id));
  }
  return verdict;
}
