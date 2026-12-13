import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import TodayClient from '@/components/admin/lms/TodayClient';
import type { BatchOption } from '@/components/admin/lms/TodayClient';
import TodayQueue from '@/components/admin/TodayQueue';
import type { AdminRole } from '@/components/admin/admin-nav';
import { adminApiFetch } from '@/lib/lms/admin-fetch';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Today | Admin' };

export default async function TodayPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin');

  // Fetch today's sessions server-side so the page has data on first paint
  let data = { sessions: [] as Parameters<typeof TodayClient>[0]['initial']['sessions'], assignmentsDue48h: 0 };
  let loadFailed = false;
  try {
    const res = await adminApiFetch('/api/lms/admin/today');
    if (res.ok) {
      const json = await res.json() as typeof data;
      data = json;
    } else {
      loadFailed = true;
    }
  } catch {
    loadFailed = true;
  }

  let batches: BatchOption[] = [];
  try {
    const batchesRes = await adminApiFetch('/api/admin/batches');
    if (batchesRes.ok) batches = (await batchesRes.json() as { batches: BatchOption[] }).batches;
  } catch {
    // batch dropdown degrades to "All batches" only
  }

  const role = session.user.role as AdminRole; // the admin layout already limits this area to staff roles

  return (
    <>
      <TodayQueue role={role} />
      <TodayClient initial={data} batches={batches} loadFailed={loadFailed} adminName={session.user.name ?? ''} />
    </>
  );
}
