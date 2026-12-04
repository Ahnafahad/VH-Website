/**
 * /wrapped — the central BTH Wrap. Only IBA students see it; everyone else,
 * signed out included, gets a 404. Staff can preview a student with
 * /wrapped?userId=<id>.
 */

import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserByEmail } from '@/lib/db-access-control';
import { isStaffRole } from '@/lib/auth/roles';
import WrappedClient from './WrappedClient';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ userId?: string }> }) {
  const email = (await getServerSession(authOptions))?.user?.email;
  if (!email) notFound();
  const user = await getUserByEmail(email);
  if (!user) notFound();
  const previewing = Boolean(Number((await searchParams).userId)) && isStaffRole(user.role);
  if (!previewing && !user.products.includes('iba')) notFound();
  return <WrappedClient />;
}
