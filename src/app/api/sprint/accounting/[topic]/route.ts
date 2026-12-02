/** GET /api/sprint/accounting/[topic]?mode=du|all — a fresh random round for this topic. */
import { safeApiHandler } from '@/lib/api-utils';
import { requireSprintAccess } from '@/lib/sprint/route-helpers';
import { drawRound, parseMode, parseTopic, topicName } from '@/lib/sprint/topics';

export async function GET(req: Request, { params }: { params: Promise<{ topic: string }> }) {
  return safeApiHandler(async () => {
    await requireSprintAccess();
    const topic = parseTopic((await params).topic);
    const mode = parseMode(new URL(req.url).searchParams.get('mode'));
    return { topic, name: topicName(topic), mode, questions: drawRound(topic, mode) };
  });
}
