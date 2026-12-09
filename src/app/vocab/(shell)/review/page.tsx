import { getServerSession } from 'next-auth';
import { redirect }         from 'next/navigation';
import { authOptions }      from '@/lib/auth';
import { eq }               from 'drizzle-orm';
import { db }               from '@/lib/db';
import { users }            from '@/lib/db/schema';
import { getReviewData }    from '@/lib/vocab/review-data';
import ReviewScreen         from './ReviewScreen';

/** Max cards in one review session; the hub still reports the full due count. */
const SESSION_CAP = 30;

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin?callbackUrl=/vocab/review');

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, session.user.email))
    .limit(1);

  if (!user) redirect('/vocab/onboarding');

  const { dueWords, weakWords } = await getReviewData(user.id);
  const { start } = await searchParams;

  return (
    <ReviewScreen
      words={dueWords.slice(0, SESSION_CAP)}
      dueCount={dueWords.length}
      weakWords={weakWords}
      autoStart={start === '1'}
    />
  );
}
