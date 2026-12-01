/** Unranked practice on a published mock, through the real student routes, against a temp libSQL file (never Turso). */
import os from 'os';
import path from 'path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ db: null as unknown, user: null as unknown }));
vi.mock('@/lib/db', () => ({ get db() { return holder.db; } }));
vi.mock('@/lib/api-utils', () => {
  class ApiException extends Error { constructor(m: string, public status = 500, public code?: string) { super(m); } }
  return {
    ApiException,
    validateAuth: async () => ({ email: 'x' }),
    safeApiHandler: async (fn: () => Promise<unknown>) => {
      try { return { ok: true, body: await fn() }; }
      catch (e) { if (e instanceof ApiException) return { ok: false, code: e.code }; throw e; }
    },
  };
});
vi.mock('@/lib/db-access-control', () => ({ getUserByEmail: async () => holder.user, getUserById: async () => holder.user }));
const pull = vi.hoisted(() => vi.fn());
vi.mock('@/lib/lms/attendance-pull', () => ({ pullAttendanceForSubmission: pull }));
vi.mock('@/lib/storage/r2', () => ({ resolveFileUrl: async () => null }));

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';
import * as schema from '@/lib/db/schema';
import { getMockListForUser, getMockResult } from '../service';
import { buildSolutionSheetData } from '../solutions';
import { getTestResults } from '@/lib/tests/service';
import { writeOmrAttempt } from '../omr-import';
import { POST as start } from '@/app/api/tests/[slug]/start/route';
import { POST as answer } from '@/app/api/tests/[slug]/answer/route';
import { POST as submit } from '@/app/api/tests/[slug]/submit/route';
import { POST as violation } from '@/app/api/tests/[slug]/violation/route';
import { GET as attempt } from '@/app/api/tests/[slug]/attempt/route';

type D = ReturnType<typeof drizzle<typeof schema>>;
const d = () => holder.db as D;
const H = 3600_000;
const TABLES = ['users', 'userAccess', 'tests', 'testSections', 'testQuestionGroups', 'testQuestions', 'testWindows', 'testAttempts',
  'testAnswers', 'testViolations', 'mockSolutions', 'essaySeries', 'essaySubmissions', 'lmsSettings'] as const;

const call = async (fn: unknown, body?: unknown) => (await (fn as (r: unknown, c: unknown) => Promise<unknown>)(
  { json: async () => body }, { params: Promise.resolve({ slug: 'm' }) },
)) as { ok: boolean; code?: string; body: Record<string, unknown> };
const asUser = (id: number, over: Record<string, unknown> = {}) => {
  holder.user = { id, role: 'student', email: `u${id}@x`, batch: '2026-27', products: ['mock'], mockAccess: true, studentId: '1', ...over };
  return holder.user as Parameters<typeof getMockResult>[0];
};
const rowOf = (userId: number) => d().select().from(schema.testAttempts).where(eq(schema.testAttempts.userId, userId)).get();

beforeEach(async () => {
  pull.mockClear();
  const client = createClient({ url: `file:${path.join(os.tmpdir(), `practice-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)}` });
  for (const t of TABLES) {
    const c = getTableConfig(schema[t] as SQLiteTable);
    await client.execute(`CREATE TABLE ${c.name} (${c.columns.map(x => `"${x.name}" ${x.getSQLType()}${x.primary ? ' PRIMARY KEY' : ''}`).join(', ')})`);
  }
  holder.db = drizzle(client, { schema });
  const db = d();
  const now = Date.now();
  await client.execute("INSERT INTO users (id, name, batch) VALUES (1,'Ann','2026-27'),(2,'Bo','2026-27'),(3,'Cy','2026-27'),(4,'Di','2026-27')");
  for (const u of [1, 2, 3, 4]) await client.execute(`INSERT INTO user_access (id, user_id, product, active) VALUES (${u}, ${u}, 'mock', 1)`);
  // Test id 33 = the Mock 4 trial mock, which any signed-in user can open.
  await db.insert(schema.tests).values({ id: 33, slug: 'm', title: 'M', bucket: 'iba', status: 'published', isMock: true, totalQuestions: 2, totalMarks: 2, resultsPublishedAt: new Date(now - H) } as never);
  await db.insert(schema.testWindows).values([
    { id: 1, testId: 33, mode: 'online', opensAt: new Date(now - 9 * H), closesAt: new Date(now - 6 * H), durationMinutes: 90 },
    { id: 2, testId: 33, mode: 'offline', opensAt: new Date(now - 9 * H), closesAt: new Date(now - 6 * H) },
  ] as never);
  await db.insert(schema.testSections).values({ id: 1, testId: 33, order: 1, title: 'S', totalQuestions: 2, totalMarks: 2, marksPerCorrect: 1, penaltyPerWrong: 0.25 });
  await db.insert(schema.testQuestions).values([1, 2].map(n => ({ id: n, sectionId: 1, order: n, number: n, stem: 'q', options: '[]', correctKey: 'A' })));
  await db.insert(schema.testAttempts).values([1, 4].map(u => ({
    testId: 33, userId: u, windowId: 1, mode: 'online', status: u === 1 ? 'submitted' : 'banned',
    submittedAt: new Date(now - 7 * H), totalScore: 1, totalCorrect: 1, totalWrong: 0, totalUnattempted: 1, sectionScores: '[]',
  })));
  await db.insert(schema.testAnswers).values({ attemptId: 1, questionId: 1, selectedKey: 'A' });
});

describe('practice on a published mock', () => {
  it('one unranked try: full result for the student, nothing recorded', async () => {
    const bo = asUser(2);
    const before = await getTestResults(33, 2);
    expect((await getMockListForUser(bo))[0].practice).toBe('available');

    expect((await call(start, { windowId: 2 })).code).toBe('WINDOW_NOT_OPEN'); // paper window: no practice
    const s = await call(start, { windowId: 1 });
    expect(s.ok).toBe(true);
    // full time, though the window closed long ago
    expect(Math.abs((s.body.deadline as number) - Date.now() - 90 * 60_000)).toBeLessThan(5000);
    expect((await call(start, { windowId: 1 })).body.resumed).toBe(true);
    expect((await call(attempt)).body.attempt).toMatchObject({ practice: true });
    for (let i = 0; i < 4; i++) expect((await call(violation)).body.action).toBe('exempt');
    await call(answer, { questionId: 1, selectedKey: 'A' });
    await call(answer, { questionId: 2, selectedKey: 'A' });
    expect((await call(submit)).ok).toBe(true);

    expect(await rowOf(2)).toMatchObject({ status: 'practice_done', submittedAt: null, totalScore: null, sectionScores: null });
    expect(pull).not.toHaveBeenCalled();
    expect((await call(submit)).code).toBe('ALREADY_SUBMITTED');
    expect((await call(start, { windowId: 1 })).code).toBe('ALREADY_SUBMITTED');
    expect((await call(answer, { questionId: 1, selectedKey: 'B' })).ok).toBe(false);

    const mine = (await getTestResults(33, 2, { includePractice: true }))!;
    expect(mine.me).toMatchObject({ totalScore: 2, rank: null, percentile: null });
    expect(mine.me!.responses[2]).toMatchObject({ selected: 'A', isCorrect: true });
    expect(mine.classStats).toEqual(before!.classStats);
    expect(mine.questionAnalytics).toEqual(before!.questionAnalytics);
    expect((await getTestResults(33, 2))!.me).toBeNull(); // reports and progress never see it

    const r = await getMockResult(bo, 'm');
    expect(r).toMatchObject({ phase: 'official', practice: true, combined: 2, maxTotal: 2, me: null, essays: null, mcq: { score: 2, correct: 2 } });
    expect(r?.phase === 'official' && r.leaderboard.map(x => x.name)).toEqual(['Ann']);

    asUser(1);
    expect((await getTestResults(33, 1, { includePractice: true }))!.me).toMatchObject({ rank: 1, totalScore: 1 });
  });

  it('solutions open with no attempt at all', async () => {
    await d().insert(schema.mockSolutions).values({ testSlug: 'm', data: JSON.stringify({ questions: [{ id: 'L1', correctKey: 'A' }] }) });
    expect((await getMockListForUser(asUser(2)))[0].solutionsHref).toBe('/mocks/m/solutions');
    expect(await getMockResult(asUser(2), 'm')).toMatchObject({ phase: 'official', solutionsHref: '/mocks/m/solutions', combined: null });
    expect(await buildSolutionSheetData({ id: 33, slug: 'm' }, 2, 'Bo')).toMatchObject({ student: { answers: { L1: { picked: null } } }, cohort: { attempts: 1 } });
    expect(await rowOf(2)).toBeUndefined();
  });

  it('time running out without handing in still gives the result, and no second try', async () => {
    const bo = asUser(2);
    await call(start, { windowId: 1 });
    await call(answer, { questionId: 1, selectedKey: 'A' });
    await d().update(schema.testAttempts).set({ startedAt: new Date(Date.now() - 2 * H) }).where(eq(schema.testAttempts.userId, 2));
    expect((await call(attempt)).code).toBe('PRACTICE_DONE');
    expect((await call(answer, { questionId: 2, selectedKey: 'A' })).code).toBe('TIME_UP');
    expect((await call(start, { windowId: 1 })).code).toBe('ALREADY_SUBMITTED');
    expect(await getMockResult(bo, 'm')).toMatchObject({ practice: true, combined: 1 });
  });

  it('an unfinished sitting becomes the practice try', async () => {
    asUser(3);
    await d().insert(schema.testAttempts).values({ testId: 33, userId: 3, windowId: 2, mode: 'offline', status: 'in_progress', startedAt: new Date(Date.now() - 8 * H) });
    expect((await call(start, { windowId: 1 })).ok).toBe(true);
    expect(await rowOf(3)).toMatchObject({ status: 'practice', mode: 'online', windowId: 1 });
  });

  it('is refused to those who sat it, the banned, trial walk-ins, and before publishing', async () => {
    const refused = async () => expect((await call(start, { windowId: 1 })).code).toBe('WINDOW_NOT_OPEN');
    asUser(1); await refused();
    asUser(4); await refused();
    asUser(2, { mockAccess: false, products: [] });
    expect((await call(start, { windowId: 1 })).ok).toBe(false);
    asUser(2);
    await d().update(schema.tests).set({ resultsPublishedAt: null });
    await refused();
    expect(await rowOf(2)).toBeUndefined();
  });

  it('an outside student (no batch) is compared with everyone who sat it', async () => {
    asUser(2, { batch: null, products: [] });
    await call(start, { windowId: 1 });
    await call(submit);
    expect((await getTestResults(33, 2, { includePractice: true }))!).toMatchObject({ me: { rank: null }, classStats: { totalStudents: 1, highest: 1 } });
  });

  it('a real scanned paper replaces a practice try', async () => {
    asUser(2);
    await call(start, { windowId: 1 });
    await call(submit);
    const row = (await rowOf(2))!;
    const sections = await d().select().from(schema.testSections);
    const ordered = await d().select().from(schema.testQuestions);
    const offline = (await d().select().from(schema.testWindows).where(eq(schema.testWindows.id, 2)).get())!;
    await writeOmrAttempt({ sections, ordered, offline } as never, 33, { userId: 2, attemptId: row.id, answers: new Map([[1, 'A']]) });
    expect(await rowOf(2)).toMatchObject({ status: 'submitted', mode: 'offline', windowId: 2, totalScore: 1 });
  });
});
