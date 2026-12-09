/**
 * Scratch libSQL file database for service-level tests (never Turso). Only the tables the security tests touch,
 * without FK constraints. Usage in a test file:
 *
 *   vi.mock('@/lib/db', async () => (await import('@/lib/__tests__/test-db')).mockDbModule());
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';

const DDL = [
  `CREATE TABLE auth_email_codes (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, code_hash TEXT NOT NULL,
     attempts INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL, used_at INTEGER, created_at INTEGER NOT NULL DEFAULT (unixepoch()))`,
  `CREATE TABLE entitlements (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, source TEXT NOT NULL, sku TEXT NOT NULL,
     exam_id INTEGER, cohort_id INTEGER, starts_at INTEGER NOT NULL, expires_at INTEGER, external_ref TEXT, revoked_at INTEGER,
     created_at INTEGER NOT NULL DEFAULT (unixepoch()))`,
  `CREATE UNIQUE INDEX uq_entitlements_source_ref ON entitlements (source, external_ref)`,
  `CREATE TABLE payment_events (id INTEGER PRIMARY KEY AUTOINCREMENT, provider TEXT NOT NULL, provider_event_id TEXT NOT NULL,
     event_type TEXT NOT NULL, user_id INTEGER, sku TEXT, amount_minor INTEGER, currency TEXT, status TEXT NOT NULL, detail TEXT,
     created_at INTEGER NOT NULL DEFAULT (unixepoch()))`,
  `CREATE UNIQUE INDEX uq_payment_events_provider_event ON payment_events (provider, provider_event_id)`,
  `CREATE TABLE cohorts (id INTEGER PRIMARY KEY AUTOINCREMENT, org_name TEXT NOT NULL, name TEXT NOT NULL, exam_id INTEGER,
     seat_limit INTEGER NOT NULL, expires_at INTEGER, invite_code_hash TEXT NOT NULL UNIQUE, invite_code_hint TEXT, created_by INTEGER,
     created_at INTEGER NOT NULL DEFAULT (unixepoch()))`,
  `CREATE TABLE cohort_memberships (id INTEGER PRIMARY KEY AUTOINCREMENT, cohort_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
     role TEXT NOT NULL DEFAULT 'student', joined_at INTEGER NOT NULL DEFAULT (unixepoch()), UNIQUE (cohort_id, user_id))`,
  `CREATE TABLE vocab_user_exams (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, exam_id INTEGER NOT NULL,
     target_score TEXT, exam_date INTEGER, words_per_day INTEGER NOT NULL DEFAULT 15, is_primary INTEGER NOT NULL DEFAULT 0,
     is_locked_by_cohort INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL DEFAULT (unixepoch()),
     updated_at INTEGER NOT NULL DEFAULT (unixepoch()), UNIQUE (user_id, exam_id))`,
];

export async function mockDbModule() {
  const schema = await import('@/lib/db/schema');
  const dir = mkdtempSync(join(tmpdir(), 'vh-testdb-'));
  const client = createClient({ url: `file:${join(dir, 't.db')}` });
  for (const stmt of DDL) await client.execute(stmt);
  return { db: drizzle(client, { schema }), ...schema };
}
