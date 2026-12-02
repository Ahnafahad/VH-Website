/** GET /api/sprint/accounting/[topic]/leaderboard?mode=du|all — top 5 + the viewer. */
import { safeApiHandler } from '@/lib/api-utils';
import { requireSprintAccess } from '@/lib/sprint/route-helpers';
import { parseMode, parseTopic, topicLeaderboard } from '@/lib/sprint/topics';

export async function GET(req: Request, { params }: { params: Promise<{ topic: string }> }) {
  return safeApiHandler(async () => {
    const user = await requireSprintAccess();
    const topic = parseTopic((await params).topic);
    const mode = parseMode(new URL(req.url).searchParams.get('mode'));
    return { rows: await topicLeaderboard(topic, mode, user.id) };
  });
}
