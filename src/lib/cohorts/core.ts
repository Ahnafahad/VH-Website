/** Cohort invite codes and seat rules (spec §6.3). Pure: no DB. */

import { createHash, randomInt } from 'crypto';

// No 0/O/1/I/L so codes survive being read out loud.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function cohortsEnabled(): boolean {
  const v = process.env.LEXICORE_COHORTS;
  return v === '1' || v === 'true';
}

export function generateInviteCode(): string {
  const raw = Array.from({ length: 8 }, () => ALPHABET[randomInt(0, ALPHABET.length)]).join('');
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Stored hash: SHA-256 of the normalised code (the code has ~40 bits, so redeem is rate limited too). */
export function hashInviteCode(input: string): string {
  return createHash('sha256').update(normalizeInviteCode(input)).digest('hex');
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
