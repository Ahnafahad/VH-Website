/** The Resend rate limiter: spacing between calls, and retrying a 429. Never calls Resend. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRateLimited, rateLimited, resetRateLimitForTests } from '@/lib/email-rate-limit';

const ok = { data: { id: 'x' }, error: null, headers: null };
const limited = { data: null, error: { message: 'Too many requests', name: 'rate_limit_exceeded', statusCode: 429 }, headers: null };

describe('rateLimited', () => {
  beforeEach(() => { vi.useFakeTimers(); resetRateLimitForTests(); });
  afterEach(() => { vi.useRealTimers(); });

  it('spaces concurrent calls so no more than 8 start in any second', async () => {
    const starts: number[] = [];
    const all = Promise.all(Array.from({ length: 20 }, () =>
      rateLimited(async () => { starts.push(Date.now()); return ok; })));
    await vi.advanceTimersByTimeAsync(5000);
    await all;
    expect(starts).toHaveLength(20);
    for (let i = 1; i < starts.length; i++) expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(125);
    for (const s of starts) expect(starts.filter(t => t >= s && t < s + 1000).length).toBeLessThanOrEqual(8);
  });

  it('retries a 429 and returns the later success', async () => {
    const call = vi.fn().mockResolvedValueOnce(limited).mockResolvedValueOnce(ok);
    const p = rateLimited(call);
    await vi.advanceTimersByTimeAsync(2000);
    await expect(p).resolves.toBe(ok);
    expect(call).toHaveBeenCalledTimes(2);
  });

  it('gives up after 3 retries and returns the 429 so the caller logs it', async () => {
    const call = vi.fn().mockResolvedValue(limited);
    const p = rateLimited(call);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(p).resolves.toBe(limited);
    expect(call).toHaveBeenCalledTimes(4);
  });

  it('does not retry other errors', async () => {
    const forbidden = { data: null, error: { message: 'no', name: 'validation_error', statusCode: 403 }, headers: null };
    const call = vi.fn().mockResolvedValue(forbidden);
    const p = rateLimited(call);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(p).resolves.toBe(forbidden);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('recognises a 429 by status or by name', () => {
    expect(isRateLimited(limited)).toBe(true);
    expect(isRateLimited({ error: { statusCode: 429 } })).toBe(true);
    expect(isRateLimited(ok)).toBe(false);
  });
});
