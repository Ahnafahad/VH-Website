import { eq } from 'drizzle-orm';
import { db, users } from '@/lib/db';
import { multiExamEnabled } from '@/lib/vocab/exams/flag';

/** The user's stored IANA zone, or null (flag off / unset / column missing) => callers use Asia/Dhaka. */
export async function getUserTimeZone(userId: number): Promise<string | null> {
  if (!multiExamEnabled()) return null;
  try {
    const [u] = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
    return u?.timezone ?? null;
  } catch { return null; }
}
