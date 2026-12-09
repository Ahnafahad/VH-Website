/**
 * GET /api/vocab/leaderboard/segment?examId=<id>&country=<ISO2>
 *
 * Weekly leaderboard segmented by (exam, country) (spec §6.1). Public names use
 * the nickname, else a masked real name. Both filters are optional. Behind
 * LEXICORE_MULTI_EXAM.
 */
import { NextRequest } from 'next/server';
import { and, desc, eq, ne, inArray, type SQL } from 'drizzle-orm';
import { db, users, vocabUserProgress, vocabUserExams } from '@/lib/db';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { normalizeCountry, publicName } from '@/lib/vocab/profile-prefs';

export async function GET(req: NextRequest) {
  return safeApiHandler(async () => {
    const { userId } = await requireExamUser();
    const examRaw = req.nextUrl.searchParams.get('examId');
    const examId = examRaw === null ? null : Number(examRaw);
    if (examId !== null && (!Number.isInteger(examId) || examId <= 0)) throw new ApiException('Invalid examId', 400);
    const countryRaw = req.nextUrl.searchParams.get('country');
    const country = countryRaw === null ? null : normalizeCountry(countryRaw);
    if (countryRaw !== null && !country) throw new ApiException('Invalid country', 400);

    const where: SQL[] = [ne(users.status, 'inactive')];
    if (country) where.push(eq(users.countryCode, country));
    if (examId !== null) {
      const members = await db.select({ userId: vocabUserExams.userId }).from(vocabUserExams).where(eq(vocabUserExams.examId, examId));
      if (members.length === 0) return { entries: [], examId, country };
      where.push(inArray(users.id, members.map((m) => m.userId)));
    }

    const rows = await db
      .select({ userId: vocabUserProgress.userId, points: vocabUserProgress.weeklyPoints, name: users.name, nickname: users.nickname })
      .from(vocabUserProgress)
      .innerJoin(users, eq(vocabUserProgress.userId, users.id))
      .where(and(...where))
      .orderBy(desc(vocabUserProgress.weeklyPoints))
      .limit(20);

    return {
      examId, country,
      entries: rows.map((r, i) => ({
        rank: i + 1, displayName: publicName(r.name, r.nickname), weeklyPoints: r.points ?? 0, isMe: r.userId === userId,
      })),
    };
  });
}
