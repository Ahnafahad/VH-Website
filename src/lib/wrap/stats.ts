/**
 * Raw per-student numbers for the BTH Wrap. Every area is fetched independently
 * and wrapped in `safe()` so one failing query (or a table that doesn't exist on
 * an older DB) drops that area's cards instead of the whole wrap.
 *
 * Timestamps in this DB are unix SECONDS. Local time is Asia/Dhaka (UTC+6, no DST).
 */

import { sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { skillLabel } from '@/lib/redline/taxonomy';
import type { WrapKind } from './types';

/** Default local offset (Asia/Dhaka, UTC+6, no DST); callers may pass a per-user offset instead. */
const DHAKA = 6 * 3600;

export interface MockStat {
  title: string;
  isMock: boolean;
  score: number;
  totalMarks: number;
  rank: number;
  takers: number;
  at: number;
  /** Best section by own percentage, with its rank among the same cohort. */
  sections: { title: string; percentage: number; rank: number }[];
}

export interface RawStats {
  firstName: string;
  avatarUrl: string | null;
  tests: MockStat[];
  journey: { done: boolean; questions: number };
  marathon: { days: number; correct: number; answered: number; chapters: { title: string; correct: number; answered: number }[]; rank: number | null; participants: number };
  workbook: { mcqs: number; correct: number; chaptersDone: number };
  redline: { levels: number; answered: number; correct: number; sure: number; sureCorrect: number; skills: { label: string; answered: number; correct: number }[] };
  essays: { submitted: number; bestTotal: number | null };
  reading: { attempts: number; firstWpm: number | null; bestWpm: number | null };
  classes: { attended: number; held: number };
  homework: { submitted: number; assigned: number };
  recordings: { seconds: number; finished: number };
  questionsAsked: number;
  vocab: { mastered: number; hardWon: number; longestStreak: number; points: number; quizAnswered: number; quizCorrect: number; games: number; bestWeekRank: number | null; badges: number;
    /** Their strongest words, best first. */ words: string[];
    /** The mastered word that took the most misses to get there. */ hardest: { word: string; misses: number } | null };
  activity: { total: number; byHour: number[]; days: { day: string; count: number }[] };
  studySeconds: number;
}

type Row = Record<string, unknown>;
const all = <T extends Row>(q: SQL) => db.all<T>(q);
const num = (v: unknown) => (typeof v === 'number' ? v : v == null ? 0 : Number(v) || 0);

async function safe<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try { return await fn(); } catch (err) {
    console.error('[wrap] stats query failed:', err instanceof Error ? err.message : err);
    return fallback;
  }
}

/** Members of the ranking cohort: active IBA access, same batch as the viewer (mirrors the results page). */
const cohortMember = (alias: string, batch: string | null) => sql`
  ${sql.raw(alias)}.user_id IN (
    SELECT a.user_id FROM user_access a JOIN users cu ON cu.id = a.user_id
    WHERE a.product = 'iba' AND a.active = 1 AND cu.batch IS ${batch}
  )`;

async function getTests(userId: number, batch: string | null): Promise<MockStat[]> {
  const mine = await all<Row>(sql`
    SELECT ta.id, ta.test_id AS testId, t.title, t.is_mock AS isMock, t.total_marks AS totalMarks,
           ta.total_score AS score, ta.section_scores AS sections, ta.submitted_at AS at
    FROM test_attempts ta JOIN tests t ON t.id = ta.test_id
    WHERE ta.user_id = ${userId} AND ta.status = 'submitted' AND ta.total_score IS NOT NULL
      AND t.bucket = 'iba' AND coalesce(t.is_diagnostic, 0) = 0
      AND t.results_published_at IS NOT NULL
      AND coalesce(ta.omr_status, '') <> 'rejected'
    ORDER BY ta.submitted_at`);
  if (mine.length === 0) return [];

  const testIds = mine.map(r => num(r.testId));
  const cohort = await all<Row>(sql`
    SELECT o.test_id AS testId, o.total_score AS score, o.section_scores AS sections
    FROM test_attempts o
    WHERE o.test_id IN (${sql.join(testIds.map(id => sql`${id}`), sql`, `)})
      AND o.status = 'submitted' AND o.total_score IS NOT NULL
      AND coalesce(o.omr_status, '') <> 'rejected'
      AND ${cohortMember('o', batch)}`);

  return mine.map(m => {
    const testId = num(m.testId);
    const peers = cohort.filter(c => num(c.testId) === testId);
    const score = num(m.score);
    const ownSections = parseSections(m.sections);
    const peerSections = peers.map(p => parseSections(p.sections));
    return {
      title: String(m.title ?? 'Mock'),
      isMock: num(m.isMock) === 1,
      score,
      totalMarks: num(m.totalMarks),
      // Standard competition ranking; the viewer is always counted even if their access lapsed.
      rank: peers.filter(p => num(p.score) > score).length + 1,
      takers: Math.max(peers.length, 1),
      at: num(m.at),
      sections: ownSections.map(s => ({
        title: s.title,
        percentage: s.percentage,
        rank: peerSections.filter(ps => (ps.find(x => x.title === s.title)?.score ?? -Infinity) > s.score).length + 1,
      })),
    };
  });
}

function parseSections(raw: unknown): { title: string; score: number; percentage: number }[] {
  if (typeof raw !== 'string') return [];
  try {
    const arr = JSON.parse(raw) as { title?: string; score?: number; percentage?: number }[];
    return Array.isArray(arr)
      ? arr.filter(s => s && s.title).map(s => ({ title: String(s.title), score: num(s.score), percentage: num(s.percentage) }))
      : [];
  } catch { return []; }
}

/** Every question answered, as one timestamp per answer. LexiCore wraps count vocab only. */
function eventsUnion(userId: number, kind: WrapKind): SQL {
  const vocab = sql`SELECT answered_at AS ts FROM vocab_quiz_answers WHERE user_id = ${userId}`;
  if (kind === 'lexicore') return vocab;
  return sql`${vocab}
    UNION ALL SELECT ma.last_visited_at FROM marathon_answers ma JOIN marathon_attempts a ON a.id = ma.attempt_id
      WHERE a.user_id = ${userId} AND ma.selected_key IS NOT NULL AND ma.last_visited_at IS NOT NULL
    UNION ALL SELECT a.started_at FROM redline_responses r JOIN redline_attempts a ON a.id = r.attempt_id
      WHERE r.user_id = ${userId} AND r.selected_key IS NOT NULL
    UNION ALL SELECT attempted_at FROM workbook_mcq_attempts WHERE user_id = ${userId}
    UNION ALL SELECT an.answered_at FROM test_answers an JOIN test_attempts t ON t.id = an.attempt_id
      WHERE t.user_id = ${userId} AND an.selected_key IS NOT NULL`;
}

async function getActivity(userId: number, kind: WrapKind, offsetSec: number): Promise<RawStats['activity']> {
  const ev = eventsUnion(userId, kind);
  const [hours, days] = await Promise.all([
    all<Row>(sql`SELECT CAST(strftime('%H', ts + ${offsetSec}, 'unixepoch') AS INTEGER) AS h, count(*) AS c
                 FROM (${ev}) WHERE ts IS NOT NULL GROUP BY h`),
    all<Row>(sql`SELECT date(ts + ${offsetSec}, 'unixepoch') AS d, count(*) AS c
                 FROM (${ev}) WHERE ts IS NOT NULL GROUP BY d ORDER BY d`),
  ]);
  const byHour = Array.from({ length: 24 }, () => 0);
  for (const h of hours) byHour[num(h.h)] = num(h.c);
  const dayList = days.map(d => ({ day: String(d.d), count: num(d.c) }));
  return { total: dayList.reduce((s, d) => s + d.count, 0), byHour, days: dayList };
}

export async function collectStats(
  user: { id: number; name: string; batch: string | null },
  kind: WrapKind,
  /** Learner's UTC offset in seconds for hour/day bucketing (spec 6.1); omitted = Asia/Dhaka. */
  opts: { offsetSec?: number } = {},
): Promise<RawStats> {
  const u = user.id;
  const offsetSec = opts.offsetSec ?? DHAKA;
  const one = async (q: SQL) => (await all<Row>(q))[0] ?? {};
  const iba = kind === 'iba';

  const [avatar, tests, journey, marathon, workbook, redline, essays, reading, classes, homework, recordings, asked, vocab, activity, study] = await Promise.all([
    safe(null as string | null, async () => {
      const r = await one(sql`SELECT c.image_url AS url FROM users x JOIN avatar_characters c ON c.id = x.avatar_character_id WHERE x.id = ${u}`);
      return typeof r.url === 'string' && r.url ? r.url : null;
    }),
    iba ? safe([] as MockStat[], () => getTests(u, user.batch)) : Promise.resolve([]),
    safe({ done: false, questions: 0 }, async () => {
      if (!iba) return { done: false, questions: 0 };
      const r = await one(sql`SELECT status, json_array_length(question_ids) AS n FROM iba_journeys WHERE user_id = ${u}`);
      return { done: r.status === 'done', questions: num(r.n) };
    }),
    safe({ days: 0, correct: 0, answered: 0, chapters: [], rank: null, participants: 0 } as RawStats['marathon'], async () => {
      if (!iba) return { days: 0, correct: 0, answered: 0, chapters: [], rank: null, participants: 0 };
      const chapters = await all<Row>(sql`
        SELECT c.title, count(*) AS days, sum(coalesce(a.total_correct, 0)) AS correct,
               sum(coalesce(a.total_correct, 0) + coalesce(a.total_wrong, 0)) AS answered
        FROM marathon_attempts a JOIN marathon_days d ON d.id = a.day_id JOIN marathon_chapters c ON c.id = d.chapter_id
        WHERE a.user_id = ${u} AND a.status = 'submitted' GROUP BY c.id`);
      const totals = await all<Row>(sql`
        SELECT a.user_id AS uid, sum(coalesce(a.total_correct, 0)) AS correct
        FROM marathon_attempts a WHERE a.status = 'submitted' AND ${cohortMember('a', user.batch)}
        GROUP BY a.user_id`);
      const mine = chapters.reduce((s, c) => s + num(c.correct), 0);
      return {
        days: chapters.reduce((s, c) => s + num(c.days), 0),
        correct: mine,
        answered: chapters.reduce((s, c) => s + num(c.answered), 0),
        chapters: chapters.map(c => ({ title: String(c.title), correct: num(c.correct), answered: num(c.answered) })),
        rank: mine > 0 ? totals.filter(t => num(t.correct) > mine).length + 1 : null,
        participants: totals.length,
      };
    }),
    safe({ mcqs: 0, correct: 0, chaptersDone: 0 }, async () => {
      if (!iba) return { mcqs: 0, correct: 0, chaptersDone: 0 };
      const m = await one(sql`SELECT count(*) AS n, sum(is_correct) AS c FROM workbook_mcq_attempts WHERE user_id = ${u}`);
      const ch = await one(sql`SELECT count(*) AS n FROM workbook_chapter_progress WHERE user_id = ${u} AND status = 'completed'`);
      return { mcqs: num(m.n), correct: num(m.c), chaptersDone: num(ch.n) };
    }),
    safe({ levels: 0, answered: 0, correct: 0, sure: 0, sureCorrect: 0, skills: [] } as RawStats['redline'], async () => {
      if (!iba) return { levels: 0, answered: 0, correct: 0, sure: 0, sureCorrect: 0, skills: [] };
      const lv = await one(sql`SELECT count(DISTINCT level) AS n FROM redline_attempts WHERE user_id = ${u} AND finished_at IS NOT NULL`);
      const r = await one(sql`
        SELECT count(*) AS n, sum(is_correct) AS c,
               sum(CASE WHEN confidence = 'sure' THEN 1 ELSE 0 END) AS s,
               sum(CASE WHEN confidence = 'sure' AND is_correct = 1 THEN 1 ELSE 0 END) AS sc
        FROM redline_responses WHERE user_id = ${u} AND selected_key IS NOT NULL`);
      const sk = await all<Row>(sql`
        SELECT skill_id AS id, count(*) AS n, sum(is_correct) AS c
        FROM redline_responses WHERE user_id = ${u} AND selected_key IS NOT NULL GROUP BY skill_id`);
      return {
        levels: num(lv.n), answered: num(r.n), correct: num(r.c), sure: num(r.s), sureCorrect: num(r.sc),
        skills: sk.map(s => ({ label: skillLabel(String(s.id)), answered: num(s.n), correct: num(s.c) })),
      };
    }),
    safe({ submitted: 0, bestTotal: null as number | null }, async () => {
      if (!iba) return { submitted: 0, bestTotal: null };
      const r = await one(sql`
        SELECT count(DISTINCT series_id || ':' || essay_index) AS n, max(total) AS best
        FROM essay_submissions WHERE user_id = ${u} AND status <> 'rejected'`);
      return { submitted: num(r.n), bestTotal: r.best == null ? null : num(r.best) };
    }),
    safe({ attempts: 0, firstWpm: null as number | null, bestWpm: null as number | null }, async () => {
      if (!iba) return { attempts: 0, firstWpm: null, bestWpm: null };
      const r = await one(sql`
        SELECT count(*) AS n, max(raw_wpm) AS best,
               (SELECT raw_wpm FROM reading_speed_attempts WHERE user_id = ${u} ORDER BY created_at LIMIT 1) AS first
        FROM reading_speed_attempts WHERE user_id = ${u}`);
      return { attempts: num(r.n), firstWpm: r.first == null ? null : num(r.first), bestWpm: r.best == null ? null : num(r.best) };
    }),
    safe({ attended: 0, held: 0 }, async () => {
      if (!iba) return { attended: 0, held: 0 };
      const a = await one(sql`SELECT count(*) AS n FROM class_attendance WHERE user_id = ${u} AND status = 'present'`);
      const h = await one(sql`
        SELECT count(*) AS n FROM class_sessions
        WHERE product = 'iba' AND status = 'completed' AND (batch IS NULL OR batch IS ${user.batch})`);
      return { attended: num(a.n), held: num(h.n) };
    }),
    safe({ submitted: 0, assigned: 0 }, async () => {
      if (!iba) return { submitted: 0, assigned: 0 };
      const s = await one(sql`SELECT count(DISTINCT assignment_id) AS n FROM assignment_submissions WHERE user_id = ${u}`);
      const a = await one(sql`SELECT count(*) AS n FROM assignments WHERE product = 'iba' AND (batch IS NULL OR batch IS ${user.batch})`);
      return { submitted: num(s.n), assigned: num(a.n) };
    }),
    safe({ seconds: 0, finished: 0 }, async () => {
      if (!iba) return { seconds: 0, finished: 0 };
      const r = await one(sql`
        SELECT sum(seconds_watched) AS s, sum(CASE WHEN completed_percent >= 80 THEN 1 ELSE 0 END) AS f
        FROM recording_watch_progress WHERE user_id = ${u}`);
      return { seconds: num(r.s), finished: num(r.f) };
    }),
    safe(0, async () => iba ? num((await one(sql`SELECT count(*) AS n FROM class_questions WHERE user_id = ${u} AND parent_id IS NULL`)).n) : 0),
    safe({ mastered: 0, hardWon: 0, longestStreak: 0, points: 0, quizAnswered: 0, quizCorrect: 0, games: 0, bestWeekRank: null as number | null, badges: 0, words: [] as string[], hardest: null as { word: string; misses: number } | null }, async () => {
      const w = await one(sql`
        SELECT sum(CASE WHEN mastery_level IN ('mastered', 'strong') THEN 1 ELSE 0 END) AS m,
               sum(CASE WHEN mastery_level IN ('mastered', 'strong') AND total_attempts - correct_attempts >= 2 THEN 1 ELSE 0 END) AS hw
        FROM vocab_user_word_records WHERE user_id = ${u}`);
      const p = await one(sql`SELECT longest_streak AS ls, total_points AS pts FROM vocab_user_progress WHERE user_id = ${u}`);
      const q = await one(sql`SELECT count(*) AS n, sum(is_correct) AS c FROM vocab_quiz_answers WHERE user_id = ${u}`);
      const g = await one(sql`SELECT count(*) AS n FROM vocab_game_sessions WHERE user_id = ${u} AND completed_at IS NOT NULL`);
      const b = await one(sql`SELECT count(*) AS n FROM vocab_user_badges WHERE user_id = ${u} AND earned_at IS NOT NULL`);
      const r = await one(sql`
        SELECT min(rk) AS best FROM (
          SELECT (SELECT count(*) FROM vocab_weekly_leaderboard o WHERE o.week_start = w.week_start AND o.points > w.points) + 1 AS rk
          FROM vocab_weekly_leaderboard w WHERE w.user_id = ${u} AND w.points > 0)`);
      const words = await all<Row>(sql`
        SELECT v.word FROM vocab_user_word_records r JOIN vocab_words v ON v.id = r.word_id
        WHERE r.user_id = ${u} AND r.mastery_level IN ('mastered', 'strong')
        ORDER BY r.mastery_score DESC, r.correct_attempts DESC LIMIT 8`);
      const hard = await one(sql`
        SELECT v.word, r.total_attempts - r.correct_attempts AS misses
        FROM vocab_user_word_records r JOIN vocab_words v ON v.id = r.word_id
        WHERE r.user_id = ${u} AND r.mastery_level IN ('mastered', 'strong') AND r.total_attempts - r.correct_attempts >= 2
        ORDER BY misses DESC LIMIT 1`);
      return {
        words: words.map(x => String(x.word)),
        hardest: typeof hard.word === 'string' ? { word: hard.word, misses: num(hard.misses) } : null,
        mastered: num(w.m), hardWon: num(w.hw), longestStreak: num(p.ls), points: num(p.pts),
        quizAnswered: num(q.n), quizCorrect: num(q.c), games: num(g.n),
        bestWeekRank: r.best == null ? null : num(r.best), badges: num(b.n),
      };
    }),
    safe({ total: 0, byHour: Array.from({ length: 24 }, () => 0), days: [] } as RawStats['activity'], () => getActivity(u, kind, offsetSec)),
    safe(0, async () => {
      if (!iba) return 0;
      const r = await one(sql`SELECT
        coalesce((SELECT sum(total_active_ms) FROM marathon_attempts WHERE user_id = ${u} AND status = 'submitted'), 0) / 1000.0
      + coalesce((SELECT sum(total_time_ms) FROM redline_attempts WHERE user_id = ${u}), 0) / 1000.0
      + coalesce((SELECT sum(reading_ms) FROM reading_speed_attempts WHERE user_id = ${u}), 0) / 1000.0
      + coalesce((SELECT sum(min(submitted_at - started_at, 4 * 3600)) FROM test_attempts
                  WHERE user_id = ${u} AND status = 'submitted' AND submitted_at > started_at), 0)
      + coalesce((SELECT sum(seconds_watched) FROM recording_watch_progress WHERE user_id = ${u}), 0)
      + coalesce((SELECT sum(s.duration_minutes) * 60 FROM class_attendance ca JOIN class_sessions s ON s.id = ca.session_id
                  WHERE ca.user_id = ${u} AND ca.status = 'present'), 0) AS secs`);
      return num(r.secs);
    }),
  ]);

  return {
    firstName: (user.name || 'there').trim().split(/\s+/)[0],
    avatarUrl: avatar,
    tests, journey, marathon, workbook, redline, essays, reading, classes, homework, recordings,
    questionsAsked: asked, vocab, activity, studySeconds: study,
  };
}
