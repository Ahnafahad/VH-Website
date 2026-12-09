/**
 * Cohorts (spec §6.3): create, redeem an invite code, teacher dashboard data.
 * Redeeming locks the student to the cohort's exam and grants a cohort entitlement
 * that lasts until the cohort expires (read by plan.ts `isUnlimited`).
 */

import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  db, users, cohorts, cohortMemberships, entitlements, vocabUserExams, vocabUserProgress,
  vocabConfusionPairs, vocabQuizAnswers, vocabWords,
} from '@/lib/db';
import { isAdminRole } from '@/lib/auth/roles';
import { publicName } from '@/lib/vocab/profile-prefs';
import { userWeekStart } from '@/lib/time/user-time';
import {
  generateInviteCode, hashInviteCode, inviteHint, redeemBlock, weeklyCompletionPct,
} from './core';

export class CohortError extends Error {
  constructor(public code: 'NOT_FOUND' | 'EXPIRED' | 'FULL' | 'FORBIDDEN', message: string) { super(message); }
}

export async function createCohort(input: {
  orgName: string; name: string; examId: number | null; seatLimit: number; expiresAt: Date | null; createdBy: number;
}): Promise<{ id: number; inviteCode: string }> {
  const inviteCode = generateInviteCode();
  const [row] = await db.insert(cohorts).values({
    orgName: input.orgName, name: input.name, examId: input.examId, seatLimit: input.seatLimit,
    expiresAt: input.expiresAt, inviteCodeHash: hashInviteCode(inviteCode), inviteCodeHint: inviteHint(inviteCode),
    createdBy: input.createdBy,
  }).returning({ id: cohorts.id });
  // The plain code is returned exactly once; only the hash is stored.
  return { id: row.id, inviteCode };
}

export async function addTeacher(cohortId: number, userId: number): Promise<void> {
  await db.insert(cohortMemberships).values({ cohortId, userId, role: 'teacher' })
    .onConflictDoUpdate({ target: [cohortMemberships.cohortId, cohortMemberships.userId], set: { role: 'teacher' } });
}

/** Redeem: lock exam + grant cohort entitlement. Idempotent for an existing member. The seat cap is enforced by SQL. */
export async function redeemInvite(userId: number, code: string, now: Date = new Date()): Promise<{ cohortId: number; examId: number | null }> {
  const [cohort] = await db.select().from(cohorts).where(eq(cohorts.inviteCodeHash, hashInviteCode(code))).limit(1);
  if (!cohort) throw new CohortError('NOT_FOUND', 'That invite code is not valid');

  return db.transaction(async (tx) => {
    const members = await tx.select({ userId: cohortMemberships.userId, role: cohortMemberships.role })
      .from(cohortMemberships).where(eq(cohortMemberships.cohortId, cohort.id));
    const students = members.filter((m) => m.role === 'student').length;
    const already = members.some((m) => m.userId === userId);
    const block = redeemBlock(cohort, students, already, now);
    if (block === 'expired') throw new CohortError('EXPIRED', 'This cohort has ended');
    if (block === 'full') throw new CohortError('FULL', 'This cohort has no seats left');

    if (!already) {
      // Atomic seat check: a single INSERT ... SELECT ... WHERE (count) < limit, so parallel redeems cannot
      // overshoot the seat limit (security review M4). 0 rows = full, or the user joined concurrently.
      const ins = await tx.run(sql`
        INSERT OR IGNORE INTO cohort_memberships (cohort_id, user_id, role, joined_at)
        SELECT ${cohort.id}, ${userId}, 'student', ${Math.floor(now.getTime() / 1000)}
         WHERE (SELECT COUNT(*) FROM cohort_memberships WHERE cohort_id = ${cohort.id} AND role = 'student') < ${cohort.seatLimit}`);
      if (ins.rowsAffected === 0) {
        const [now2] = await tx.select({ id: cohortMemberships.id }).from(cohortMemberships)
          .where(and(eq(cohortMemberships.cohortId, cohort.id), eq(cohortMemberships.userId, userId))).limit(1);
        if (!now2) throw new CohortError('FULL', 'This cohort has no seats left');
      }
    }

    if (cohort.examId !== null) {
      // Auto-lock the student to the cohort's exam and make it primary.
      await tx.update(vocabUserExams).set({ isPrimary: false }).where(eq(vocabUserExams.userId, userId));
      await tx.insert(vocabUserExams).values({ userId, examId: cohort.examId, isPrimary: true, isLockedByCohort: true })
        .onConflictDoUpdate({
          target: [vocabUserExams.userId, vocabUserExams.examId],
          set: { isPrimary: true, isLockedByCohort: true, updatedAt: now },
        });
    }

    // Full access for the batch window; unique (source, externalRef) makes a re-redeem a no-op.
    await tx.insert(entitlements).values({
      userId, source: 'cohort', sku: 'cohort_seat', examId: cohort.examId, cohortId: cohort.id,
      startsAt: now, expiresAt: cohort.expiresAt, externalRef: `cohort:${cohort.id}:user:${userId}`,
    }).onConflictDoNothing();

    return { cohortId: cohort.id, examId: cohort.examId };
  });
}

/** Admin tier sees every cohort; everyone else (instructors included) only cohorts where they are a teacher member. */
export async function canViewCohort(user: { id: number; role: string | null }, cohortId: number): Promise<boolean> {
  if (isAdminRole(user.role)) return true;
  const [m] = await db.select({ role: cohortMemberships.role }).from(cohortMemberships)
    .where(and(eq(cohortMemberships.cohortId, cohortId), eq(cohortMemberships.userId, user.id))).limit(1);
  return m?.role === 'teacher';
}

export async function getCohortDashboard(cohortId: number, now: Date = new Date()) {
  // Explicit columns: never return inviteCodeHash (security review M3).
  const [cohort] = await db.select({
    id: cohorts.id, orgName: cohorts.orgName, name: cohorts.name, examId: cohorts.examId,
    seatLimit: cohorts.seatLimit, expiresAt: cohorts.expiresAt, inviteCodeHint: cohorts.inviteCodeHint,
  }).from(cohorts).where(eq(cohorts.id, cohortId)).limit(1);
  if (!cohort) return null;

  const studentRows = await db
    .select({ userId: users.id, name: users.name, nickname: users.nickname })
    .from(cohortMemberships)
    .innerJoin(users, eq(users.id, cohortMemberships.userId))
    .where(and(eq(cohortMemberships.cohortId, cohortId), eq(cohortMemberships.role, 'student')));
  const ids = studentRows.map((s) => s.userId);
  const nameOf = new Map(studentRows.map((s) => [s.userId, publicName(s.name, s.nickname)]));

  const empty = { cohort, seats: { used: 0, limit: cohort.seatLimit }, weekly: [], missedWords: [], confusionPairs: [], leaderboard: [] };
  if (ids.length === 0) return empty;

  const weekStartSec = Math.floor(userWeekStart(now).getTime() / 1000);
  const [activity, progress, missed, pairs] = await Promise.all([
    // distinct study days this week per student, from the SRS audit log
    db.all<{ user_id: number; days: number }>(sql`
      SELECT user_id, COUNT(DISTINCT date(created_at, 'unixepoch', '+6 hours')) AS days
        FROM vocab_srs_events WHERE created_at >= ${weekStartSec} AND user_id IN (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})
       GROUP BY user_id`),
    db.select({ userId: vocabUserProgress.userId, points: vocabUserProgress.weeklyPoints }).from(vocabUserProgress)
      .where(inArray(vocabUserProgress.userId, ids)).orderBy(desc(vocabUserProgress.weeklyPoints)),
    db.select({ wordId: vocabQuizAnswers.wordId, word: vocabWords.word, misses: sql<number>`COUNT(*)` })
      .from(vocabQuizAnswers).innerJoin(vocabWords, eq(vocabWords.id, vocabQuizAnswers.wordId))
      .where(and(inArray(vocabQuizAnswers.userId, ids), eq(vocabQuizAnswers.isCorrect, false)))
      .groupBy(vocabQuizAnswers.wordId).orderBy(desc(sql`COUNT(*)`)).limit(20),
    db.select({ a: vocabConfusionPairs.wordAId, b: vocabConfusionPairs.wordBId, total: sql<number>`SUM(${vocabConfusionPairs.count})` })
      .from(vocabConfusionPairs).where(inArray(vocabConfusionPairs.userId, ids))
      .groupBy(vocabConfusionPairs.wordAId, vocabConfusionPairs.wordBId).orderBy(desc(sql`SUM(${vocabConfusionPairs.count})`)).limit(20),
  ]);

  const pairWordIds = [...new Set(pairs.flatMap((p) => [p.a, p.b]))];
  const pairWords = pairWordIds.length
    ? await db.select({ id: vocabWords.id, word: vocabWords.word }).from(vocabWords).where(inArray(vocabWords.id, pairWordIds))
    : [];
  const wordName = new Map(pairWords.map((w) => [w.id, w.word]));
  const daysBy = new Map(activity.map((r) => [Number(r.user_id), Number(r.days)]));

  return {
    cohort,
    seats: { used: ids.length, limit: cohort.seatLimit },
    weekly: ids.map((id) => ({ userId: id, name: nameOf.get(id) ?? 'Student', completionPct: weeklyCompletionPct(daysBy.get(id) ?? 0) })),
    missedWords: missed.map((m) => ({ wordId: m.wordId, word: m.word, misses: Number(m.misses) })),
    confusionPairs: pairs.map((p) => ({ a: wordName.get(p.a) ?? '?', b: wordName.get(p.b) ?? '?', total: Number(p.total) })),
    leaderboard: progress.map((p, i) => ({ rank: i + 1, name: nameOf.get(p.userId) ?? 'Student', points: p.points ?? 0 })),
  };
}

export type CohortDashboard = NonNullable<Awaited<ReturnType<typeof getCohortDashboard>>>;
