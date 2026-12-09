/**
 * GET /api/vocab/wrap — the caller's LexiCore Wrap (7 screens, vocab only).
 * `live` says whether it should open by itself right now (inside the window).
 * Returns { wrap: null } when the learner hasn't done enough for one yet.
 * Staff may pass ?userId=<id> to preview any learner's wrap.
 */

import type { NextRequest } from 'next/server';
import { ApiException, safeApiHandler } from '@/lib/api-utils';
import { requireUser } from '@/lib/tests/route-helpers';
import { getUserById } from '@/lib/db-access-control';
import { isStaffRole } from '@/lib/auth/roles';
import { collectStats } from '@/lib/wrap/stats';
import { getUserTimeZone } from '@/lib/time/user-timezone';
import { userOffsetSeconds } from '@/lib/time/user-time';
import { buildLexiWrap, isLexiWrapLive, lexiEligible } from '@/lib/vocab/wrap';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return safeApiHandler(async () => {
    const viewer = await requireUser();
    const asId = Number(req.nextUrl.searchParams.get('userId'));
    let learner = viewer;
    if (asId) {
      if (!isStaffRole(viewer.role)) throw new ApiException('Staff only', 403, 'FORBIDDEN');
      const found = await getUserById(asId);
      if (!found) throw new ApiException('Learner not found', 404, 'USER_NOT_FOUND');
      learner = found;
    }
    const live = isLexiWrapLive();
    // Outside the window, only staff previews do the work.
    if (!live && !isStaffRole(viewer.role)) return { live, wrap: null };

    // Hour/day buckets follow the learner's zone (NULL / flag off = Dhaka, as before).
    const tz = await getUserTimeZone(learner.id);
    const stats = await collectStats({ id: learner.id, name: learner.name, batch: learner.batch ?? null }, 'lexicore',
      { offsetSec: userOffsetSeconds(new Date(), tz) });
    if (!lexiEligible(stats)) return { live, wrap: null };
    return { live, wrap: buildLexiWrap(stats, { examBound: learner.products.includes('iba') }) };
  }, 'api/vocab/wrap');
}
