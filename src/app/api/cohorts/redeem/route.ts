/**
 * POST /api/cohorts/redeem  { code }
 * Redeem a cohort invite code: joins as a student, locks the exam, grants the
 * cohort entitlement. Rate limited (codes are short). 404 unless LEXICORE_COHORTS is on.
 */
import { NextRequest } from 'next/server';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { rateLimit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/tests/route-helpers';
import { cohortsEnabled } from '@/lib/cohorts/core';
import { redeemInvite, CohortError } from '@/lib/cohorts/service';

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    if (!cohortsEnabled()) throw new ApiException('Not found', 404, 'FEATURE_OFF');
    const user = await requireUser();
    if (!(await rateLimit(`${user.id}:cohort_redeem`, 10, 60 * 60_000))) {
      throw new ApiException('Too many attempts. Try again later.', 429);
    }
    const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
    if (typeof body?.code !== 'string' || body.code.length < 4 || body.code.length > 32) {
      throw new ApiException('Enter your invite code', 400);
    }
    try {
      const r = await redeemInvite(user.id, body.code);
      return { ok: true, ...r };
    } catch (e) {
      if (e instanceof CohortError) {
        const status = e.code === 'NOT_FOUND' ? 404 : 409;
        throw new ApiException(e.message, status, e.code);
      }
      throw e;
    }
  });
}
