import { type NextRequest } from 'next/server';
import { ApiException, safeApiHandler } from '@/lib/api-utils';
import { isAdminRole } from '@/lib/auth/roles';
import { getProgressSummary, getStudentReport } from '@/lib/mocks/student-report-data';
import { requireStaff } from '@/lib/tests/route-helpers';

export const dynamic = 'force-dynamic';

/** ?bucket= : every student's progress on that programme's mocks. ?bucket=&userId= : one student's report. */
export async function GET(request: NextRequest) {
  return safeApiHandler(async () => {
    const user = await requireStaff();
    if (!isAdminRole(user.role)) throw new ApiException('Admin access required', 403, 'FORBIDDEN');

    const params = request.nextUrl.searchParams;
    const bucket = params.get('bucket') || null;
    const raw = params.get('userId');
    if (raw === null) return getProgressSummary(bucket);

    const userId = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(userId) || userId < 1) {
      throw new ApiException('Invalid user ID', 400, 'INVALID_USER_ID');
    }
    if (!bucket) throw new ApiException('Programme required', 400, 'INVALID_BUCKET');
    const report = await getStudentReport(userId, bucket);
    if (!report) throw new ApiException('No submitted mock results found for this student', 404, 'REPORT_NOT_FOUND');
    return report;
  });
}
