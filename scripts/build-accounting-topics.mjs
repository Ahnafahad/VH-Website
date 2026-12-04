#!/usr/bin/env node
/**
 * Builds src/data/accounting-topics.json (Sprint → Accounting by topic) from the
 * question bank export `Accounting_All_Questions.json` (lives outside the repo).
 *
 *   node scripts/build-accounting-topics.mjs "D:/Downloads/Accounting Questions/Accounting_All_Questions.json"
 *
 * Uses each question's final `answer` and its short `explanation` from the export.
 * Drops: questions the answer review removed (tags.dropped), ones with no single key,
 * and the few with a table (RichText can't render tables).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const src = process.argv[2];
if (!src) { console.error('usage: build-accounting-topics.mjs <Accounting_All_Questions.json>'); process.exit(1); }
const bank = JSON.parse(readFileSync(src, 'utf8'));

const topics = bank.topics.map(t => t.topic).filter(t => t !== 'Unclassified');
const topicIndex = new Map(topics.map((t, i) => [t, i + 1]));

const SHORT = {
  'University of Dhaka': 'DU', 'University of Rajshahi': 'RU', 'University of Chittagong': 'CU',
  'Jagannath University': 'JnU', 'Jahangirnagar University': 'JU', 'Comilla University': 'CoU',
  'Islamic University': 'IU', 'Jatiya Kabi Kazi Nazrul Islam University': 'JKKNIU',
  'University of Barishal': 'BU', 'Begum Rokeya University': 'BRUR', 'Khulna University': 'KU',
  'Rabindra University': 'RabU',
};

const dropped = { review: 0, key: 0, table: 0 };
const questions = [];
for (const q of bank.questions) {
  if (q.tags.dropped) { dropped.review++; continue; }
  if (!q.answer || q.answer === 'none' || q.answer.includes('+')) { dropped.key++; continue; }
  if (q.table) { dropped.table++; continue; }
  const t = topicIndex.get(q.topic);
  if (!t) throw new Error(`${q.id}: unknown topic ${q.topic}`);
  const options = q.options.map(o => ({ key: o.label, text: o.text }));
  if (!options.some(o => o.key === q.answer)) throw new Error(`${q.id}: answer ${q.answer} not among options`);

  const seen = new Set();
  const asked = (q.appearances ?? [])
    .map(a => [SHORT[a.university], a.year].filter(Boolean).join(' '))
    .filter(s => s && !seen.has(s) && seen.add(s));

  questions.push({
    id: Number(q.id.replace(/\D/g, '')),
    topic: t,
    du: !!q.tags.is_du,
    stem: q.question,
    options,
    answer: q.answer,
    ...(q.explanation ? { explanation: q.explanation } : {}),
    ...(asked.length ? { asked: asked.slice(0, 3).join(' · ') } : {}),
  });
}

writeFileSync(new URL('../src/data/accounting-topics.json', import.meta.url), JSON.stringify({ topics, questions }));
console.log(`${questions.length} questions, ${questions.filter(q => q.du).length} DU, ${topics.length} topics; dropped`, dropped);
