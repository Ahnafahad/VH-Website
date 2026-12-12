import MockResultsClient from '@/components/admin/lms/MockResultsClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mock results | Admin' };

// Staff gating is enforced by app/admin/layout.tsx and by requireStaff() on /api/admin/mocks/[id]/leaderboard.
export default async function MockResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MockResultsClient id={Number(id)} />;
}
