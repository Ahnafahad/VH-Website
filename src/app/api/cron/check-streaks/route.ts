/**
 * GET /api/cron/check-streaks
 *
 * Runs daily just after midnight Dhaka time (configured in vercel.json).
 * Finds users whose streaks have been broken (lastStudyDate is not
 * today or yesterday in the user's own zone; Asia/Dhaka when unset / flag off), resets their streakDays to 0, and
 * sends a streak-lost notification email.
 *
 * Protected by CRON_SECRET header.
 */

import { NextRequest, NextResponse } from 'next/server';
import { eq, and, gt, lt, ne } from 'drizzle-orm';
import { db, users, vocabUserProgress } from '@/lib/db';
import { sendStreakLost } from '@/lib/email';
import { userYesterdayStart } from '@/lib/time/user-time';
import { multiExamEnabled } from '@/lib/vocab/exams/flag';
import { withCronLog } from '@/lib/super/ops/cron-log';

const CRON_SECRET = process.env.CRON_SECRET;

async function cronGetHandler(req: NextRequest) {
  // Validate cron secret
  if (!CRON_SECRET) {
    console.error('[check-streaks] CRON_SECRET is not configured');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date();
    // A user's local "yesterday start" is always <= now - 24h, so that is a safe SQL prefilter; the exact
    // per-user test (their IANA zone, Dhaka when unset / flag off) runs below.
    const prefilter = new Date(now.getTime() - 86_400_000);
    const perUserZones = multiExamEnabled();

    // Find users with an active streak whose lastStudyDate predates yesterday
    // in Dhaka time (i.e., they haven't studied today or yesterday — streak is
    // broken). lastStudyDate < yesterdayStart means the last study was before
    // yesterday's midnight in Dhaka.
    const candidateRows = await db
      .select({
        userId:        vocabUserProgress.userId,
        streakDays:    vocabUserProgress.streakDays,
        lastStudyDate: vocabUserProgress.lastStudyDate,
        email:         users.email,
        name:          users.name,
        emailSummaryEnabled: vocabUserProgress.emailSummaryEnabled,
        timezone:      users.timezone,
      })
      .from(vocabUserProgress)
      .innerJoin(users, eq(vocabUserProgress.userId, users.id))
      .where(
        and(
          gt(vocabUserProgress.streakDays, 0),           // had a streak
          lt(vocabUserProgress.lastStudyDate, prefilter),   // coarse prefilter (see above)
          ne(users.status, 'inactive'),
        )
      );

    // Exact per-user check: last study before the start of the user's local yesterday.
    const brokenStreakRows = candidateRows.filter((r) =>
      r.lastStudyDate && r.lastStudyDate < userYesterdayStart(now, perUserZones ? r.timezone : null));

    if (brokenStreakRows.length === 0) {
      return NextResponse.json({ streaksReset: 0, emailsSent: 0 });
    }

    let streaksReset = 0;
    let emailsSent   = 0;

    // Process each user: reset streak + send email
    const results = await Promise.allSettled(
      brokenStreakRows.map(async (row) => {
        const previousStreakDays = row.streakDays ?? 0;

        // Reset streak in DB
        await db
          .update(vocabUserProgress)
          .set({
            streakDays: 0,
            updatedAt:  new Date(),
          })
          .where(eq(vocabUserProgress.userId, row.userId));

        streaksReset++;

        // Only send email if the user has email notifications enabled
        // (emailSummaryEnabled is the opt-in flag for LexiCore emails).
        if (row.emailSummaryEnabled) {
          const result = await sendStreakLost(row.email, {
            name:       row.name ?? 'there',
            streakDays: previousStreakDays,
          });
          if (result.success > 0) emailsSent++;
        }
      })
    );

    // Log any unexpected errors
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      console.error(
        '[check-streaks] Errors during processing:',
        failures.map(r => (r as PromiseRejectedResult).reason),
      );
    }

    console.log(`[check-streaks] Streaks reset: ${streaksReset}, Emails sent: ${emailsSent}`);

    return NextResponse.json({ streaksReset, emailsSent });
  } catch (err) {
    console.error('[check-streaks]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export const GET = withCronLog('check-streaks', cronGetHandler);
