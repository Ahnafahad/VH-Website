import { getServerSession } from 'next-auth';
import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';
import { db, users } from '@/lib/db';
import { getPrimaryExam } from '@/lib/vocab/exams';
import { offlineEnabled } from '@/lib/vocab/offline/core';
import OfflineScreen from './OfflineScreen';

export const dynamic = 'force-dynamic';

/** Offline study hub (flag LEXICORE_OFFLINE): download the primary exam's words, study them, see sync state. */
export default async function OfflinePage() {
  if (!offlineEnabled()) notFound();
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin?callbackUrl=/vocab/offline');
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, session.user.email)).limit(1);
  const exam = u ? await getPrimaryExam(u.id) : null;
  return <OfflineScreen exam={exam ? { id: exam.id, name: exam.displayName } : null} />;
}
