#!/usr/bin/env node
// scripts/seed-vocab-exams.mjs — Seeds the multi-exam catalogue (spec §3.1).
//
//   bd-admissions   mirrors the WordSmart unit/theme tree (words in the 'wordsmart' syllabus)
//   sat, gre        words of the 'sat' / 'gre' syllabuses, grouped into the exam's OWN
//                   units/themes (one unit per WordSmart unit that holds any of its words)
//   ielts-academic, toefl   created empty (content arrives via admin import)
//
// Idempotent: exams keyed by slug, units by (exam, legacy unit), themes by
// (unit, legacy theme), theme-words by UNIQUE(theme, word). Safe to re-run.
//
// Usage:
//   node scripts/seed-vocab-exams.mjs --dry-run
//   node scripts/seed-vocab-exams.mjs --apply
//
// Requires the multi-exam tables (`drizzle-kit push` first). Requires .env.local
// with TURSO_DATABASE_URL + TURSO_AUTH_TOKEN (auth token optional for file: URLs).
// Exit codes: 0 ok, 1 usage, 2 db failure.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@libsql/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const EXAMS = [
  { slug: 'bd-admissions', displayName: 'Bangladesh University Admissions', scoreScale: 'pct_100', passMark: 70,
    promptContext: 'English vocabulary for Bangladeshi university admission tests (IBA DU, BUP, FBS)', syllabusSlug: 'wordsmart', order: 0, mode: 'mirror' },
  { slug: 'sat', displayName: 'SAT', scoreScale: 'sat_800', passMark: 70,
    promptContext: 'English vocabulary for the SAT Reading and Writing section', syllabusSlug: 'sat', order: 1, mode: 'group' },
  { slug: 'gre', displayName: 'GRE', scoreScale: 'gre_170', passMark: 70,
    promptContext: 'English vocabulary for the GRE Verbal Reasoning section', syllabusSlug: 'gre', order: 2, mode: 'group' },
  { slug: 'ielts-academic', displayName: 'IELTS Academic', scoreScale: 'band_9', passMark: 70,
    promptContext: 'Academic English vocabulary for the IELTS Academic test', syllabusSlug: null, order: 3, mode: 'empty' },
  { slug: 'toefl', displayName: 'TOEFL iBT', scoreScale: 'toefl_120', passMark: 70,
    promptContext: 'Academic English vocabulary for the TOEFL iBT test', syllabusSlug: null, order: 4, mode: 'empty' },
];

function loadEnv() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    let val = t.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (!process.env[key]) process.env[key] = val;
  }
}

const q = (client, sql, args = []) => client.execute({ sql, args });

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const apply = process.argv.includes('--apply');
  if (dryRun === apply) { console.error('Pass exactly one of --dry-run or --apply'); process.exit(1); }

  loadEnv();
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) { console.error('TURSO_DATABASE_URL must be set'); process.exit(dryRun ? 0 : 2); }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  try {
    await q(client, 'SELECT 1 FROM vocab_exams LIMIT 1');
  } catch {
    console.error('vocab_exams table missing — run `npx drizzle-kit push` first.');
    process.exit(2);
  }

  const summary = [];
  for (const ex of EXAMS) {
    let [examRow] = (await q(client, 'SELECT id FROM vocab_exams WHERE slug = ?', [ex.slug])).rows;
    let syllabusId = null;
    if (ex.syllabusSlug) {
      const [s] = (await q(client, 'SELECT id FROM vocab_syllabuses WHERE slug = ?', [ex.syllabusSlug])).rows;
      syllabusId = s ? Number(s.id) : null;
    }
    if (!examRow) {
      if (apply) {
        const r = await q(client,
          'INSERT INTO vocab_exams (slug, display_name, prompt_context, score_scale, default_pass_mark, syllabus_id, is_active, "order") VALUES (?,?,?,?,?,?,1,?)',
          [ex.slug, ex.displayName, ex.promptContext, ex.scoreScale, ex.passMark, syllabusId, ex.order]);
        examRow = { id: Number(r.lastInsertRowid) };
      }
    } else if (apply && syllabusId) {
      await q(client, 'UPDATE vocab_exams SET syllabus_id = COALESCE(syllabus_id, ?) WHERE id = ?', [syllabusId, examRow.id]);
    }
    const examId = examRow ? Number(examRow.id) : null;

    if (ex.mode === 'empty' || !syllabusId) {
      summary.push(`${ex.slug}: ${examRow ? 'exists' : 'would create'} (empty${ex.mode !== 'empty' ? '; syllabus missing' : ''})`);
      continue;
    }

    // Words of this exam's syllabus, with their legacy unit/theme placement.
    const words = (await q(client,
      `SELECT w.id AS wid, w.unit_id AS uid, w.theme_id AS tid, u.name AS uname, u."order" AS uorder,
              t.name AS tname, t."order" AS torder
         FROM vocab_words w
         JOIN vocab_word_syllabuses ws ON ws.word_id = w.id AND ws.syllabus_id = ?
         JOIN vocab_units u ON u.id = w.unit_id
         JOIN vocab_themes t ON t.id = w.theme_id
        ORDER BY u."order", u.id, t."order", t.id, w.id`, [syllabusId])).rows;

    const unitTitle = (name) => (ex.mode === 'mirror' ? String(name) : `${ex.displayName}: ${name}`);
    let nUnits = 0, nThemes = 0, nLinks = 0;
    const unitIds = new Map();   // legacy unit id -> exam unit id
    const themeIds = new Map();  // legacy theme id -> exam theme id
    const seenUnit = new Set(), seenTheme = new Set();
    let unitSort = 0, themeSort = new Map();

    for (const w of words) {
      const lu = Number(w.uid), lt = Number(w.tid);
      if (!seenUnit.has(lu)) {
        seenUnit.add(lu); unitSort++;
        let existing = examId ? (await q(client, 'SELECT id FROM vocab_exam_units WHERE exam_id = ? AND legacy_unit_id = ?', [examId, lu])).rows[0] : null;
        if (!existing) {
          nUnits++;
          if (apply) {
            const r = await q(client,
              'INSERT INTO vocab_exam_units (exam_id, sort_order, title, tier, legacy_unit_id) VALUES (?,?,?,?,?)',
              [examId, Number(w.uorder) || unitSort, unitTitle(w.uname), 'core', lu]);
            existing = { id: Number(r.lastInsertRowid) };
          }
        }
        if (existing) unitIds.set(lu, Number(existing.id));
      }
      if (!seenTheme.has(lt)) {
        seenTheme.add(lt);
        themeSort.set(lu, (themeSort.get(lu) ?? 0) + 1);
        const unitRowId = unitIds.get(lu);
        let existing = unitRowId ? (await q(client, 'SELECT id FROM vocab_exam_themes WHERE unit_id = ? AND legacy_theme_id = ?', [unitRowId, lt])).rows[0] : null;
        if (!existing) {
          nThemes++;
          if (apply) {
            const r = await q(client,
              'INSERT INTO vocab_exam_themes (unit_id, sort_order, title, legacy_theme_id) VALUES (?,?,?,?)',
              [unitRowId, Number(w.torder) || themeSort.get(lu), String(w.tname), lt]);
            existing = { id: Number(r.lastInsertRowid) };
          }
        }
        if (existing) themeIds.set(lt, Number(existing.id));
      }
      const themeRowId = themeIds.get(lt);
      if (apply && themeRowId) {
        const r = await q(client, 'INSERT OR IGNORE INTO vocab_exam_theme_words (theme_id, word_id, sort_order) VALUES (?,?,?)', [themeRowId, Number(w.wid), nLinks]);
        nLinks += Number(r.rowsAffected);
      } else if (!apply) {
        nLinks++;
      }
    }
    summary.push(`${ex.slug}: ${examRow ? 'exists' : 'would create'}; ${words.length} syllabus words; ${apply ? '' : 'would add '}${nUnits} units, ${nThemes} themes, ${nLinks} word links${apply ? ' added' : ' (upper bound)'}`);
  }

  console.log(`\nVocab exams seed ${dryRun ? '[DRY RUN]' : '[APPLIED]'}`);
  for (const s of summary) console.log('  - ' + s);
  process.exit(0);
}

main().catch((e) => { console.error('Unexpected error:', e.message); process.exit(2); });
