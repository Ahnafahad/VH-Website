import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';

vi.mock('@/lib/db', async () => (await import('@/lib/__tests__/test-db')).mockDbModule());
vi.mock('@/lib/time/user-timezone', () => ({ getUserTimeZone: vi.fn(async () => null) }));

import { sql } from 'drizzle-orm';
import { db, entitlements } from '@/lib/db';
import { hasQuota, dhakaDay, FREE_CARDS_PER_DAY, FREE_QUIZZES_PER_DAY } from '../plan';

const DAY = 86_400_000;
const EXAM_A = 1;
const EXAM_B = 2;
let nextUser = 100;

/** A free student who has used up today's free quota. */
async function freeUser(): Promise<number> {
  const id = nextUser++;
  await db.run(sql`INSERT INTO users (id, role) VALUES (${id}, 'student')`);
  await db.run(sql`INSERT INTO lexicore_daily_usage (user_id, day, cards, quizzes)
    VALUES (${id}, ${dhakaDay()}, ${FREE_CARDS_PER_DAY}, ${FREE_QUIZZES_PER_DAY})`);
  return id;
}

async function grant(userId: number, o: { examId?: number; startsAt?: Date; expiresAt?: Date | null }) {
  await db.insert(entitlements).values({
    userId, source: 'manual', sku: 'x', examId: o.examId ?? null,
    startsAt: o.startsAt ?? new Date(Date.now() - DAY), expiresAt: o.expiresAt === undefined ? null : o.expiresAt,
  });
}

beforeAll(async () => {
  for (const ddl of [
    'CREATE TABLE users (id INTEGER PRIMARY KEY, role TEXT NOT NULL)',
    'CREATE TABLE vocab_user_progress (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, phase INTEGER NOT NULL DEFAULT 2)',
    'CREATE TABLE user_access (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, product TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1)',
    'CREATE TABLE lexicore_claims (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, status TEXT NOT NULL, access_until INTEGER NOT NULL)',
    'CREATE TABLE lexicore_daily_usage (user_id INTEGER NOT NULL, day TEXT NOT NULL, cards INTEGER NOT NULL DEFAULT 0, quizzes INTEGER NOT NULL DEFAULT 0, UNIQUE (user_id, day))',
  ]) await db.run(sql.raw(ddl));
});

afterEach(() => { vi.unstubAllEnvs(); });

describe('hasQuota exam-scoped unlimited', () => {
  it('flag on: an entitlement for the exam in question lifts the cap (cards and quizzes)', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const u = await freeUser();
    await grant(u, { examId: EXAM_A });
    expect(await hasQuota(u, 'cards', [EXAM_A])).toBe(true);
    expect(await hasQuota(u, 'quizzes', [EXAM_A])).toBe(true);
  });

  it('flag on: an entitlement for another exam does not', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const u = await freeUser();
    await grant(u, { examId: EXAM_B });
    expect(await hasQuota(u, 'cards', [EXAM_A])).toBe(false);
    expect(await hasQuota(u, 'quizzes', [EXAM_A])).toBe(false);
    expect(await hasQuota(u, 'cards')).toBe(false); // no exam context: scoped entitlements ignored
  });

  it('flag on: unscoped entitlement covers every exam', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const u = await freeUser();
    await grant(u, {});
    expect(await hasQuota(u, 'cards', [EXAM_A])).toBe(true);
    expect(await hasQuota(u, 'cards')).toBe(true);
  });

  it('flag on: an expired entitlement does not', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const u = await freeUser();
    await grant(u, { examId: EXAM_A, startsAt: new Date(Date.now() - 10 * DAY), expiresAt: new Date(Date.now() - DAY) });
    expect(await hasQuota(u, 'cards', [EXAM_A])).toBe(false);
  });

  it('flag on: a future startsAt does not', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const u = await freeUser();
    await grant(u, { examId: EXAM_A, startsAt: new Date(Date.now() + DAY) });
    expect(await hasQuota(u, 'cards', [EXAM_A])).toBe(false);
  });

  it('flag on: any one matching exam among several is enough', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const u = await freeUser();
    await grant(u, { examId: EXAM_B });
    expect(await hasQuota(u, 'cards', [EXAM_A, EXAM_B])).toBe(true);
  });

  it('flag off: legacy behaviour, any live entitlement counts regardless of exam', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '');
    const u = await freeUser();
    await grant(u, { examId: EXAM_B });
    expect(await hasQuota(u, 'cards', [EXAM_A])).toBe(true);
    const expired = await freeUser();
    await grant(expired, { examId: EXAM_A, startsAt: new Date(Date.now() - 10 * DAY), expiresAt: new Date(Date.now() - DAY) });
    expect(await hasQuota(expired, 'cards', [EXAM_A])).toBe(false);
  });

  it('a user under the cap still passes without any entitlement', async () => {
    vi.stubEnv('LEXICORE_MULTI_EXAM', '1');
    const id = nextUser++;
    await db.run(sql`INSERT INTO users (id, role) VALUES (${id}, 'student')`);
    expect(await hasQuota(id, 'cards', [EXAM_A])).toBe(true);
  });
});
