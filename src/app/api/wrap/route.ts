/**
 * GET /api/wrap — the caller's central BTH Wrap (IBA students only).
 * Staff may pass ?userId=<id> to preview any IBA student's wrap.
 */

import type { NextRequest } from 'next/server';
import { ApiException, safeApiHandler } from '@/lib/api-utils';
import { requireUser } from '@/lib/tests/route-helpers';
import { getUserById } from '@/lib/db-access-control';
import { isStaffRole } from '@/lib/auth/roles';
import { collectStats } from '@/lib/wrap/stats';
import { buildIbaWrap } from '@/lib/wrap/build';
import { getOrCreateLetter } from '@/lib/wrap/letter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  return safeApiHandler(async () => {
    const viewer = await requireUser();
    const asId = Number(req.nextUrl.searchParams.get('userId'));

    let student = viewer;
    if (asId) {
      if (!isStaffRole(viewer.role)) throw new ApiException('Staff only', 403, 'FORBIDDEN');
      const found = await getUserById(asId);
      if (!found) throw new ApiException('Student not found', 404, 'USER_NOT_FOUND');
      student = found;
    }
    if (!student.products.includes('iba')) {
      throw new ApiException('The BTH Wrap is for IBA students', 403, 'NO_WRAP');
    }

    const stats = await collectStats({ id: student.id, name: student.name, batch: student.batch ?? null }, 'iba');
    const draft = buildIbaWrap(stats, '');
    const letter = await getOrCreateLetter(student.id, stats.firstName, draft.archetype.name, draft.reading.opener, draft.cards);
    return { wrap: { ...draft, letter } };
  }, 'api/wrap');
}
