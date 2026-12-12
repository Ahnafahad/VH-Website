/**
 * PATCH /api/admin/tests/[id]
 * Staff-only (admin/super_admin/instructor) test settings: status
 * (draft/published/archived), allowedProducts, force-publish/unpublish
 * results.
 * Body: { status?, allowedProducts?: string[] | null, publishResults?: boolean }
 */

import { NextRequest, after } from 'next/server';
import { notifyMockPublished } from '@/lib/mocks/notify';
import { z } from 'zod';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { tests, testAttempts, testWindows } from '@/lib/db/schema';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireUser, requireStaff } from '@/lib/tests/route-helpers';
import { isAdminRole, isStaffRole } from '@/lib/auth/roles';
import { effectiveWindowState } from '@/lib/tests/windows';
import { loadTestSummaryExtras } from '@/lib/tests/summaries';
import { buildHistogram, normalizeCategory, CATEGORY_MAX_LENGTH } from '@/lib/tests/library';
import { recordAudit } from '@/lib/audit-log';

const bodySchema = z.object({
  status: z.enum(['draft', 'published', 'archived']).optional(),
  allowedProducts: z.array(z.string()).nullable().optional(),
  publishResults: z.boolean().optional(),
  syllabus: z.string().nullable().optional(),
  // Library category; null / blank / "Unsorted" clears it.
  category: z.string().max(CATEGORY_MAX_LENGTH).nullable().optional(),
});

/**
 * GET /api/admin/tests/[id]
 * Staff: one test with windows, attempt counts, score stats and the score histogram
 * (feeds the per-test page /admin/tests/[id]).
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return safeApiHandler(async () => {
    await requireStaff();
    const id = parseInt((await params).id, 10);
    if (Number.isNaN(id)) throw new ApiException('Invalid test id', 400);

    const t = await db.select().from(tests).where(eq(tests.id, id)).get();
    if (!t) throw new ApiException('Test not found', 404);

    const now = new Date();
    const [windows, counts, extras] = await Promise.all([
      db.select().from(testWindows).where(eq(testWindows.testId, id)),
      db.select({
        status: testAttempts.status,
        count: sql<number>`count(*)`.mapWith(Number),
      }).from(testAttempts).where(eq(testAttempts.testId, id)).groupBy(testAttempts.status),
      loadTestSummaryExtras([t]),
    ]);
    const { scores, ...summary } = extras.get(id)!;

    return {
      test: {
        ...summary,
        id: t.id,
        slug: t.slug,
        title: t.title,
        bucket: t.bucket,
        status: t.status,
        category: t.category ?? null,
        isMock: t.isMock,
        electiveCount: t.electiveCount ?? null,
        essaySeriesId: t.essaySeriesId ?? null,
        totalQuestions: t.totalQuestions,
        totalMarks: t.totalMarks,
        allowedProducts: t.allowedProducts ? JSON.parse(t.allowedProducts) : null,
        resultsPublishedAt: t.resultsPublishedAt?.getTime() ?? null,
        syllabus: t.syllabus ?? null,
        createdAt: t.createdAt.getTime(),
        windows: windows
          .sort((a, b) => a.opensAt.getTime() - b.opensAt.getTime())
          .map(w => ({
            id: w.id,
            mode: w.mode,
            opensAt: w.opensAt.getTime(),
            closesAt: w.closesAt.getTime(),
            durationMinutes: w.durationMinutes,
            classSessionId: w.classSessionId,
            status: w.status,
            state: effectiveWindowState(w, now),
          })),
        attemptCounts: {
          inProgress: counts.find(c => c.status === 'in_progress')?.count ?? 0,
          submitted: counts.find(c => c.status === 'submitted')?.count ?? 0,
          banned: counts.find(c => c.status === 'banned')?.count ?? 0,
        },
      },
      histogram: buildHistogram(scores, t.totalMarks),
    };
  }, 'admin/tests/[id]');
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return safeApiHandler(async () => {
    const user = await requireUser();
    if (!isStaffRole(user.role)) {
      throw new ApiException('Staff access required', 403);
    }

    const id = parseInt((await params).id, 10);
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) throw new ApiException('Invalid body', 400);
    const { status, allowedProducts, publishResults, syllabus, category } = parsed.data;

    const test = await db.select().from(tests).where(eq(tests.id, id)).get();
    if (!test) throw new ApiException('Test not found', 404);

    await db.update(tests).set({
      ...(status !== undefined ? { status } : {}),
      ...(allowedProducts !== undefined
        ? { allowedProducts: allowedProducts === null ? null : JSON.stringify(allowedProducts) }
        : {}),
      ...(publishResults !== undefined
        ? { resultsPublishedAt: publishResults ? new Date() : null }
        : {}),
      ...(syllabus !== undefined ? { syllabus } : {}),
      ...(category !== undefined ? { category: normalizeCategory(category) } : {}),
      updatedAt: new Date(),
    }).where(eq(tests.id, id));

    // First publish of a mock's results: email everyone who sat it their final rank (once per mock).
    if (publishResults === true && test.isMock && test.resultsPublishedAt == null) {
      after(() => notifyMockPublished(id).catch(err => console.error('[mocks] rank email failed', err)));
    }

    recordAudit({
      actorUserId: user.id,
      action:      'test.update',
      entityType:  'test',
      entityId:    id,
      before:      { status: test.status, allowedProducts: test.allowedProducts, resultsPublishedAt: test.resultsPublishedAt?.getTime() ?? null },
      after:       { status: status ?? test.status, allowedProducts: allowedProducts === undefined ? test.allowedProducts : allowedProducts, resultsPublishedAt: publishResults === undefined ? (test.resultsPublishedAt?.getTime() ?? null) : (publishResults ? Date.now() : null) },
    }).catch(() => {});

    return { updated: true };
  });
}

/**
 * DELETE /api/admin/tests/[id]
 * Admin/super_admin only. Removes a mistakenly created draft/archived test with its windows,
 * sections and questions (FK cascades). Refused for published tests and any test with attempts.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return safeApiHandler(async () => {
    const user = await requireUser();
    if (!isAdminRole(user.role)) throw new ApiException('Admin access required', 403);

    const id = parseInt((await params).id, 10);
    const test = await db.select().from(tests).where(eq(tests.id, id)).get();
    if (!test) throw new ApiException('Test not found', 404);
    if (test.status === 'published') {
      throw new ApiException('Move the test to draft or archived before deleting it', 409);
    }
    const attempt = await db.select({ id: testAttempts.id }).from(testAttempts)
      .where(eq(testAttempts.testId, id)).get();
    if (attempt) {
      throw new ApiException('This test has student attempts and cannot be deleted; keep it archived', 409);
    }

    await db.delete(tests).where(eq(tests.id, id));
    recordAudit({ actorUserId: user.id, action: 'test.delete', entityType: 'test', entityId: id, before: { slug: test.slug, title: test.title, status: test.status } }).catch(() => {});
    return { deleted: true };
  });
}
