/**
 * GET    /api/vocab/exams/:examId — exam + course tree (units -> themes -> word ids).
 * PATCH  /api/vocab/exams/:examId — update the caller's goal for this exam / make it primary.
 * DELETE /api/vocab/exams/:examId — unfollow (blocked when locked by a cohort).
 */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { getExamById, getExamCourseTree, followExam, unfollowExam, getUserExams } from '@/lib/vocab/exams';

type Ctx = { params: Promise<{ examId: string }> };

async function parseId(ctx: Ctx): Promise<number> {
  const id = Number((await ctx.params).examId);
  if (!Number.isInteger(id) || id <= 0) throw new ApiException('Invalid exam id', 400);
  return id;
}

const patchSchema = z.object({
  targetScore: z.string().max(16).nullable().optional(),
  examDate: z.string().datetime().nullable().optional(),
  wordsPerDay: z.number().int().min(1).max(100).optional(),
  makePrimary: z.boolean().optional(),
});

function lockedGuard(e: unknown): never {
  if (e instanceof Error && e.message === 'EXAM_LOCKED_BY_COHORT') throw new ApiException('Your exam is set by your cohort', 403);
  throw e;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  return safeApiHandler(async () => {
    await requireExamUser();
    const id = await parseId(ctx);
    const exam = await getExamById(id);
    if (!exam) throw new ApiException('Exam not found', 404);
    return { exam, tree: await getExamCourseTree(id) };
  });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return safeApiHandler(async () => {
    const { userId } = await requireExamUser();
    const id = await parseId(ctx);
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) throw new ApiException('Invalid request body', 400);
    const d = parsed.data;
    try {
      await followExam(userId, id, {
        targetScore: d.targetScore,
        examDate: d.examDate === undefined ? undefined : d.examDate === null ? null : new Date(d.examDate),
        wordsPerDay: d.wordsPerDay,
        makePrimary: d.makePrimary,
      });
    } catch (e) { lockedGuard(e); }
    return { ok: true, mine: await getUserExams(userId) };
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return safeApiHandler(async () => {
    const { userId } = await requireExamUser();
    const id = await parseId(ctx);
    try { await unfollowExam(userId, id); } catch (e) { lockedGuard(e); }
    return { ok: true };
  });
}
