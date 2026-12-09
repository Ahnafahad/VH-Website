import { getServerSession } from 'next-auth';
import { redirect }         from 'next/navigation';
import { eq }               from 'drizzle-orm';
import { authOptions }      from '@/lib/auth';
import { db, users }        from '@/lib/db';
import { getPracticePageData } from '@/lib/vocab/practice-data';
import { getDueCount }      from '../review/due-count';
import PracticeScreen          from './PracticeScreen';

export default async function PracticePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin?callbackUrl=/vocab/practice');

  const t0 = performance.now();
  const data = await getPracticePageData(session.user.email);
  const t1 = performance.now();
  if (!data) redirect('/vocab/onboarding');

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, session.user.email))
    .limit(1);
  const dueCount = user ? await getDueCount(user.id) : 0;

  console.log(`[DIAG practice] total=${(t1 - t0).toFixed(0)}ms`);

  return <PracticeScreen data={data} dueCount={dueCount} />;
}
