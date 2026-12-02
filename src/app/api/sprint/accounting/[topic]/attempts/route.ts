/**
 * POST /api/sprint/accounting/[topic]/attempts  { mode, answers: [{questionId, selectedKey, timeSpentMs}] }
 * Every attempt is stored; grading is redone server-side against the question bank.
 */
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireSprintAccess } from '@/lib/sprint/route-helpers';
import { parseMode, parseTopic, submitTopicAttempt } from '@/lib/sprint/topics';
import type { SprintSubmitAnswer } from '@/lib/sprint/types';

export async function POST(req: Request, { params }: { params: Promise<{ topic: string }> }) {
  return safeApiHandler(async () => {
    const user = await requireSprintAccess();
    const topic = parseTopic((await params).topic);
    const body = await req.json();
    const mode = parseMode(body?.mode);
    if (!Array.isArray(body?.answers)) throw new ApiException('Invalid answers', 400);
    const answers: SprintSubmitAnswer[] = body.answers.map((a: Record<string, unknown>) => ({
      questionId: Number(a?.questionId),
      selectedKey: a?.selectedKey ? String(a.selectedKey) : null,
      timeSpentMs: Number(a?.timeSpentMs) || 0,
    }));
    return submitTopicAttempt(user.id, topic, mode, answers);
  });
}
