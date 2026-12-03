/** Runs every wrap stats query against a temp libSQL file (never Turso), so SQL errors can't hide behind safe(). */
import os from 'os';
import path from 'path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db', () => ({ get db() { return holder.db; } }));

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { collectStats } from '../stats';
import { buildIbaWrap } from '../build';
import { buildLexiWrap } from '@/lib/vocab/wrap';

const D = 86_400;
const T0 = Math.floor(Date.parse('2026-09-01T00:00:00Z') / 1000);

const DDL = [
  'CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, batch TEXT, avatar_character_id INTEGER)',
  'CREATE TABLE avatar_characters (id INTEGER PRIMARY KEY, image_url TEXT)',
  'CREATE TABLE user_access (id INTEGER PRIMARY KEY, user_id INTEGER, product TEXT, active INTEGER)',
  'CREATE TABLE tests (id INTEGER PRIMARY KEY, title TEXT, bucket TEXT, is_diagnostic INTEGER, is_mock INTEGER, total_marks REAL, results_published_at INTEGER)',
  'CREATE TABLE test_attempts (id INTEGER PRIMARY KEY, test_id INTEGER, user_id INTEGER, status TEXT, total_score REAL, section_scores TEXT, started_at INTEGER, submitted_at INTEGER, omr_status TEXT)',
  'CREATE TABLE test_answers (id INTEGER PRIMARY KEY, attempt_id INTEGER, selected_key TEXT, answered_at INTEGER)',
  'CREATE TABLE iba_journeys (id INTEGER PRIMARY KEY, user_id INTEGER, question_ids TEXT, status TEXT)',
  'CREATE TABLE marathon_chapters (id INTEGER PRIMARY KEY, title TEXT)',
  'CREATE TABLE marathon_days (id INTEGER PRIMARY KEY, chapter_id INTEGER)',
  'CREATE TABLE marathon_attempts (id INTEGER PRIMARY KEY, day_id INTEGER, user_id INTEGER, status TEXT, total_correct INTEGER, total_wrong INTEGER, total_active_ms INTEGER)',
  'CREATE TABLE marathon_answers (id INTEGER PRIMARY KEY, attempt_id INTEGER, selected_key TEXT, last_visited_at INTEGER)',
  'CREATE TABLE workbook_mcq_attempts (id INTEGER PRIMARY KEY, user_id INTEGER, is_correct INTEGER, attempted_at INTEGER)',
  'CREATE TABLE workbook_chapter_progress (id INTEGER PRIMARY KEY, user_id INTEGER, status TEXT)',
  'CREATE TABLE redline_attempts (id INTEGER PRIMARY KEY, user_id INTEGER, level INTEGER, started_at INTEGER, finished_at INTEGER, total_time_ms INTEGER)',
  'CREATE TABLE redline_responses (id INTEGER PRIMARY KEY, attempt_id INTEGER, user_id INTEGER, selected_key TEXT, is_correct INTEGER, confidence TEXT, skill_id TEXT)',
  'CREATE TABLE essay_submissions (id INTEGER PRIMARY KEY, series_id INTEGER, user_id INTEGER, essay_index INTEGER, status TEXT, total REAL)',
  'CREATE TABLE reading_speed_attempts (id INTEGER PRIMARY KEY, user_id INTEGER, raw_wpm INTEGER, reading_ms INTEGER, created_at INTEGER)',
  'CREATE TABLE class_sessions (id INTEGER PRIMARY KEY, product TEXT, batch TEXT, status TEXT, duration_minutes INTEGER)',
  'CREATE TABLE class_attendance (id INTEGER PRIMARY KEY, session_id INTEGER, user_id INTEGER, status TEXT)',
  'CREATE TABLE assignments (id INTEGER PRIMARY KEY, product TEXT, batch TEXT)',
  'CREATE TABLE assignment_submissions (id INTEGER PRIMARY KEY, assignment_id INTEGER, user_id INTEGER)',
  'CREATE TABLE recording_watch_progress (id INTEGER PRIMARY KEY, user_id INTEGER, seconds_watched INTEGER, completed_percent INTEGER)',
  'CREATE TABLE class_questions (id INTEGER PRIMARY KEY, user_id INTEGER, parent_id INTEGER)',
  'CREATE TABLE vocab_words (id INTEGER PRIMARY KEY, word TEXT)',
  'CREATE TABLE vocab_user_word_records (id INTEGER PRIMARY KEY, user_id INTEGER, word_id INTEGER, mastery_level TEXT, mastery_score REAL, total_attempts INTEGER, correct_attempts INTEGER)',
  'CREATE TABLE vocab_user_progress (id INTEGER PRIMARY KEY, user_id INTEGER, longest_streak INTEGER, total_points INTEGER)',
  'CREATE TABLE vocab_quiz_answers (id INTEGER PRIMARY KEY, user_id INTEGER, is_correct INTEGER, answered_at INTEGER)',
  'CREATE TABLE vocab_game_sessions (id INTEGER PRIMARY KEY, user_id INTEGER, completed_at INTEGER)',
  'CREATE TABLE vocab_user_badges (id INTEGER PRIMARY KEY, user_id INTEGER, earned_at INTEGER)',
  'CREATE TABLE vocab_weekly_leaderboard (id INTEGER PRIMARY KEY, user_id INTEGER, week_start INTEGER, points INTEGER)',
];

const sections = (e: number, m: number) => JSON.stringify([
  { sectionId: 1, title: 'English', score: e, percentage: e * 2 },
  { sectionId: 2, title: 'Math', score: m, percentage: m * 2 },
]);

beforeAll(async () => {
  const client = createClient({ url: `file:${path.join(os.tmpdir(), `wrap-${Date.now()}.db`)}` });
  for (const q of DDL) await client.execute(q);
  const run = (q: string) => client.execute(q);

  // 6 IBA students in batch A; user 1 is ours. User 9 is in another batch (must not affect ranks).
  for (let u = 1; u <= 6; u++) {
    await run(`INSERT INTO users VALUES (${u}, 'Student${u} Last', 'A', ${u === 1 ? 1 : 'NULL'})`);
    await run(`INSERT INTO user_access (user_id, product, active) VALUES (${u}, 'iba', 1)`);
  }
  await run(`INSERT INTO users VALUES (9, 'Other', 'B', NULL)`);
  await run(`INSERT INTO user_access (user_id, product, active) VALUES (9, 'iba', 1)`);
  await run(`INSERT INTO avatar_characters VALUES (1, 'https://img/a.png')`);

  // Two published mocks + one unpublished (must be ignored).
  await run(`INSERT INTO tests VALUES (1, 'Mock 1', 'iba', 0, 1, 100, ${T0})`);
  await run(`INSERT INTO tests VALUES (2, 'Mock 2', 'iba', 0, 1, 100, ${T0})`);
  await run(`INSERT INTO tests VALUES (3, 'Mock 3', 'iba', 0, 1, 100, NULL)`);
  let id = 1;
  for (const [test, scores] of [[1, [40, 50, 30, 20, 10, 5]], [2, [70, 60, 50, 40, 30, 20]], [3, [90, 1, 1, 1, 1, 1]]] as const) {
    for (let u = 1; u <= 6; u++) {
      const s = scores[u - 1];
      await run(`INSERT INTO test_attempts VALUES (${id++}, ${test}, ${u}, 'submitted', ${s}, '${sections(s / 2, s / 2 - (u === 1 ? 5 : 0))}', ${T0 + test * D}, ${T0 + test * D + 7200}, NULL)`);
    }
  }
  await run(`INSERT INTO test_attempts VALUES (99, 2, 9, 'submitted', 100, NULL, ${T0}, ${T0 + 60}, NULL)`);
  for (let i = 0; i < 40; i++) await run(`INSERT INTO test_answers (attempt_id, selected_key, answered_at) VALUES (1, 'A', ${T0 + D + i * 60})`);

  await run(`INSERT INTO iba_journeys (user_id, question_ids, status) VALUES (1, '[1,2,3,4]', 'done')`);
  await run(`INSERT INTO marathon_chapters VALUES (1, 'Ratios'), (2, 'Algebra'), (3, 'Geometry')`);
  for (let d = 1; d <= 12; d++) await run(`INSERT INTO marathon_days VALUES (${d}, ${((d - 1) % 3) + 1})`);
  for (let d = 1; d <= 12; d++) {
    await run(`INSERT INTO marathon_attempts VALUES (${d}, ${d}, 1, 'submitted', ${d % 3 === 1 ? 28 : 20}, ${d % 3 === 1 ? 2 : 10}, 1800000)`);
    for (let q = 0; q < 30; q++) await run(`INSERT INTO marathon_answers (attempt_id, selected_key, last_visited_at) VALUES (${d}, 'B', ${T0 + d * D + 23 * 3600 - 6 * 3600})`);
  }
  await run(`INSERT INTO marathon_attempts VALUES (100, 1, 2, 'submitted', 5, 25, 1000)`);

  for (let i = 0; i < 60; i++) await run(`INSERT INTO workbook_mcq_attempts (user_id, is_correct, attempted_at) VALUES (1, ${i % 4 ? 1 : 0}, ${T0 + 20 * D + i})`);
  await run(`INSERT INTO workbook_chapter_progress (user_id, status) VALUES (1, 'completed'), (1, 'completed')`);
  for (let lv = 1; lv <= 7; lv++) await run(`INSERT INTO redline_attempts VALUES (${lv}, 1, ${lv}, ${T0 + (30 + lv) * D}, ${T0 + (30 + lv) * D + 600}, 600000)`);
  for (let i = 0; i < 40; i++) await run(`INSERT INTO redline_responses (attempt_id, user_id, selected_key, is_correct, confidence, skill_id) VALUES (${(i % 7) + 1}, 1, 'A', ${i % 10 ? 1 : 0}, '${i % 2 ? 'sure' : 'unsure'}', '${i % 3 ? 'parallelism' : 'idiom'}')`);
  await run(`INSERT INTO essay_submissions (series_id, user_id, essay_index, status, total) VALUES (1, 1, 1, 'graded', 18), (1, 1, 2, 'graded', 21), (1, 1, 2, 'rejected', NULL)`);
  await run(`INSERT INTO reading_speed_attempts (user_id, raw_wpm, reading_ms, created_at) VALUES (1, 180, 60000, ${T0}), (1, 260, 60000, ${T0 + D})`);
  for (let s = 1; s <= 20; s++) await run(`INSERT INTO class_sessions VALUES (${s}, 'iba', ${s % 2 ? "'A'" : 'NULL'}, 'completed', 90)`);
  await run(`INSERT INTO class_sessions VALUES (21, 'iba', 'B', 'completed', 90)`);
  for (let s = 1; s <= 18; s++) await run(`INSERT INTO class_attendance (session_id, user_id, status) VALUES (${s}, 1, 'present')`);
  for (let a = 1; a <= 12; a++) await run(`INSERT INTO assignments VALUES (${a}, 'iba', NULL)`);
  for (let a = 1; a <= 11; a++) await run(`INSERT INTO assignment_submissions (assignment_id, user_id) VALUES (${a}, 1)`);
  await run(`INSERT INTO recording_watch_progress (user_id, seconds_watched, completed_percent) VALUES (1, 14400, 100), (1, 7200, 90), (1, 3600, 85)`);
  await run(`INSERT INTO class_questions (user_id, parent_id) VALUES (1, NULL), (1, NULL), (1, NULL), (1, NULL), (1, NULL), (1, 3)`);

  const words = ['candid', 'laconic', 'ubiquitous', 'ephemeral', 'obfuscate', 'lucid'];
  for (let w = 1; w <= words.length; w++) await run(`INSERT INTO vocab_words VALUES (${w}, '${words[w - 1]}')`);
  for (let w = 1; w <= 40; w++) await run(`INSERT INTO vocab_user_word_records (user_id, word_id, mastery_level, mastery_score, total_attempts, correct_attempts) VALUES (1, ${((w - 1) % 6) + 1}, '${w <= 30 ? 'mastered' : 'learning'}', ${100 - w}, ${w <= 5 ? 6 : 3}, 3)`);
  await run(`INSERT INTO vocab_user_progress (user_id, longest_streak, total_points) VALUES (1, 16, 4200)`);
  for (let i = 0; i < 80; i++) await run(`INSERT INTO vocab_quiz_answers (user_id, is_correct, answered_at) VALUES (1, ${i % 6 ? 1 : 0}, ${T0 + (40 + (i % 9)) * D + 3600})`);
  for (let i = 0; i < 12; i++) await run(`INSERT INTO vocab_game_sessions (user_id, completed_at) VALUES (1, ${T0})`);
  await run(`INSERT INTO vocab_user_badges (user_id, earned_at) VALUES (1, ${T0}), (1, NULL)`);
  await run(`INSERT INTO vocab_weekly_leaderboard (user_id, week_start, points) VALUES (1, 1, 300), (2, 1, 500), (3, 1, 100), (1, 2, 50), (2, 2, 40)`);

  holder.db = drizzle(client);
});

describe('collectStats (IBA)', () => {
  it('runs every query without error and ranks within the batch cohort', async () => {
    const errors = vi.spyOn(console, 'error');
    const s = await collectStats({ id: 1, name: 'Student1 Last', batch: 'A' }, 'iba');
    expect(errors).not.toHaveBeenCalled();

    expect(s.firstName).toBe('Student1');
    expect(s.avatarUrl).toBe('https://img/a.png');
    // Unpublished Mock 3 ignored; batch-B score of 100 in Mock 2 ignored.
    expect(s.tests.map(t => [t.title, t.rank, t.takers])).toEqual([['Mock 1', 2, 6], ['Mock 2', 1, 6]]);
    expect(s.tests[1].sections.find(x => x.title === 'English')?.rank).toBe(1);
    expect(s.journey).toEqual({ done: true, questions: 4 });
    expect(s.marathon.days).toBe(12);
    expect(s.marathon.rank).toBe(1);
    expect(s.marathon.chapters.find(c => c.title === 'Ratios')).toMatchObject({ correct: 112, answered: 120 });
    expect(s.workbook).toEqual({ mcqs: 60, correct: 45, chaptersDone: 2 });
    expect(s.redline).toMatchObject({ levels: 7, answered: 40, sure: 20 });
    expect(s.essays).toEqual({ submitted: 2, bestTotal: 21 });
    expect(s.reading).toEqual({ attempts: 2, firstWpm: 180, bestWpm: 260 });
    expect(s.classes).toEqual({ attended: 18, held: 20 });
    expect(s.homework).toEqual({ submitted: 11, assigned: 12 });
    expect(s.recordings).toEqual({ seconds: 25200, finished: 3 });
    expect(s.questionsAsked).toBe(5);
    expect(s.vocab).toMatchObject({ mastered: 30, hardWon: 5, longestStreak: 16, points: 4200, quizAnswered: 80, games: 12, bestWeekRank: 1, badges: 1 });
    expect(s.vocab.words[0]).toBe('candid');
    expect(s.vocab.hardest).toEqual({ word: 'candid', misses: 3 });
    // 40 test answers + 360 marathon + 40 redline + 60 workbook + 80 vocab
    expect(s.activity.total).toBe(580);
    expect(s.activity.byHour[23]).toBe(360);
    expect(s.studySeconds).toBeGreaterThan(0);
  });

  it('builds a 12-card wrap with an archetype, reading and summary', async () => {
    const s = await collectStats({ id: 1, name: 'Student1 Last', batch: 'A' }, 'iba');
    const w = buildIbaWrap(s, 'letter');
    expect(w.cards).toHaveLength(12);
    expect(new Set(w.cards.map(c => c.id)).size).toBe(12);
    for (const area of new Set(w.cards.map(c => c.area))) {
      expect(w.cards.filter(c => c.area === area).length).toBeLessThanOrEqual(4);
    }
    expect(w.cards.filter(c => c.guess).length).toBeLessThanOrEqual(2);
    expect(w.archetype.name).toMatch(/^The /);
    expect(w.reading.statement.length).toBeGreaterThan(20);
    expect(w.summary).toHaveLength(4);
  });
});

describe('collectStats (LexiCore)', () => {
  it('only touches vocab data and builds a 7-screen LexiCore wrap', async () => {
    const errors = vi.spyOn(console, 'error');
    const s = await collectStats({ id: 1, name: 'Student1 Last', batch: 'A' }, 'lexicore');
    expect(errors).not.toHaveBeenCalled();
    expect(s.tests).toEqual([]);
    expect(s.activity.total).toBe(80);
    const w = buildLexiWrap(s);
    expect(w.screens).toBe(7);
    expect(w.letter).toContain('Student1');
    expect(w.letter).not.toMatch(/undefined|NaN/);
  });
});
