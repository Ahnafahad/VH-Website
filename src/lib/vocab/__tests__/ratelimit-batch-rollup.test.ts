import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/db', () => ({ db: {} }));

import { rateLimit, bucketFor } from '../../rate-limit';
import { processInChunks } from '../batch';
import { retentionCutoffSec, monthWindow } from '../srs-event-rollup';

describe('rateLimit (default in-memory path, now async)', () => {
  it('allows up to max then blocks', async () => {
    const k = `t-${Math.random()}`;
    expect(await rateLimit(k, 2, 60_000)).toBe(true);
    expect(await rateLimit(k, 2, 60_000)).toBe(true);
    expect(await rateLimit(k, 2, 60_000)).toBe(false);
  });
  it('bucketFor is a stable fixed window key', () => {
    const a = bucketFor('u:x', 60_000, 120_001);
    const b = bucketFor('u:x', 60_000, 179_999);
    const c = bucketFor('u:x', 60_000, 180_000);
    expect(a.bucketKey).toBe(b.bucketKey);
    expect(c.bucketKey).not.toBe(a.bucketKey);
    expect(a.expiresAt).toBe(180 + 60);
  });
});

describe('processInChunks', () => {
  it('walks ids in chunks of the given size and sums affected rows', async () => {
    const all = Array.from({ length: 2500 }, (_, i) => i + 1);
    const seen: number[][] = [];
    const r = await processInChunks(
      async (after, limit) => all.filter((x) => x > after).slice(0, limit),
      async (ids) => { seen.push(ids); return ids.length; },
      1000,
    );
    expect(seen.map((s) => s.length)).toEqual([1000, 1000, 500]);
    expect(r).toEqual({ chunks: 3, affected: 2500 });
  });
  it('handles empty and exact-multiple sizes', async () => {
    expect((await processInChunks(async () => [], async () => 0)).chunks).toBe(0);
    const all = Array.from({ length: 2000 }, (_, i) => i + 1);
    const r = await processInChunks(async (a, l) => all.filter((x) => x > a).slice(0, l), async (ids) => ids.length, 1000);
    expect(r).toEqual({ chunks: 2, affected: 2000 });
  });
});

describe('srs event rollup windows', () => {
  it('cutoff is the first of the month N months back', () => {
    expect(retentionCutoffSec(new Date('2026-12-09T10:00:00Z'), 4)).toBe(Date.UTC(2026, 7, 1) / 1000);
  });
  it('monthWindow covers the whole UTC month', () => {
    const w = monthWindow(Date.UTC(2026, 1, 15) / 1000);
    expect(w.label).toBe('2026-02');
    expect(w.end - w.start).toBe(28 * 86400);
  });
});
