/**
 * /api/admin/content-review  (staff: admin | super_admin | instructor, via requireStaff)
 *   GET   ?kind=sense,translation,...&status=draft,approved   unified review queue
 *   POST  { kind, id, to }   draft -> approved -> published (or rejected), validated transitions; `published` is admin-tier only
 */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireStaff } from '@/lib/tests/route-helpers';
import { REVIEW_KINDS, canSetStatus, type ReviewKind, type ReviewStatus } from '@/lib/content-review/core';
import { listQueue, transition } from '@/lib/content-review/service';

const STATUSES = ['draft', 'approved', 'published', 'rejected'] as const;
const postSchema = z.object({
  kind: z.enum(REVIEW_KINDS as unknown as [ReviewKind, ...ReviewKind[]]),
  id: z.number().int().positive(),
  to: z.enum(STATUSES),
});

export async function GET(req: NextRequest) {
  return safeApiHandler(async () => {
    await requireStaff();
    const sp = req.nextUrl.searchParams;
    const kinds = sp.get('kind')?.split(',').filter((k): k is ReviewKind => (REVIEW_KINDS as readonly string[]).includes(k));
    const status = sp.get('status')?.split(',').filter((x): x is ReviewStatus => (STATUSES as readonly string[]).includes(x));
    return { items: await listQueue(kinds?.length ? kinds : undefined, status?.length ? status : undefined) };
  });
}

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const staff = await requireStaff();
    const parsed = postSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new ApiException('Invalid request body', 400);
    if (!canSetStatus(staff.role, parsed.data.to)) throw new ApiException('Only an administrator can publish content', 403, 'FORBIDDEN');
    const r = await transition(parsed.data.kind, parsed.data.id, parsed.data.to, staff.id);
    if (!r.ok) {
      if (r.reason === 'not_found') throw new ApiException('Item not found', 404);
      throw new ApiException(`Cannot move from ${r.from ?? 'this state'} to ${parsed.data.to}`, 409);
    }
    return { ok: true };
  });
}
