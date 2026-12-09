/**
 * Admin cohorts (spec §6.3). Creating a cohort grants seats of paid access, so it is
 * ADMIN-only (admin | super_admin via isAdminRole), not instructor-level.
 *
 * GET  /api/admin/cohorts           list cohorts with seat usage
 * POST /api/admin/cohorts           { orgName, name, examId?, seatLimit, expiresAt?, teacherEmails? }
 *                                   returns the invite code ONCE (only its hash is stored)
 * 404 unless LEXICORE_COHORTS is on.
 */
import { NextRequest } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, cohorts, users } from '@/lib/db';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireUser } from '@/lib/tests/route-helpers';
import { isAdminRole } from '@/lib/auth/roles';
import { cohortsEnabled } from '@/lib/cohorts/core';
import { createCohort, addTeacher } from '@/lib/cohorts/service';

async function requireCohortAdmin() {
  if (!cohortsEnabled()) throw new ApiException('Not found', 404, 'FEATURE_OFF');
  const user = await requireUser();
  if (!isAdminRole(user.role)) throw new ApiException('Admin access required', 403, 'FORBIDDEN');
  return user;
}

const createSchema = z.object({
  orgName: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  examId: z.number().int().positive().nullable().optional(),
  seatLimit: z.number().int().min(1).max(5000),
  expiresAt: z.string().datetime().nullable().optional(),
  teacherEmails: z.array(z.string().email()).max(20).optional(),
});

export async function GET() {
  return safeApiHandler(async () => {
    await requireCohortAdmin();
    const rows = await db.select({
      id: cohorts.id, orgName: cohorts.orgName, name: cohorts.name, examId: cohorts.examId,
      seatLimit: cohorts.seatLimit, expiresAt: cohorts.expiresAt, hint: cohorts.inviteCodeHint,
      students: sql<number>`(SELECT COUNT(*) FROM cohort_memberships m WHERE m.cohort_id = ${cohorts.id} AND m.role = 'student')`,
    }).from(cohorts);
    return { cohorts: rows };
  });
}

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const admin = await requireCohortAdmin();
    const parsed = createSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new ApiException('Invalid request body', 400);
    const d = parsed.data;
    const { id, inviteCode } = await createCohort({
      orgName: d.orgName, name: d.name, examId: d.examId ?? null, seatLimit: d.seatLimit,
      expiresAt: d.expiresAt ? new Date(d.expiresAt) : null, createdBy: admin.id,
    });
    const missing: string[] = [];
    for (const email of d.teacherEmails ?? []) {
      const [t] = await db.select({ id: users.id }).from(users).where(eq(users.email, email.toLowerCase())).limit(1);
      if (t) await addTeacher(id, t.id); else missing.push(email);
    }
    return { id, inviteCode, teachersNotFound: missing };
  });
}
