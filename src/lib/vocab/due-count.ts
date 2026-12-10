import { and, count, eq, lte } from 'drizzle-orm';
import { db, users } from '@/lib/db';
import { vocabUserWordRecords } from '@/lib/db/schema';

/** Words due for SRS review right now. Drives the badge on the Learn "Review" segment. */
export async function getDueCount(userId: number): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(vocabUserWordRecords)
    .where(and(
      eq(vocabUserWordRecords.userId, userId),
      eq(vocabUserWordRecords.inSrsPool, true),
      lte(vocabUserWordRecords.srsNextReviewDate, new Date()),
    ));
  return row?.n ?? 0;
}

/** Same count, resolved by email in one query (lets pages run it in parallel with other loaders). */
export async function getDueCountByEmail(email: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(vocabUserWordRecords)
    .innerJoin(users, eq(users.id, vocabUserWordRecords.userId))
    .where(and(
      eq(users.email, email),
      eq(vocabUserWordRecords.inSrsPool, true),
      lte(vocabUserWordRecords.srsNextReviewDate, new Date()),
    ));
  return row?.n ?? 0;
}
