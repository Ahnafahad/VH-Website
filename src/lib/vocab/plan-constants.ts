/** Client-safe plan constants (no DB imports), shared by lib/vocab/plan.ts and the upgrade UI. */

/** Paid access ends 5 Dec 2026, 23:59:59 Dhaka. Upgrades are closed after this (client decision on what comes next is pending). */
export const PAID_UNTIL      = new Date('2026-12-05T23:59:59+06:00');
export const PAID_UNTIL_TEXT = '5 December 2026';

/** True while new bKash claims are accepted. */
export function upgradesOpen(now: Date = new Date()): boolean {
  return PAID_UNTIL > now;
}
