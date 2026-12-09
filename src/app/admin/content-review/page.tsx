import { getServerSession } from 'next-auth/next';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { isStaffRole, isAdminRole } from '@/lib/auth/roles';
import ContentReviewClient from '@/components/admin/lms/ContentReviewClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Content review | Admin' };

// Staff tier may review and approve; only the admin tier may publish (enforced server side in the API route).
export default async function ContentReviewPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin');
  if (!isStaffRole(session.user.role)) redirect('/admin');
  return <ContentReviewClient canPublish={isAdminRole(session.user.role)} />;
}
