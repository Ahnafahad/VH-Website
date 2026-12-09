/** Cohort invite codes and seat rules (spec §6.3). Pure: no DB. */

import { createHmac, randomInt } from 'crypto';

// No 0/O/1/I/L so codes survive being read out loud.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function cohortsEnabled(): boolean {
  const v = process.env.LEXICORE_COHORTS;
  return v === '1' || v === 'true';
}

/** 12 chars from a 31-symbol alphabet (~59 bits), shown as XXXX-XXXX-XXXX. */
export const INVITE_CODE_LENGTH = 12;

export function generateInviteCode(): string {
  const raw = Array.from({ length: INVITE_CODE_LENGTH }, () => ALPHABET[randomInt(0, ALPHABET.length)]).join('');
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}

export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Server-side key for the invite-code HMAC (security review M3/M4). Never reaches the client. */
export function inviteSecret(env: Record<string, string | undefined> = process.env): string {
  const s = env.COHORT_INVITE_SECRET || env.NEXTAUTH_SECRET;
  if (s) return s;
  if (env.NODE_ENV === 'production') throw new Error('COHORT_INVITE_SECRET or NEXTAUTH_SECRET is required for cohort invites');
  return 'dev-only-invite-secret';
}

/**
 * Stored hash: HMAC-SHA256 of the normalised code keyed with a server secret, so a leaked hash cannot be
 * brute-forced offline without the key. Redeem is also throttled per user and per IP.
 */
export function hashInviteCode(input: string, secret: string = inviteSecret()): string {
  return createHmac('sha256', secret).update(normalizeInviteCode(input)).digest('hex');
}

export function inviteHint(code: string): string {
  return normalizeInviteCode(code).slice(-4);
}

export type RedeemBlock = 'expired' | 'full' | null;

export function redeemBlock(
  cohort: { seatLimit: number; expiresAt: Date | null },
  studentCount: number,
  alreadyMember: boolean,
  now: Date = new Date(),
): RedeemBlock {
  if (cohort.expiresAt && cohort.expiresAt.getTime() <= now.getTime()) return 'expired';
  if (!alreadyMember && studentCount >= cohort.seatLimit) return 'full';
  return null;
}

/** Weekly study completion %: active study days out of 7, capped at 100. */
export function weeklyCompletionPct(activeDays: number): number {
  return Math.max(0, Math.min(100, Math.round((activeDays / 7) * 100)));
}
