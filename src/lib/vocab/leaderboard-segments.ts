/**
 * What the leaderboard segment switcher needs about the viewer (spec 6.1): their primary exam, country and
 * public nickname. Null when the multi-exam flag is off or the columns are not pushed yet (UI stays as before).
 */
import { eq } from 'drizzle-orm';
import { db, users } from '@/lib/db';
import { multiExamEnabled } from '@/lib/vocab/exams/flag';
import { getPrimaryExam } from '@/lib/vocab/exams';

export interface SegmentContext {
  examId: number | null;
  examName: string | null;
  country: string | null;
  nickname: string | null;
}

export async function getSegmentContext(email: string): Promise<SegmentContext | null> {
  if (!multiExamEnabled()) return null;
  try {
    const [u] = await db.select({ id: users.id, nickname: users.nickname, country: users.countryCode })
      .from(users).where(eq(users.email, email)).limit(1);
    if (!u) return null;
    const exam = await getPrimaryExam(u.id);
    return { examId: exam?.id ?? null, examName: exam?.displayName ?? null, country: u.country ?? null, nickname: u.nickname ?? null };
  } catch {
    return null;
  }
}
