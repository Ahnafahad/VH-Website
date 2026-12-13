import { getServerSession } from 'next-auth/next';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth/roles';

// Admin-only section: the nav shows it to admins only, and its APIs check isAdminRole.
// AdminLayout already admits staff (incl. instructors); this closes the typed-URL gap.
export default async function AdminOnlyLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!isAdminRole(session?.user?.role)) redirect('/admin/today');
  return <>{children}</>;
}
