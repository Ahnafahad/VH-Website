/**
 * GET /api/cron/purge-payment-screenshots  (daily, vercel.json)
 *
 * Privacy (spec §6.1): payment screenshots older than 30 days are deleted from R2
 * and their keys cleared (lexicore_claims + mock_registrations). The claim rows
 * themselves (trx id, amount, status) are kept for accounting.
 * Behind LEXICORE_PURGE_SCREENSHOTS=1 so nothing is deleted until the client opts in.
 * Protected by CRON_SECRET.
 */

import { NextRequest, NextResponse } from 'next/server';
import { and, eq, isNotNull, lt } from 'drizzle-orm';
import { db, lexicoreClaims, mockRegistrations } from '@/lib/db';
import { r2Delete } from '@/lib/storage/r2';
import { withCronLog } from '@/lib/super/ops/cron-log';

export const SCREENSHOT_RETENTION_DAYS = 30;

async function cronGetHandler(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const flag = process.env.LEXICORE_PURGE_SCREENSHOTS;
  if (flag !== '1' && flag !== 'true') return NextResponse.json({ ok: true, skipped: 'LEXICORE_PURGE_SCREENSHOTS off' });

  const cutoff = new Date(Date.now() - SCREENSHOT_RETENTION_DAYS * 86_400_000);
  let purged = 0, failed = 0;

  const claims = await db.select({ id: lexicoreClaims.id, key: lexicoreClaims.screenshotKey }).from(lexicoreClaims)
    .where(and(isNotNull(lexicoreClaims.screenshotKey), lt(lexicoreClaims.createdAt, cutoff)));
  for (const c of claims) {
    try {
      await r2Delete(c.key!);
      await db.update(lexicoreClaims).set({ screenshotKey: null }).where(eq(lexicoreClaims.id, c.id));
      purged++;
    } catch (e) { failed++; console.error('[purge-screenshots] claim', c.id, e); }
  }

  const regs = await db.select({ id: mockRegistrations.id, key: mockRegistrations.screenshotKey }).from(mockRegistrations)
    .where(and(isNotNull(mockRegistrations.screenshotKey), lt(mockRegistrations.createdAt, cutoff)));
  for (const r of regs) {
    try {
      await r2Delete(r.key!);
      await db.update(mockRegistrations).set({ screenshotKey: null }).where(eq(mockRegistrations.id, r.id));
      purged++;
    } catch (e) { failed++; console.error('[purge-screenshots] registration', r.id, e); }
  }
  return NextResponse.json({ ok: true, purged, failed });
}

export const GET = withCronLog('purge-payment-screenshots', cronGetHandler);
