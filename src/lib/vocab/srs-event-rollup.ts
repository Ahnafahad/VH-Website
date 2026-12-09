/**
 * Monthly roll-up + prune of the append-only `vocab_srs_events` log (spec §4.2).
 *
 * Each closed month older than the retention window is folded into
 * `vocab_srs_event_rollups` (user, month, eventType, rating -> count) and its raw
 * rows are deleted, atomically per month, so a retry never double-counts.
 * Gated by LEXICORE_SRS_PRUNE; the current and recent months are never touched.
 */

import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';

export const SRS_EVENT_RETENTION_MONTHS = 4;

export function srsPruneEnabled(): boolean {
  const v = process.env.LEXICORE_SRS_PRUNE;
  return v === '1' || v === 'true';
}

/** First instant (UTC seconds) of the month `monthsBack` months before `now`'s month. */
export function retentionCutoffSec(now: Date, monthsBack: number = SRS_EVENT_RETENTION_MONTHS): number {
  return Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, 1) / 1000);
}

/** [startSec, endSec) of the UTC month containing `sec`. */
export function monthWindow(sec: number): { start: number; end: number; label: string } {
  const d = new Date(sec * 1000);
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  return { start: start / 1000, end: end / 1000, label: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}` };
}

export async function rollupAndPruneSrsEvents(now: Date = new Date()): Promise<{ months: number; rolledUp: number }> {
  const cutoff = retentionCutoffSec(now);
  let months = 0, rolledUp = 0;
  for (;;) {
    const res = await db.run(sql`SELECT MIN(created_at) AS oldest FROM vocab_srs_events WHERE created_at < ${cutoff}`);
    const oldest = (res.rows[0] as Record<string, unknown> | undefined)?.oldest;
    if (oldest === null || oldest === undefined) break;
    const w = monthWindow(Number(oldest));
    await db.transaction(async (tx) => {
      const r = await tx.run(sql`
        INSERT INTO vocab_srs_event_rollups (user_id, month, event_type, rating, events)
        SELECT user_id, ${w.label}, event_type, rating, COUNT(*) FROM vocab_srs_events
         WHERE created_at >= ${w.start} AND created_at < ${w.end}
         GROUP BY user_id, event_type, rating
        ON CONFLICT(user_id, month, event_type, rating) DO UPDATE SET events = events + excluded.events`);
      rolledUp += r.rowsAffected ?? 0;
      await tx.run(sql`DELETE FROM vocab_srs_events WHERE created_at >= ${w.start} AND created_at < ${w.end}`);
    });
    months++;
  }
  return { months, rolledUp };
}
