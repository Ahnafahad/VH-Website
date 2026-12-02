/** GET /api/sprint/accounting — the 29 topics with question counts per mode + the viewer's best. */
import { safeApiHandler } from '@/lib/api-utils';
import { requireSprintAccess } from '@/lib/sprint/route-helpers';
import { listTopics, ROUND_SIZE } from '@/lib/sprint/topics';

export async function GET() {
  return safeApiHandler(async () => {
    const user = await requireSprintAccess();
    return { topics: await listTopics(user.id), roundSize: ROUND_SIZE };
  });
}
