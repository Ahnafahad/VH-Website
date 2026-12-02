/**
 * Sprint → Accounting by topic, against an in-memory libSQL DB (never Turso).
 * Table DDL is scripts/sprint-topics-schema.sql — the same file applied to production.
 */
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
import data from '@/data/accounting-topics.json';
import * as svc from '../topics';

const SQL = fs.readFileSync(path.resolve(__dirname, '../../../../scripts/sprint-topics-schema.sql'), 'utf8');

beforeEach(async () => {
  const client = createClient({ url: ':memory:' });
  holder.db = drizzle(client, { schema });
  await client.executeMultiple(`CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    INSERT INTO users VALUES (1,'Ana'),(2,'Bob'),(3,'Cy');`);
  await client.executeMultiple(SQL);
});

/** Answer a fresh round of `topic`, getting the first `right` questions correct. */
async function play(user: number, topic: number, mode: svc.TopicMode, right: number, ms = 1000) {
  const qs = svc.drawRound(topic, mode);
  return svc.submitTopicAttempt(user, topic, mode, qs.map((q, i) => ({
    questionId: q.id,
    selectedKey: i < right ? q.correctKey : q.options.find(o => o.key !== q.correctKey)!.key,
    timeSpentMs: ms,
  })));
}

describe('accounting topic sprint', () => {
  it('builds 29 topics with DU a subset of all, and draws 10 random questions from the right pool', () => {
    expect(data.topics).toHaveLength(29);
    const round = svc.drawRound(2, 'du');
    expect(round).toHaveLength(svc.ROUND_SIZE);
    const byId = new Map(data.questions.map(q => [q.id, q]));
    for (const q of round) expect(byId.get(q.id)).toMatchObject({ topic: 2, du: true });
    expect(svc.drawRound(12, 'du').length).toBe(1); // Reversing Entry has a single DU question
  });

  it('tracks first, best and attempt count; grades server-side and ignores foreign questions', async () => {
    const a = await play(1, 2, 'du', 4);
    expect(a).toMatchObject({ totalCorrect: 4, attemptNumber: 1, isBest: true });
    const b = await play(1, 2, 'du', 9);
    expect(b).toMatchObject({ attemptNumber: 2, isBest: true, first: { totalCorrect: 4 }, best: { totalCorrect: 9 } });
    const c = await play(1, 2, 'du', 2);
    expect(c).toMatchObject({ attemptNumber: 3, isBest: false, best: { totalCorrect: 9 } });

    const otherTopicQ = svc.drawRound(5, 'all')[0];
    await expect(svc.submitTopicAttempt(1, 2, 'du', [{ questionId: otherTopicQ.id, selectedKey: otherTopicQ.correctKey, timeSpentMs: 1 }]))
      .rejects.toThrow(/No valid answers/);

    const list = await svc.listTopics(1);
    expect(list[1].best.du?.totalCorrect).toBe(9);
    expect(list[1].best.all).toBeNull();
  });

  it('ranks topic and overall leaderboards with first-attempt and attempt columns', async () => {
    await play(1, 2, 'du', 5); await play(1, 2, 'du', 10, 2000);  // Ana: first 50%, best 100%, 2 tries
    await play(2, 2, 'du', 10, 500);                                // Bob: 100% faster, 1 try
    await play(3, 2, 'du', 6); await play(3, 5, 'du', 6); await play(3, 7, 'du', 6); // Cy: 3 topics at 60%

    const topic = await svc.topicLeaderboard(2, 'du', 1);
    expect(topic.map(r => r.name)).toEqual(['Bob', 'Ana', 'Cy']);
    expect(topic[1]).toMatchObject({ isMe: true, attempts: 2, first: { totalCorrect: 5 } });

    const overall = await svc.overallLeaderboard('du', 2);
    expect(overall[0]).toMatchObject({ name: 'Cy', topicsDone: 3, avgBestPct: 60 }); // 1.8 beats 1.0
    expect(overall.find(r => r.name === 'Ana')).toMatchObject({ avgFirstPct: 50, avgBestPct: 100, attempts: 2 });
    expect(await svc.overallLeaderboard('all', 1)).toEqual([]);
  });
});
