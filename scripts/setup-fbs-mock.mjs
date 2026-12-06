#!/usr/bin/env node
// scripts/setup-fbs-mock.mjs — turns an imported FBS mock (import-test.mjs, Style-B booklet) into a scheduled mock:
//   • tests row: is_mock, elective_count 2 (English sections compulsory + any two subjects), FBS products, 60 marks
//   • written part = essay series, one entry per answer-script page (essay k == MCQ section k), linked to the test
//   • offline + online windows on the routine slot; both close (and written uploads are due) 30 min after the slot ends
// Idempotent: re-running updates the tests row, the series prompts/deadline and the windows in place.
//
// Usage (repo root, NODE_EXTRA_CA_CERTS set):
//   node scripts/setup-fbs-mock.mjs <slug> <written.json> <YYYY-MM-DD> <HH:MM start> <HH:MM end>            # dry run
//   ... --apply              # writes, test stays draft
//   ... --apply --publish    # also publishes the test (students see it on /mocks; questions open with the window)

import fs from 'fs';
import { createClient } from '@libsql/client';

for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
}
const [slug, writtenFile, day, start, end] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const apply = process.argv.includes('--apply');
const publish = process.argv.includes('--publish');
if (!end) { console.error('usage: setup-fbs-mock.mjs <slug> <written.json> <YYYY-MM-DD> <HH:MM> <HH:MM> [--apply] [--publish]'); process.exit(1); }

const ONLINE_MINUTES = 45;  // MCQ part; the written part is on paper and uploaded afterwards
const GRACE_MIN = 30;
const dhaka = (hm) => Math.floor(Date.parse(`${day}T${hm}:00+06:00`) / 1000);
const OPENS = dhaka(start);
const CLOSES = dhaka(end) + GRACE_MIN * 60;
const fmt = (t) => new Date(t * 1000).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' });

const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
const test = (await db.execute({ sql: 'SELECT * FROM tests WHERE slug = ?', args: [slug] })).rows[0];
if (!test) { console.error(`no test "${slug}" — run import-test.mjs first`); process.exit(1); }
const sections = (await db.execute({ sql: 'SELECT title, total_questions FROM test_sections WHERE test_id = ? ORDER BY "order"', args: [test.id] })).rows;
const written = JSON.parse(fs.readFileSync(writtenFile, 'utf8'));
if (written.length !== sections.length) { console.error(`written parts (${written.length}) must equal sections (${sections.length})`); process.exit(1); }

const compulsory = sections.filter(s => /english/i.test(s.title));
const electives = sections.filter(s => !/english/i.test(s.title));
const mcqMarks = compulsory.reduce((n, s) => n + Number(s.total_questions), 0) + 2 * Number(electives[0].total_questions);
const writtenMarks = written.slice(0, compulsory.length).reduce((n, e) => n + e.max, 0) + 2 * written[compulsory.length].max;
const description = `MCQ part: 45 minutes, ${mcqMarks} marks (+1 / −0.25). ${compulsory.map(s => s.title).join(' and ')} are compulsory; choose any two of ${electives.map(s => s.title).join(', ')}. Written part: 45 minutes, ${writtenMarks} marks (essay, error correction and the same two subjects).`;

console.log(`test ${test.id} ${slug} status=${test.status} series=${test.essay_series_id ?? 'none'}`);
console.log(`sections: ${sections.map(s => `${s.title} ${s.total_questions}`).join(', ')} → MCQ ${mcqMarks} marks, written ${writtenMarks}`);
console.log(`windows: offline + online (${ONLINE_MINUTES} min) ${fmt(OPENS)} → ${fmt(CLOSES)} Dhaka; written uploads due ${fmt(CLOSES)}`);
if (!apply) { console.log('dry run — pass --apply to write'); process.exit(0); }

const seriesTitle = `${test.title} · Written`;
const total = written.reduce((n, e) => n + e.max, 0);
let seriesId = test.essay_series_id;
if (seriesId) {
  await db.execute({
    sql: `UPDATE essay_series SET title = ?, essays = ?, essay_count = ?, total_marks = ?, deadline = ?, essay_date = ?, updated_at = unixepoch() WHERE id = ?`,
    args: [seriesTitle, JSON.stringify(written), written.length, total, CLOSES, day, seriesId],
  });
} else {
  const res = await db.execute({
    sql: `INSERT INTO essay_series (title, prompt, essay_date, essay_count, sections, essays, total_marks, product, batch, deadline, status, reminder_sent_at)
          VALUES (?, '', ?, ?, '[]', ?, ?, 'fbs', NULL, ?, 'active', unixepoch())`,
    args: [seriesTitle, day, written.length, JSON.stringify(written), total, CLOSES],
  });
  seriesId = Number(res.lastInsertRowid);
  console.log(`created essay series ${seriesId}`);
}
await db.execute({
  sql: `UPDATE tests SET is_mock = 1, elective_count = 2, allowed_products = '["fbs","fbs_detailed"]', total_questions = ?, total_marks = ?,
          description = ?, essay_series_id = ?, status = CASE WHEN ? THEN 'published' ELSE status END, updated_at = unixepoch()
        WHERE id = ?`,
  args: [mcqMarks, mcqMarks, description, seriesId, publish ? 1 : 0, test.id],
});
for (const [mode, dur] of [['offline', null], ['online', ONLINE_MINUTES]]) {
  const w = (await db.execute({ sql: 'SELECT id FROM test_windows WHERE test_id = ? AND mode = ?', args: [test.id, mode] })).rows[0];
  if (w) await db.execute({ sql: 'UPDATE test_windows SET opens_at = ?, closes_at = ?, duration_minutes = ? WHERE id = ?', args: [OPENS, CLOSES, dur, w.id] });
  else await db.execute({ sql: "INSERT INTO test_windows (test_id, mode, opens_at, closes_at, duration_minutes, status) VALUES (?, ?, ?, ?, ?, 'scheduled')", args: [test.id, mode, OPENS, CLOSES, dur] });
}
const after = (await db.execute({ sql: 'SELECT status, essay_series_id FROM tests WHERE id = ?', args: [test.id] })).rows[0];
console.log(`done — test ${test.id} ${after.status}, series ${after.essay_series_id}, windows set`);
