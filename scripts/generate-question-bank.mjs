#!/usr/bin/env node
// scripts/generate-question-bank.mjs — two-pass (writer + critic) generation of
// vocab_question_bank rows (spec §4.1). Modelled on the Last Word writer/critic.
//
//   node scripts/generate-question-bank.mjs --exam ielts-academic --limit 50            (dry run, default)
//   node scripts/generate-question-bank.mjs --exam ielts-academic --limit 50 --apply
//
// Safety: DRY-RUN BY DEFAULT. No API call and no DB write happens unless --apply
// is passed AND DEEPSEEK_API_KEY (or the key for AI_PRIMARY_MODEL) is set.
// Rows are written as status 'draft' (critic pass) or 'rejected' (critic fail /
// QA fail); a human publishes them in /admin/content-review.
//
// Env: TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN), DEEPSEEK_API_KEY,
//      AI_PRIMARY_MODEL (writer), AI_CRITIC_MODEL (critic).
// Off-peak: run it during DeepSeek off-peak hours; estimated one-time cost for
// 2,000 words x 10 items is ~$13.20 (spec).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@libsql/client';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : (process.argv[i + 1] ?? true); };
const APPLY = process.argv.includes('--apply');
const EXAM = String(arg('exam', 'ielts-academic'));
const LIMIT = Number(arg('limit', 20));
const PER_WORD = Number(arg('per-word', 10));
const CRITIC_MIN = Number(arg('critic-min', 0.8));

const PRIMARY = process.env.AI_PRIMARY_MODEL || 'deepseek-v4-flash';
const CRITIC = process.env.AI_CRITIC_MODEL || PRIMARY;
const URL_CHAT = 'https://api.deepseek.com/v1/chat/completions';

// Question types per exam (spec §3.3); every exam also gets the classic fill_blank.
const TYPES = {
  'ielts-academic': ['collocation_cloze', 'word_form', 'fill_blank'],
  gre: ['gre_text_completion', 'gre_sentence_equiv', 'fill_blank'],
  sat: ['sat_words_in_context', 'fill_blank'],
  toefl: ['sat_words_in_context', 'fill_blank'],
  'bd-admissions': ['fill_blank'],
};
const TIERS = ['easy', 'medium', 'hard'];

function loadEnv() {
  const p = path.join(ROOT, '.env.local');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const t = line.trim(); if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('='); if (eq < 0) continue;
    const k = t.slice(0, eq).trim(); let v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}

/** Automated QA (pure): returns a list of problems, empty = pass. */
export function qaCheck(item, word) {
  const problems = [];
  const text = item.stem?.text ?? item.stem?.questionText ?? '';
  if (!text.includes('___')) problems.push('no blank marker');
  if (!item.explanation || item.explanation.length < 15) problems.push('explanation too short');
  const answers = [item.correct?.answer, ...(item.correct?.blanks ?? []), ...(item.correct?.answers ?? [])].filter(Boolean);
  if (answers.length === 0) problems.push('no correct answer');
  for (const a of answers) if (text.toLowerCase().includes(String(a).toLowerCase())) problems.push('stem leaks the answer');
  const d = item.fallbackDistractors ?? [];
  if (new Set(d.map((x) => x.toLowerCase())).size !== d.length) problems.push('duplicate distractors');
  if (d.some((x) => answers.map((a) => String(a).toLowerCase()).includes(x.toLowerCase()))) problems.push('distractor equals answer');
  if (d.length < 3) problems.push('fewer than 3 fallback distractors');
  if (item.questionType === 'sat_words_in_context') {
    const n = (item.correct?.passage ?? text).split(/\s+/).length;
    if (n < 40 || n > 80) problems.push('passage not 40-80 words');
  }
  return problems;
}

async function chat(model, prompt) {
  const res = await fetch(URL_CHAT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], temperature: 0.7, response_format: { type: 'json_object' } }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data = await res.json();
  return { json: JSON.parse(data.choices[0].message.content), tokens: data.usage?.total_tokens ?? 0 };
}

const writerPrompt = (w, types, n, ctx) => `You write reviewed vocabulary quiz items for ${ctx}.
Word: ${w.word} (${w.part_of_speech}) = ${w.definition}
Write ${n} items as JSON {"items":[...]} spread over types ${JSON.stringify(types)} and tiers ${JSON.stringify(TIERS)}.
Each item: {"questionType","difficultyTier","stem":{"text" or "questionText": sentence using ___ for the blank},"correct":{"answer"|"blanks"|"answers"|"root"},"explanation":"1-2 sentences","fallbackDistractors":["4 plausible wrong words"]}.
Never put the answer inside the stem. Do not copy the example sentence: ${w.example_sentence}`;
const criticPrompt = (w, item) => `Rate this vocabulary quiz item for word "${w.word}" 0..1 (unambiguous single best answer, natural English, good distractors). Reply JSON {"score":0.0,"notes":""}.\n${JSON.stringify(item)}`;

async function main() {
  loadEnv();
  const types = TYPES[EXAM];
  if (!types) { console.error(`Unknown exam '${EXAM}'. Known: ${Object.keys(TYPES).join(', ')}`); process.exit(1); }
  const haveKey = !!process.env.DEEPSEEK_API_KEY;
  const live = APPLY && haveKey;

  console.log(`Question bank generator [${live ? 'APPLY' : 'DRY RUN'}] exam=${EXAM} limit=${LIMIT} per-word=${PER_WORD}`);
  console.log(`  writer=${PRIMARY} critic=${CRITIC} types=${types.join(',')}`);
  if (APPLY && !haveKey) console.log('  --apply given but no API key present: staying in dry-run (no calls, no writes).');

  if (!process.env.TURSO_DATABASE_URL) { console.log('  No TURSO_DATABASE_URL: plan only.'); return; }
  const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
  const exam = (await db.execute({ sql: 'SELECT id, prompt_context FROM vocab_exams WHERE slug = ?', args: [EXAM] })).rows[0];
  if (!exam) { console.error('  exam row missing: run scripts/seed-vocab-exams.mjs first.'); process.exit(2); }
  const words = (await db.execute({
    sql: `SELECT w.id, w.word, w.definition, w.part_of_speech, w.example_sentence FROM vocab_words w
          WHERE w.id IN (SELECT tw.word_id FROM vocab_exam_theme_words tw JOIN vocab_exam_themes t ON t.id = tw.theme_id
                         JOIN vocab_exam_units u ON u.id = t.unit_id WHERE u.exam_id = ?)
            AND w.id NOT IN (SELECT word_id FROM vocab_question_bank WHERE exam_id = ?)
          ORDER BY w.id LIMIT ?`, args: [exam.id, exam.id, LIMIT],
  })).rows;
  console.log(`  ${words.length} word(s) without bank items; ${words.length * 2} LLM calls (writer + critic) planned.`);
  if (!live) return;

  let written = 0, rejected = 0, tokens = 0;
  for (const w of words) {
    try {
      const wr = await chat(PRIMARY, writerPrompt(w, types, PER_WORD, exam.prompt_context)); tokens += wr.tokens;
      for (const item of wr.json.items ?? []) {
        const problems = qaCheck(item, w);
        let score = 0, notes = problems.join('; ');
        if (!problems.length) { const cr = await chat(CRITIC, criticPrompt(w, item)); tokens += cr.tokens; score = Number(cr.json.score) || 0; notes = String(cr.json.notes ?? ''); }
        const ok = !problems.length && score >= CRITIC_MIN;
        await db.execute({
          sql: `INSERT INTO vocab_question_bank (word_id, exam_id, question_type, difficulty_tier, stem, correct_payload, explanation,
                  fallback_distractors, status, generator_model, critic_model, critic_score, critic_notes)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          args: [w.id, exam.id, item.questionType, TIERS.includes(item.difficultyTier) ? item.difficultyTier : 'medium',
            JSON.stringify(item.stem), JSON.stringify(item.correct), item.explanation, JSON.stringify(item.fallbackDistractors ?? []),
            ok ? 'draft' : 'rejected', PRIMARY, CRITIC, score, notes],
        });
        ok ? written++ : rejected++;
      }
    } catch (e) { console.error(`  word ${w.word}: ${e.message}`); }
  }
  console.log(JSON.stringify({ event: 'ai_tokens_used', script: 'generate-question-bank', tokens }));
  console.log(`  done: ${written} drafts for review, ${rejected} rejected.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => { console.error(e.message); process.exit(2); });
}
