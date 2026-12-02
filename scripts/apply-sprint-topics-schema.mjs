/**
 * Adds the sprint_topic_attempts table from scripts/sprint-topics-schema.sql (idempotent, additive). Dry-run by default; pass --apply to write.
 *   $env:NODE_EXTRA_CA_CERTS='D:\VH Website\win-roots.pem'; node scripts/apply-sprint-topics-schema.mjs [--apply]
 */
import { createClient } from '@libsql/client';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const envPath = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.env.local');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const t = line.trim();
    const i = t.indexOf('=');
    if (t && !t.startsWith('#') && i > 0) process.env[t.slice(0, i).trim()] ??= t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
}
const apply = process.argv.includes('--apply');
const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });

const sql = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'sprint-topics-schema.sql'), 'utf-8');
if (apply) { await db.executeMultiple(sql); console.log('sprint_topic_attempts ensured'); }
else console.log('(dry-run)\n' + sql + '\nre-run with --apply');
