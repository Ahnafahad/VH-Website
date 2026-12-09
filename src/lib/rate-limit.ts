/**
 * Rate limiter (spec §4.2).
 *
 * Default: per-instance in-memory counters (resets per cold start) — the
 * previous behaviour. With LEXICORE_DB_RATE_LIMIT=1 the counters live in the
 * `rate_limit_buckets` table (fixed window), so limits hold across serverless
 * instances. If the DB is unavailable (or the table does not exist yet) the
 * limiter fails open to the in-memory counters rather than blocking users.
 *
 * Same arguments as before; the result is now a Promise (callers `await` it).
 */

import { sql } from 'drizzle-orm';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const attempts = new Map<string, RateLimitEntry>();

function memoryLimit(key: string, maxAttempts: number, windowMs: number, now: number): boolean {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) return false;
  entry.count++;
  return true;
}

export function dbRateLimitEnabled(): boolean {
  const v = process.env.LEXICORE_DB_RATE_LIMIT;
  return v === '1' || v === 'true';
}

/** Pure: the bucket key and expiry for a fixed window. */
export function bucketFor(key: string, windowMs: number, now: number): { bucketKey: string; expiresAt: number } {
  const windowStart = Math.floor(now / windowMs) * windowMs;
  return {
    bucketKey: `${key}:${windowStart}`,
    // keep the row a minute past the window so late reads still see it; the prune cron removes it
    expiresAt: Math.ceil((windowStart + windowMs) / 1000) + 60,
  };
}

/**
 * Check whether the given key is within its rate limit.
 * @param key        Unique identifier, e.g. `${userId}:${routeName}`
 * @param maxAttempts Maximum number of requests allowed in the window
 * @param windowMs   Time window in milliseconds
 * @param opts       `strict`: security-sensitive keys (OTP, invite redemption). Always uses the shared DB
 *                   counters regardless of LEXICORE_DB_RATE_LIMIT and FAILS CLOSED (denies) if the DB errors,
 *                   because a per-instance counter is no defence against a distributed guesser.
 * @returns true if the request is allowed, false if it should be rejected
 */
export async function rateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
  opts: { strict?: boolean } = {},
): Promise<boolean> {
  const now = Date.now();
  if (!opts.strict && !dbRateLimitEnabled()) return memoryLimit(key, maxAttempts, windowMs, now);

  try {
    // Lazy import keeps the DB client out of unit tests and out of the default path.
    const { db } = await import('@/lib/db');
    const { bucketKey, expiresAt } = bucketFor(key, windowMs, now);
    const result = await db.run(sql`
      INSERT INTO rate_limit_buckets (key, count, expires_at) VALUES (${bucketKey}, 1, ${expiresAt})
      ON CONFLICT(key) DO UPDATE SET count = count + 1
      RETURNING count`);
    const count = Number((result.rows[0] as Record<string, unknown> | undefined)?.count ?? 1);
    return count <= maxAttempts;
  } catch (err) {
    if (opts.strict) {
      console.error('[rate-limit] DB limiter failed for a strict key; denying', err);
      return false;
    }
    console.error('[rate-limit] DB limiter failed, using in-memory fallback', err);
    return memoryLimit(key, maxAttempts, windowMs, now);
  }
}

/** Delete expired buckets; called by the prune cron. Returns rows removed. */
export async function pruneRateLimitBuckets(nowMs: number = Date.now()): Promise<number> {
  const { db } = await import('@/lib/db');
  const r = await db.run(sql`DELETE FROM rate_limit_buckets WHERE expires_at < ${Math.floor(nowMs / 1000)}`);
  return r.rowsAffected ?? 0;
}
