/**
 * GET /api/org/cohorts/:id/dashboard
 * Teacher dashboard data (seats, weekly completion, top missed words / confusion
 * pairs, private leaderboard). Allowed: a teacher member of this cohort, or any staff role.
 */
import { NextRequest } from 'next/server';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireUser } from '@/lib/tests/route-helpers';
import { cohortsEnabled } from '@/lib/cohorts/core';
import { canViewCohort, getCohortDashboard } from '@/lib/cohorts/service';

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return safeApiHandler(async () => {
    if (!cohortsEnabled()) throw new ApiException('Not found', 404, 'FEATURE_OFF');
    const user = await requireUser();
    const id = Number((await ctx.params).id);
    if (!Number.isInteger(id) || id <= 0) throw new ApiException('Invalid cohort id', 400);
    if (!(await canViewCohort({ id: user.id, role: user.role }, id))) throw new ApiException('Not found', 404);
    const data = await getCohortDashboard(id);
    if (!data) throw new ApiException('Not found', 404);
    return data;
  });
}
