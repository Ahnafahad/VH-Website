/**
 * GET  /api/vocab/exams  — active exam catalogue + the caller's followed exams.
 * POST /api/vocab/exams  — follow an exam { examId, targetScore?, examDate?, wordsPerDay?, makePrimary? }.
 * Behind LEXICORE_MULTI_EXAM (404 when off).
 */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { listActiveExams, getUserExams, followExam, getExamById } from '@/lib/vocab/exams';

const followSchema = z.object({
  examId: z.number().int().positive(),
  targetScore: z.string().max(16).nullable().optional(),
  examDate: z.string().datetime().nullable().optional(),
  wordsPerDay: z.number().int().min(1).max(100).optional(),
  makePrimary: z.boolean().optional(),
});

export async function GET() {
  return safeApiHandler(async () => {
    const { userId } = await requireExamUser();
    const [catalogue, mine] = await Promise.all([listActiveExams(), getUserExams(userId)]);
    return { catalogue, mine };
  });
}

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const { userId } = await requireExamUser();
    const parsed = followSchema.safeParse(await req.json());
    if (!parsed.success) throw new ApiException('Invalid request body', 400);
    const d = parsed.data;
    const exam = await getExamById(d.examId);
    if (!exam) throw new ApiException('Exam not found', 404);
    try {
      await followExam(userId, d.examId, {
        targetScore: d.targetScore,
        examDate: d.examDate === undefined ? undefined : d.examDate === null ? null : new Date(d.examDate),
        wordsPerDay: d.wordsPerDay,
        makePrimary: d.makePrimary,
      });
    } catch (e) {
      if (e instanceof Error && e.message === 'EXAM_LOCKED_BY_COHORT') throw new ApiException('Your exam is set by your cohort', 403);
      throw e;
    }
    return { ok: true, mine: await getUserExams(userId) };
  });
}
