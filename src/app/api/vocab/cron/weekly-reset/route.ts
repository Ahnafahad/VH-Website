/**
 * GET /api/vocab/cron/weekly-reset
 *
 * Runs every Sunday midnight UTC (configured in vercel.json).
 * 1. Saves the top-3 weekly scorers to vocabHallOfFame.
 * 2. Snapshots every user with weeklyPoints > 0 into vocabWeeklyLeaderboard.
 * 3. Resets all vocabUserProgress.weeklyPoints to 0.
 *
 * Protected by CRON_SECRET header (set in Vercel environment variables).
 */

import { NextRequest, NextResponse } from 'next/server';
import { desc, sql } from 'drizzle-orm';
import { db, users, vocabUserProgress, vocabHallOfFame, vocabWeeklyLeaderboard } from '@/lib/db';
import { eq, ne, gt, and, asc, inArray } from 'drizzle-orm';
import { processInChunks } from '@/lib/vocab/batch';
import { checkBadges } from '@/lib/vocab/badges/checker';
import { withCronLog } from '@/lib/super/ops/cron-log';

const CRON_SECRET = process.env.CRON_SECRET;

async function cronGetHandler(req: NextRequest) {
  // Validate cron secret (Vercel sets Authorization: Bearer <CRON_SECRET>)
  if (!CRON_SECRET) {
    console.error('[weekly-reset] CRON_SECRET env var is not set — refusing to run');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Fetch top 3 active users by weekly points
    const top3 = await db
      .select({
        userId:       vocabUserProgress.userId,
        weeklyPoints: vocabUserProgress.weeklyPoints,
      })
      .from(vocabUserProgress)
      .innerJoin(users, eq(vocabUserProgress.userId, users.id))
      .where(ne(users.status, 'inactive'))
      .orderBy(desc(vocabUserProgress.weeklyPoints))
      .limit(3);

    if (top3.length > 0) {
      // Only fetch names for the top 3 users, not ALL users
      const top3Ids = top3.map(t => t.userId);
      const top3Users = await db.select({ id: users.id, name: users.name }).from(users).where(sql`${users.id} IN (${sql.join(top3Ids.map(id => sql`${id}`), sql`, `)})`);
      const nameMap  = new Map(top3Users.map(u => [u.id, u.name ?? 'Anonymous']));

      const weekEnd    = new Date();
      const weekStart  = new Date(weekEnd);
      weekStart.setDate(weekEnd.getDate() - 7);

      // Generate session label e.g. "Apr 7 – Apr 13"
      const fmt = (d: Date) =>
        d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const sessionLabel = `${fmt(weekStart)} – ${fmt(weekEnd)}`;

      // Persist Hall of Fame entries
      for (let i = 0; i < top3.length; i++) {
        const entry = top3[i];
        if ((entry.weeklyPoints ?? 0) === 0) continue; // skip zero-score weeks

        await db.insert(vocabHallOfFame).values({
          userId:       entry.userId,
          displayName:  nameMap.get(entry.userId) ?? 'Anonymous',
          rank:         i + 1,
          points:       entry.weeklyPoints ?? 0,
          sessionLabel,
          weekEndDate:  weekEnd,
        });
      }
    }

    // Check leaderboard badges for the top-10 users (before resetting points).
    const top10 = await db
      .select({ userId: vocabUserProgress.userId, weeklyPoints: vocabUserProgress.weeklyPoints })
      .from(vocabUserProgress)
      .innerJoin(users, eq(vocabUserProgress.userId, users.id))
      .where(ne(users.status, 'inactive'))
      .orderBy(desc(vocabUserProgress.weeklyPoints))
      .limit(10);

    for (let i = 0; i < top10.length; i++) {
      if ((top10[i].weeklyPoints ?? 0) === 0) continue; // skip zero-score weeks
      await checkBadges(top10[i].userId, 'leaderboard_weekly_reset', { weeklyRank: i + 1 })
        .catch(() => {});
    }

    // Snapshot this week's points BEFORE zeroing so weekly-summary / admin
    // leaderboard / wrap stats have something to read. weekStart is keyed as the
    // UTC Sunday midnight that follows this run (Sat 18:00 UTC + 6h), which is
    // exactly what weekly-summary's getWeekStartUTC() computes ~6h later.
    // Idempotent: delete-then-insert for that key, in one atomic batch.
    const keyBase = new Date(Date.now() + 6 * 3600_000);
    const snapshotWeekStart = new Date(Date.UTC(
      keyBase.getUTCFullYear(), keyBase.getUTCMonth(), keyBase.getUTCDate() - keyBase.getUTCDay(),
    ));
    const scorers = await db
      .select({ userId: vocabUserProgress.userId, points: vocabUserProgress.weeklyPoints })
      .from(vocabUserProgress)
      .where(gt(vocabUserProgress.weeklyPoints, 0))
      .orderBy(desc(vocabUserProgress.weeklyPoints));
    const now = new Date();
    const snapshotOps = [
      db.delete(vocabWeeklyLeaderboard).where(eq(vocabWeeklyLeaderboard.weekStart, snapshotWeekStart)),
      ...Array.from({ length: Math.ceil(scorers.length / 200) }, (_, i) =>
        db.insert(vocabWeeklyLeaderboard).values(
          scorers.slice(i * 200, i * 200 + 200).map(r => ({
            userId: r.userId, weekStart: snapshotWeekStart, points: r.points ?? 0, updatedAt: now,
          })),
        )),
    ];
    await db.batch(snapshotOps as unknown as Parameters<typeof db.batch>[0]);

    // Reset weekly points in cursor-paginated batches of 1,000 (spec §4.2).
    // Only rows with points need touching; the snapshot above already ran.
    await processInChunks(
      async (afterId, limit) => (await db
        .select({ id: vocabUserProgress.id })
        .from(vocabUserProgress)
        .where(and(gt(vocabUserProgress.id, afterId), gt(vocabUserProgress.weeklyPoints, 0)))
        .orderBy(asc(vocabUserProgress.id))
        .limit(limit)).map(r => r.id),
      async (ids) => (await db
        .update(vocabUserProgress)
        .set({ weeklyPoints: 0, updatedAt: new Date() })
        .where(inArray(vocabUserProgress.id, ids))).rowsAffected ?? 0,
    );

    return NextResponse.json({
      ok:      true,
      saved:   top3.length,
      snapshotted: scorers.length,
      resetAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[weekly-reset]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export const GET = withCronLog('weekly-reset', cronGetHandler);
