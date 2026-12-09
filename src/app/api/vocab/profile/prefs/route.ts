/**
 * POST /api/vocab/profile/prefs  { timezone?, nickname?, countryCode? }
 *
 * Captures the browser's IANA time zone (Intl...resolvedOptions().timeZone), the
 * public nickname and the country for leaderboard segments (spec §6.1).
 * Behind LEXICORE_MULTI_EXAM (the columns only exist after `drizzle-kit push`).
 * Country defaults from the CDN header `x-vercel-ip-country` when not supplied.
 */
import { NextRequest } from 'next/server';
import { eq, and, ne, sql } from 'drizzle-orm';
import { db, users } from '@/lib/db';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { isValidTimeZone } from '@/lib/time/user-time';
import { validateNickname, normalizeCountry } from '@/lib/vocab/profile-prefs';

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const { userId } = await requireExamUser();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') throw new ApiException('Invalid request body', 400);

    const set: Partial<typeof users.$inferInsert> = {};
    if (body.timezone !== undefined) {
      if (!isValidTimeZone(body.timezone)) throw new ApiException('Invalid time zone', 400);
      set.timezone = body.timezone;
    }
    if (body.nickname !== undefined) {
      if (body.nickname === null || body.nickname === '') {
        set.nickname = null;
      } else {
        const n = validateNickname(body.nickname);
        if (!n.ok) throw new ApiException(n.reason, 400);
        const [taken] = await db.select({ id: users.id }).from(users)
          .where(and(sql`LOWER(${users.nickname}) = LOWER(${n.value})`, ne(users.id, userId))).limit(1);
        if (taken) throw new ApiException('That nickname is taken', 409);
        set.nickname = n.value;
      }
    }
    const country = normalizeCountry(body.countryCode) ?? (body.countryCode === undefined ? normalizeCountry(req.headers.get('x-vercel-ip-country')) : null);
    if (country) set.countryCode = country;

    if (Object.keys(set).length === 0) return { ok: true, changed: [] };
    await db.update(users).set(set).where(eq(users.id, userId));
    return { ok: true, changed: Object.keys(set) };
  });
}
