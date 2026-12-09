import { eq } from 'drizzle-orm';
import { db, users } from '@/lib/db';
import { validateAuth, ApiException } from '@/lib/api-utils';
import { multiExamEnabled } from './flag';

/** Shared route preamble: feature flag + authenticated user id. */
export async function requireExamUser(): Promise<{ userId: number; email: string }> {
  if (!multiExamEnabled()) throw new ApiException('Multi-exam is not enabled', 404, 'FEATURE_OFF');
  const { email } = await validateAuth();
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!u) throw new ApiException('User not found', 404);
  return { userId: u.id, email };
}
