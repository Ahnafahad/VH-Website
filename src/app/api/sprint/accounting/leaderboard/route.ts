/** GET /api/sprint/accounting/leaderboard?mode=du|all — overall board across all topics. */
import { safeApiHandler } from '@/lib/api-utils';
import { requireSprintAccess } from '@/lib/sprint/route-helpers';
import { overallLeaderboard, parseMode, TOPIC_COUNT } from '@/lib/sprint/topics';

export async function GET(req: Request) {
  return safeApiHandler(async () => {
    const user = await requireSprintAccess();
    const mode = parseMode(new URL(req.url).searchParams.get('mode'));
    return { rows: await overallLeaderboard(mode, user.id), topicCount: TOPIC_COUNT };
  });
}
