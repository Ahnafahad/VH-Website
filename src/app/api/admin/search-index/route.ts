/**
 * GET /api/admin/search-index — compact record index for the admin jump palette (Ctrl/Cmd-K).
 * Staff-only (requireStaff, same gate as /api/admin/mocks). Read-only; returns only names/titles the admin UI
 * already shows, never email/phone. Instructors never receive records whose page the super admin hid.
 */

import { NextResponse } from 'next/server';
import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';
import { createErrorResponse } from '@/lib/api-utils';
import { requireStaff } from '@/lib/tests/route-helpers';
import { db } from '@/lib/db';
import { assignments, classSessions, materials, tests, users } from '@/lib/db/schema';
import { getInstructorHidden, isPathHidden } from '@/lib/super/security/permissions';

const DAY_MS = 24 * 60 * 60 * 1000;

type RecordType = 'student' | 'class' | 'material' | 'homework' | 'mock';
const SECTION: Record<RecordType, string> = {
  student: '/admin/students', class: '/admin/classes', material: '/admin/materials',
  homework: '/admin/homework', mock: '/admin/mocks',
};
interface Row { t: RecordType; id: number; label: string; sub: string; href: string }

const day = (d: Date) => d.toISOString().slice(0, 10);
const join = (...p: (string | null | undefined)[]) => p.filter(Boolean).join(' · ');

export async function GET() {
  try {
    const user = await requireStaff();
    const hidden = user.role === 'instructor' ? await getInstructorHidden(user.id) : [];
    const now = Date.now();

    const [studentRows, classRows, materialRows, homeworkRows, mockRows] = await Promise.all([
      db.select({ id: users.id, name: users.name, studentId: users.studentId }).from(users)
        .where(and(eq(users.role, 'student'), eq(users.status, 'active'))).orderBy(asc(users.name)).limit(1500),
      db.select({ id: classSessions.id, title: classSessions.title, subject: classSessions.subject, at: classSessions.scheduledAt })
        .from(classSessions)
        .where(and(gte(classSessions.scheduledAt, new Date(now - 120 * DAY_MS)), lte(classSessions.scheduledAt, new Date(now + 60 * DAY_MS))))
        .orderBy(desc(classSessions.scheduledAt)).limit(600),
      db.select({ id: materials.id, title: materials.title, subject: materials.subject, type: materials.type, classId: materials.classSessionId })
        .from(materials).orderBy(desc(materials.createdAt)).limit(400),
      db.select({ id: assignments.id, title: assignments.title, due: assignments.dueAt, classId: assignments.classSessionId })
        .from(assignments).orderBy(desc(assignments.createdAt)).limit(300),
      db.select({ id: tests.id, title: tests.title }).from(tests).where(eq(tests.isMock, true)).orderBy(desc(tests.id)).limit(200),
    ]);

    const rows: Row[] = [
      ...studentRows.map((r): Row => ({ t: 'student', id: r.id, label: r.name, sub: r.studentId ?? '', href: `/admin/students/${r.id}` })),
      ...classRows.map((r): Row => ({ t: 'class', id: r.id, label: r.title, sub: join(day(r.at), r.subject), href: `/admin/classes/${r.id}` })),
      ...materialRows.map((r): Row => ({
        t: 'material', id: r.id, label: r.title, sub: join(r.subject, r.type),
        href: r.classId ? `/admin/classes/${r.classId}` : '/admin/materials',
      })),
      ...homeworkRows.map((r): Row => ({
        t: 'homework', id: r.id, label: r.title, sub: `Due ${day(r.due)}`,
        href: r.classId ? `/admin/classes/${r.classId}` : '/admin/homework',
      })),
      ...mockRows.map((r): Row => ({ t: 'mock', id: r.id, label: r.title, sub: '', href: `/admin/mocks/${r.id}` })),
    ];

    // A record is searchable only if its own section is visible. Materials and homework open
    // their class page; when Classes is hidden for this instructor, they open their own list instead.
    const visible = hidden.length
      ? rows
          .filter(r => !isPathHidden(SECTION[r.t], hidden))
          .map(r => (isPathHidden(r.href, hidden) ? { ...r, href: SECTION[r.t] } : r))
      : rows;
    return NextResponse.json(visible.slice(0, 3000), { headers: { 'Cache-Control': 'private, max-age=60' } });
  } catch (error) {
    return createErrorResponse(error);
  }
}
