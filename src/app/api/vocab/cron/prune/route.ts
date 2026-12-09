/**
 * GET /api/vocab/cron/prune  (daily, vercel.json)
 *
 *  1. Deletes expired rate_limit_buckets rows.
 *  2. With LEXICORE_SRS_PRUNE=1: rolls closed months of vocab_srs_events older than
 *     the retention window into vocab_srs_event_rollups, then deletes the raw rows.
 *
 * Protected by CRON_SECRET.
 */

import { NextRequest, NextResponse } from 'next/server';
import { withCronLog } from '@/lib/super/ops/cron-log';
import { pruneRateLimitBuckets } from '@/lib/rate-limit';
import { rollupAndPruneSrsEvents, srsPruneEnabled } from '@/lib/vocab/srs-event-rollup';
import { isMissingSchemaError } from '@/lib/vocab/exams/flag';

async function cronGetHandler(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let buckets = 0;
  try { buckets = await pruneRateLimitBuckets(); } catch (e) { if (!isMissingSchemaError(e)) throw e; }

  let srs: { months: number; rolledUp: number } | null = null;
  if (srsPruneEnabled()) {
    try { srs = await rollupAndPruneSrsEvents(); } catch (e) { if (!isMissingSchemaError(e)) throw e; }
  }
  return NextResponse.json({ ok: true, buckets, srs });
}

export const GET = withCronLog('vocab-prune', cronGetHandler);
