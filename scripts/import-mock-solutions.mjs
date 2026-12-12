/**
 * Load a mock's student solution sheet into mock_solutions (DB only: the repo is public, never commit the JSON).
 *   node scripts/import-mock-solutions.mjs <test-slug> <merged.json | data.js> [--dry-run] [--force]
 * Input: {mock, sections, stimuli, library, questions} (a prototype data.js is accepted; student/cohort are dropped),
 * or an FBS solution bank (schemaVersion 2, mock.family DU-FBS), converted here to the FBS sheet format.
 * If a tests row with that slug exists, every MCQ's correctKey is checked against the DB key: IBA section
 * L/M/A = test_sections.order 1/2/3 (FBS: sectionOrder[k] = order k+1), question N = the Nth question of that section.
 * Mismatches abort the write unless --force. --out <file> also writes the converted JSON (local preview).
 */
import { createClient } from '@libsql/client';
import { readFileSync, writeFileSync, existsSync } from 'fs';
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
const [slug, file] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const dry = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');
if (!slug || !file) { console.error('usage: import-mock-solutions.mjs <test-slug> <file> [--dry-run] [--force]'); process.exit(1); }

const outIdx = process.argv.indexOf('--out');
const outFile = outIdx > 0 ? process.argv[outIdx + 1] : null;
const raw = readFileSync(file, 'utf-8').trim();
const parsed = JSON.parse(raw.replace(/^window\.SOLN_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
const isFbs = parsed.schemaVersion === 2 && parsed.mock?.family === 'DU-FBS';
const d = isFbs ? fromFbsBank(parsed) : parsed;
const { mock, sections, stimuli, library, questions } = d;
const sectionOrder = isFbs ? d.sectionOrder : ['L', 'M', 'A'];

const SECTION_COUNTS = isFbs
  ? Object.fromEntries(sections.map(s => [s.id, s.count]))
  : { L: 30, M: 25, A: 15 };
const errors = [];
if (!mock || !sections || !stimuli || !library || !Array.isArray(questions)) errors.push('missing mock/sections/stimuli/library/questions');
for (const [sid, n] of Object.entries(SECTION_COUNTS)) {
  for (let i = 1; i <= n; i++) {
    const q = (questions ?? []).find(x => x.id === `${sid}${i}`);
    if (!q) { errors.push(`missing question ${sid}${i}`); continue; }
    if (q.format === 'written') {
      if (!q.solution) errors.push(`${q.id}: no solution`);
      continue;
    }
    if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`${q.id}: no options`);
    else if (!q.options.some(o => o.key === q.correctKey)) errors.push(`${q.id}: correctKey ${q.correctKey} not among options`);
  }
}
const expected = Object.values(SECTION_COUNTS).reduce((a, b) => a + b, 0);
if ((questions ?? []).length !== expected) errors.push(`expected ${expected} questions, got ${questions?.length}`);
if (isFbs) {
  const ids = new Set(questions.map(q => q.id));
  for (const q of questions) for (const r of q.related) if (!ids.has(r)) errors.push(`${q.id}: related ${r} unknown`);
}
if (errors.length) { console.error('Invalid input:\n  ' + errors.join('\n  ')); process.exit(1); }
const payload = isFbs
  ? { format: 'fbs', mock, papers: d.papers, sectionOrder, sections, stimuli, library, questions }
  : { mock, sections, stimuli, library, questions };
if (outFile) { writeFileSync(outFile, JSON.stringify(payload)); console.log(`wrote ${outFile}`); }

if (!process.env.TURSO_DATABASE_URL) { console.error('No TURSO_DATABASE_URL: nothing checked or written.'); process.exit(outFile ? 0 : 1); }
const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
const test = (await db.execute({ sql: 'SELECT id FROM tests WHERE slug = ?', args: [slug] })).rows[0];
if (!test) console.log(`No tests row for "${slug}" yet: skipping the answer-key check.`);
else {
  const rows = (await db.execute({
    sql: `SELECT s."order" AS so, q."order" AS qo, q.correct_key AS k FROM test_questions q
          JOIN test_sections s ON s.id = q.section_id WHERE s.test_id = ?`, args: [test.id],
  })).rows;
  const key = new Map(rows.map(r => [`${sectionOrder[r.so - 1]}${r.qo}`, r.k]));
  const mcqs = questions.filter(q => q.format !== 'written');
  if (rows.length !== mcqs.length) console.log(`  NOTE: DB has ${rows.length} questions, sheet has ${mcqs.length} MCQs`);
  const bad = mcqs.filter(q => key.get(q.id) !== q.correctKey);
  console.log(`Key check against test ${test.id}: ${mcqs.length - bad.length}/${mcqs.length} match`);
  for (const q of bad) console.log(`  MISMATCH ${q.id}: sheet ${q.correctKey}, DB ${key.get(q.id) ?? '(none)'}`);
  if (bad.length && !force) { console.error('Refusing to write (use --force to override).'); process.exit(2); }
}

if (dry) { console.log('(dry-run) not written'); process.exit(0); }
await db.execute({
  sql: `INSERT INTO mock_solutions (test_slug, data, updated_at) VALUES (?, ?, unixepoch())
        ON CONFLICT(test_slug) DO UPDATE SET data = excluded.data, updated_at = unixepoch()`,
  args: [slug, JSON.stringify(payload)],
});
console.log(`Imported ${questions.length} questions for "${slug}".`);

/**
 * FBS solution bank (schemaVersion 2) -> FBS sheet format. Ids: MCQ = section + number (GE1..MA16, the DB
 * order), written = 'W' + section + number (WES1, WER1, WBS1 ...). Library arrays become id-keyed maps,
 * diagram data is flattened onto the diagram (the sheet's renderers read dg.min, dg.points ...).
 */
function fromFbsBank(b) {
  const TITLES = { GE: 'English (Section I)', AE: 'English (Section II)', BS: 'Business Studies', AC: 'Accounting',
    EC: 'Economics', MA: 'Mathematics', ES: 'Essay', ER: 'Error Correction' };
  const p1 = b.exam.papers.find(p => p.id === 'P1');
  const p2 = b.exam.papers.find(p => p.id === 'P2');
  const compulsoryP1 = new Set(p1.choiceRules.filter(r => r.compulsory).flatMap(r => r.sections));
  const compulsoryP2 = new Set(p2.choiceRules.filter(r => r.compulsory).flatMap(r => r.sections));
  const sid = q => (q.paper === 'P1' ? '' : 'W') + q.section;
  const newId = new Map(b.questions.map(q => [q.id, `${sid(q)}${q.number}`]));
  const sections = [];
  for (const q of b.questions) {
    const id = sid(q);
    let s = sections.find(x => x.id === id);
    if (!s) {
      const written = q.paper === 'P2';
      s = { id, paper: q.paper, subject: q.section, count: 0, marks: 0,
        title: written && !TITLES[q.section] ? q.section : (written && !compulsoryP2.has(q.section) ? `${TITLES[q.section]} (Written)` : TITLES[q.section] ?? q.section),
        compulsory: written ? compulsoryP2.has(q.section) : compulsoryP1.has(q.section) };
      sections.push(s);
    }
    s.count++; s.marks += q.marks ?? 0;
  }
  // The essay is "write ONE of": its section is worth one essay's marks, not the sum of the alternatives.
  for (const s of sections) if (s.subject === 'ES') { s.marks = Math.max(...b.questions.filter(q => sid(q) === s.id).map(q => q.marks)); s.chooseOne = true; }
  const byId = arr => Object.fromEntries((arr ?? []).map(x => [x.id, x]));
  return {
    mock: { slug: b.mock.slug, title: b.mock.title, family: b.mock.family },
    papers: b.exam.papers.map(p => { const c = { ...p }; delete c.durationSourceId; return c; }),
    sectionOrder: sections.filter(s => s.paper === 'P1').map(s => s.id),
    sections,
    stimuli: byId(b.stimuli),
    library: { rules: byId(b.library.rules), concepts: byId(b.library.concepts), traps: byId(b.library.traps), words: byId(b.library.words) },
    questions: b.questions.map(q => ({
      id: newId.get(q.id), section: sid(q), subject: q.section, paper: q.paper, number: q.number, printedLabel: q.printedLabel,
      format: q.format, kind: q.kind, marks: q.marks, stimulusId: q.stimulusId, imageUrl: q.imageUrl,
      stem: q.stem, negation: q.negation, options: q.options ?? [], correctKey: q.correctKey,
      topic: q.topic, difficulty: q.difficulty, ruleIds: q.ruleIds ?? [], conceptIds: q.conceptIds ?? [],
      related: (q.related ?? []).map(r => newId.get(r) ?? r),
      keyIdea: q.keyIdea, takeaway: q.takeaway, commonMistake: q.commonMistake,
      solution: q.solution,
      diagrams: (q.diagrams ?? []).map(({ data, ...dg }) => ({ ...dg, ...(data ?? {}) })),
    })),
  };
}
