/** GET /api/vocab/exams/:examId/words — word ids in this exam's word set. */
import { NextRequest } from 'next/server';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { getExamWordIds } from '@/lib/vocab/exams';

export async function GET(_req: NextRequest, ctx: { params: Promise<{ examId: string }> }) {
  return safeApiHandler(async () => {
    await requireExamUser();
    const id = Number((await ctx.params).examId);
    if (!Number.isInteger(id) || id <= 0) throw new ApiException('Invalid exam id', 400);
    const wordIds = await getExamWordIds(id);
    return { examId: id, count: wordIds.length, wordIds };
  });
}
