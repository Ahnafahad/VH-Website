/**
 * Keeps Resend calls under the account's rate limit.
 *
 * Resend allows 10 requests per second for this account (the 429s logged on
 * 2026-12-12 say so). Several senders fire many calls at once: notifyStudents
 * sends 10 at a time back to back, check-streaks and the LMS reminders send to
 * everyone at once. So every call made through `rateLimited` starts at least
 * MIN_GAP_MS after the one before it on this server instance, whatever the
 * caller's concurrency.
 *
 * Another instance can still be sending at the same moment, so a call Resend
 * still turns away with a 429 is retried after a pause instead of being lost.
 */

const MAX_PER_SECOND = 8; // headroom under Resend's 10/s for other instances
const MIN_GAP_MS = Math.ceil(1000 / MAX_PER_SECOND) + 5; // +5ms for timer jitter
const RETRY_DELAYS_MS = [1000, 2000, 4000];

let nextSlot = 0;

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Reserves the next free start time and waits for it. */
async function waitForSlot(): Promise<void> {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + MIN_GAP_MS;
  if (slot > now) await sleep(slot - now);
}

interface ResendLikeResult {
  error?: { statusCode?: number | null; name?: string } | null;
  headers?: Record<string, string> | null;
}

export function isRateLimited(result: ResendLikeResult | null | undefined): boolean {
  const e = result?.error;
  return !!e && (e.statusCode === 429 || e.name === 'rate_limit_exceeded');
}

/** Waits as long as Resend's retry-after header asks, if it gives one, else the backoff step. */
function retryDelay(result: ResendLikeResult, attempt: number): number {
  const header = Number(result.headers?.['retry-after']);
  const fallback = RETRY_DELAYS_MS[attempt];
  return Number.isFinite(header) && header > 0 ? Math.max(header * 1000, fallback) : fallback;
}

/** Runs one Resend call within the rate limit, retrying it on a 429 (up to 3 times). */
export async function rateLimited<T extends ResendLikeResult>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    await waitForSlot();
    const result = await call();
    if (!isRateLimited(result) || attempt >= RETRY_DELAYS_MS.length) return result;
    console.warn(`[email] Resend rate limit hit, retrying (attempt ${attempt + 1} of ${RETRY_DELAYS_MS.length})`);
    await sleep(retryDelay(result, attempt));
  }
}

/** For tests only: forget reserved start times. */
export function resetRateLimitForTests(): void {
  nextSlot = 0;
}
