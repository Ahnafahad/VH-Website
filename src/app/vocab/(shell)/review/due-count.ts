import { and, count, eq, lte } from 'drizzle-orm';
import { db } from '@/lib/db';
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
