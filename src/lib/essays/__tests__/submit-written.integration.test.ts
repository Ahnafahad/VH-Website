/** A mock's written part is all-or-nothing: against a temp libSQL file (never Turso). */
import os from 'os';
import path from 'path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db', () => ({ get db() { return holder.db; } }));
vi.mock('@/lib/audit-log', () => ({ recordAudit: async () => {} }));
vi.mock('@/lib/email', () => ({}));
vi.mock('@/lib/notifications/notify-students', () => ({}));

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';
import * as schema from '@/lib/db/schema';
import { submitEssays } from '../service';

const TABLES = ['users', 'userAccess', 'tests', 'testSections', 'testAttempts', 'essaySeries', 'essaySubmissions', 'essayPages', 'lmsSettings'] as const;
const user = { id: 1, role: 'student', email: 'u@x', batch: null, products: ['fbs'], mockAccess: false } as unknown as Parameters<typeof submitEssays>[0];
const page = (n: number) => [{ key: `essays/1/1/${n}.jpg`, width: 10, height: 10 }];
const count = async () => (await (holder.db as ReturnType<typeof drizzle>).select().from(schema.essaySubmissions)).length;

beforeEach(async () => {
  const client = createClient({ url: `file:${path.join(os.tmpdir(), `written-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)}` });
  for (const t of TABLES) {
    const c = getTableConfig(schema[t] as SQLiteTable);
    await client.execute(`CREATE TABLE ${c.name} (${c.columns.map(x => `"${x.name}" ${x.getSQLType()}${x.primary ? ' PRIMARY KEY' : ''}`).join(', ')})`);
  }
  await client.execute('CREATE UNIQUE INDEX u ON essay_submissions (series_id, user_id, essay_index)');
  holder.db = drizzle(client, { schema });
  const future = Math.floor(Date.now() / 1000) + 3600;
  const essays = JSON.stringify([1, 2, 3].map(i => ({ prompt: '', max: 10, title: `Part ${i}` })));
  await client.execute(`INSERT INTO essay_series (id, title, prompt, essay_count, sections, essays, total_marks, product, deadline, status, created_at, updated_at)
    VALUES (1, 'W', '', 3, '[]', '${essays}', 30, 'fbs', ${future}, 'active', 0, 0)`);
  await client.execute("INSERT INTO tests (id, slug, title, bucket, status, elective_count, essay_series_id) VALUES (9, 'm', 'M', 'du_fbs', 'published', 1, 1)");
  await client.execute('INSERT INTO test_sections (id, test_id, "order", title) VALUES (11, 9, 1, \'A\'), (12, 9, 2, \'B\'), (13, 9, 3, \'C\')');
  // sat sections A and C -> owes written parts 1 and 3
  await client.execute("INSERT INTO test_attempts (id, test_id, user_id, window_id, mode, status, chosen_sections) VALUES (1, 9, 1, 1, 'online', 'submitted', '[11,13]')");
});

describe('mock written part', () => {
  it('refuses part of a paper and writes nothing', async () => {
    await expect(submitEssays(user, 1, [{ essayIndex: 1, pages: page(1) }])).rejects.toMatchObject({ code: 'INCOMPLETE_WRITTEN' });
    expect(await count()).toBe(0);
  });

  it('takes every owed part in one go', async () => {
    const out = await submitEssays(user, 1, [{ essayIndex: 1, pages: page(1) }, { essayIndex: 3, pages: page(3) }]);
    expect(out.map(o => o.essayIndex)).toEqual([1, 3]);
    expect(await count()).toBe(2);
    // a retry of a batch that already landed is ALREADY_SUBMITTED, never a second copy
    await expect(submitEssays(user, 1, [{ essayIndex: 1, pages: page(1) }, { essayIndex: 3, pages: page(3) }])).rejects.toMatchObject({ code: 'ALREADY_SUBMITTED' });
    expect(await count()).toBe(2);
  });

  it('a part not sat is refused', async () => {
    await expect(submitEssays(user, 1, [{ essayIndex: 2, pages: page(2) }])).rejects.toMatchObject({ code: 'NOT_YOUR_SUBJECT' });
  });
});
