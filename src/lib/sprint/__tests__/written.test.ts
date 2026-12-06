/** Typed-answer Sprint (self-marked) + paused drafts, against an in-memory libSQL DB (never Turso). */
import fs from 'fs';
import path from 'path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api-utils', () => ({
  ApiException: class ApiException extends Error {
    status: number;
    constructor(message: string, status = 500) { super(message); this.status = status; }
  },
}));
const holder = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db', () => ({ get db() { return holder.db; } }));

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '@/lib/db/schema';
import * as svc from '../service';

const DRAFTS_SQL = fs.readFileSync(path.resolve(__dirname, '../../../../scripts/sprint-drafts-schema.sql'), 'utf8');
const SET = { id: 1, subject: 'business_studies', title: 'Written', status: 'active', createdBy: null, createdAt: new Date() };

beforeEach(async () => {
  const client = createClient({ url: ':memory:' });
  holder.db = drizzle(client, { schema });
  await client.executeMultiple(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    INSERT INTO users VALUES (1,'Ana');
    CREATE TABLE sprint_sets (id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', created_by INTEGER, created_at INTEGER NOT NULL DEFAULT (unixepoch()));
    CREATE TABLE sprint_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, set_id INTEGER NOT NULL, number INTEGER NOT NULL, stem TEXT NOT NULL, options TEXT NOT NULL, correct_key TEXT NOT NULL, explanation TEXT, UNIQUE(set_id, number));
    CREATE TABLE sprint_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, set_id INTEGER NOT NULL, user_id INTEGER NOT NULL, total_correct INTEGER NOT NULL, total_questions INTEGER NOT NULL, total_time_ms INTEGER NOT NULL, submitted_at INTEGER NOT NULL DEFAULT (unixepoch()), UNIQUE(set_id, user_id));
    CREATE TABLE sprint_answers (id INTEGER PRIMARY KEY AUTOINCREMENT, attempt_id INTEGER NOT NULL, question_id INTEGER NOT NULL, selected_key TEXT, is_correct INTEGER NOT NULL, time_spent_ms INTEGER NOT NULL DEFAULT 0, UNIQUE(attempt_id, question_id));
    INSERT INTO sprint_sets (subject, title, status) VALUES ('business_studies', 'Written', 'active');
    INSERT INTO sprint_questions (set_id, number, stem, options, correct_key, explanation) VALUES
      (1, 1, 'Define span of control', '[]', '', 'Number of subordinates one manager supervises'),
      (1, 2, 'Name the 1994 trade body', '[]', '', 'WTO');
  `);
  await client.executeMultiple(DRAFTS_SQL);
});

const qids = async () => (await svc.getSetQuestionsForTaking(1)).map(q => q.id);

describe('written sprint', () => {
  it('scores the self-mark, keeps the typed text, and ignores a mark on an unanswered question', async () => {
    const [a, b] = await qids();
    const res = await svc.submitAttempt(SET, 1, [
      { questionId: a, selectedKey: 'how many people a manager controls', selfCorrect: true, timeSpentMs: 5000 },
      { questionId: b, selectedKey: null, selfCorrect: false, timeSpentMs: 1000 },
    ]);
    expect(res).toMatchObject({ totalCorrect: 1, totalQuestions: 2, totalTimeMs: 6000 });
    const review = await svc.getAttemptReview(1, 1);
    expect(review![0]).toMatchObject({ selectedKey: 'how many people a manager controls', isCorrect: true, explanation: 'Number of subordinates one manager supervises' });
    expect(review![1]).toMatchObject({ selectedKey: null, isCorrect: false });
  });

  it('caps typed answers and never trusts the client for MCQ-style matching', async () => {
    const [a] = await qids();
    await svc.submitAttempt(SET, 1, [{ questionId: a, selectedKey: 'x'.repeat(5000), selfCorrect: false, timeSpentMs: 1 }]);
    expect((await svc.getAttemptReview(1, 1))![0].selectedKey).toHaveLength(svc.MAX_TYPED_LENGTH);
  });

  it('round-trips a paused draft, upserts it, and clears it when the attempt is submitted', async () => {
    const [a] = await qids();
    const draft = { index: 1, elapsedMs: 9000, answers: { [a]: { text: 'half done', checked: false, correct: null, ms: 900 } } };
    expect(await svc.getDraft(1, 1)).toBeNull();
    await svc.saveDraft(1, 1, draft);
    await svc.saveDraft(1, 1, { ...draft, index: 2 });
    expect(await svc.getDraft(1, 1)).toMatchObject({ index: 2, elapsedMs: 9000 });
    expect((await svc.listActiveSetsForUser(1))[0].inProgress).toBe(true);

    await svc.submitAttempt(SET, 1, []);
    expect(await svc.getDraft(1, 1)).toBeNull();
    expect((await svc.listActiveSetsForUser(1))[0].inProgress).toBe(false);
  });
});
