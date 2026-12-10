/**
 * POST /api/essays/[seriesId]/submit — finalises one essay, or several in one transaction.
 * Body: { essayIndex: number; pages: { key, width, height }[] } (pages in order)
 *    or { essays: { essayIndex, pages }[] } — required for a mock's written part (all parts at once).
 * First submissions close at the deadline; a rejected essay can be resubmitted any time.
 */

import { NextRequest } from 'next/server';
import { safeApiHandler } from '@/lib/api-utils';
import { parseId, requireUser } from '@/lib/essays/route-helpers';
import { submitEssay, submitEssays } from '@/lib/essays/service';

export async function POST(req: NextRequest, { params }: { params: Promise<{ seriesId: string }> }) {
  return safeApiHandler(async () => {
    const user = await requireUser();
    const seriesId = parseId((await params).seriesId);
    const body = (await req.json()) as { essayIndex?: number; pages?: unknown; essays?: { essayIndex: number; pages: unknown }[] };
    if (body.essays) return { essays: await submitEssays(user, seriesId, body.essays) };
    return submitEssay(user, seriesId, Number(body.essayIndex), body.pages);
  });
}
