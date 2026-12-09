/**
 * Email one-time sign-in codes (spec §6.1) - pure core, no DB or network.
 *
 * 6-digit code, SHA-256 hashed with the email and a server secret (never stored
 * in clear), 10 minute expiry, 5 attempts per code.
 */

import { createHash, randomInt, timingSafeEqual } from 'crypto';

export const OTP_TTL_MS = 10 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;

export function emailOtpEnabled(): boolean {
  const v = process.env.LEXICORE_EMAIL_OTP;
  return v === '1' || v === 'true';
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
export const looksLikeEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 320 && EMAIL_RE.test(s.trim());

export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashCode(email: string, code: string, secret: string): string {
  return createHash('sha256').update(`${code}:${normalizeEmail(email)}:${secret}`).digest('hex');
}

export type OtpRow = { codeHash: string; attempts: number; expiresAt: Date; usedAt: Date | null };
export type OtpVerdict = 'ok' | 'wrong' | 'expired' | 'locked' | 'used';

/** Decides the outcome for one attempt against the latest code row (does not mutate). */
export function judgeAttempt(row: OtpRow | undefined, email: string, code: string, secret: string, now: Date = new Date()): OtpVerdict {
  if (!row || row.usedAt) return row ? 'used' : 'expired';
  if (row.expiresAt.getTime() <= now.getTime()) return 'expired';
  if (row.attempts >= OTP_MAX_ATTEMPTS) return 'locked';
  const a = Buffer.from(hashCode(email, code, secret));
  const b = Buffer.from(row.codeHash);
  return a.length === b.length && timingSafeEqual(a, b) ? 'ok' : 'wrong';
}
