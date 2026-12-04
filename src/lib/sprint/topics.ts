/**
 * Sprint → Accounting by topic. Questions are static (src/data/accounting-topics.json,
 * built by scripts/build-accounting-topics.mjs); every attempt is stored, so a
 * student's best / first attempt / attempt count are derived from sprint_topic_attempts.
 */

import { db } from '@/lib/db';
import { sprintTopicAttempts, users } from '@/lib/db/schema';
import { and, asc, eq, inArray, type SQL } from 'drizzle-orm';
import { ApiException } from '@/lib/api-utils';
import data from '@/data/accounting-topics.json';
import type { SprintSubmitAnswer, SprintTakingQuestion } from './types';

export type TopicMode = 'du' | 'all';
export const ROUND_SIZE = 10;

interface BankQuestion {
  id: number; topic: number; du: boolean; stem: string;
  options: { key: string; text: string }[]; answer: string; explanation?: string; asked?: string;
}

const TOPICS: string[] = data.topics;
const QUESTIONS = data.questions as BankQuestion[];
const BY_ID = new Map(QUESTIONS.map(q => [q.id, q]));

export function parseMode(v: unknown): TopicMode {
  if (v === 'du' || v === 'all') return v;
  throw new ApiException('Invalid mode', 400);
}

export function parseTopic(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > TOPICS.length) throw new ApiException('Topic not found', 404);
  return n;
}

export const topicName = (topic: number) => TOPICS[topic - 1];

function pool(topic: number, mode: TopicMode): BankQuestion[] {
  return QUESTIONS.filter(q => q.topic === topic && (mode === 'all' || q.du));
}

const pct = (c: number, t: number) => (t ? c / t : 0);

// ─── Score shapes ─────────────────────────────────────────────────────────────

export interface TopicScore { totalCorrect: number; totalQuestions: number; totalTimeMs: number }

type AttemptRow = TopicScore & { userId: number; topic: number };

/** Better = higher %, then faster. */
function better(a: TopicScore, b: TopicScore): boolean {
  const pa = pct(a.totalCorrect, a.totalQuestions), pb = pct(b.totalCorrect, b.totalQuestions);
  return pa > pb || (pa === pb && a.totalTimeMs < b.totalTimeMs);
}

interface UserTopicStats { best: TopicScore; first: TopicScore; attempts: number }

/** rows must be in insertion order (id asc) so the first one seen is the first attempt. */
function summarise(rows: AttemptRow[]): Map<number, Map<number, UserTopicStats>> {
  const byUser = new Map<number, Map<number, UserTopicStats>>();
  for (const r of rows) {
    const score = { totalCorrect: r.totalCorrect, totalQuestions: r.totalQuestions, totalTimeMs: r.totalTimeMs };
    const topics = byUser.get(r.userId) ?? new Map<number, UserTopicStats>();
    byUser.set(r.userId, topics);
    const s = topics.get(r.topic);
    if (!s) topics.set(r.topic, { best: score, first: score, attempts: 1 });
    else { s.attempts++; if (better(score, s.best)) s.best = score; }
  }
  return byUser;
}

function selectAttempts(where: SQL | undefined) {
  return db.select({
    userId: sprintTopicAttempts.userId, topic: sprintTopicAttempts.topic,
    totalCorrect: sprintTopicAttempts.totalCorrect, totalQuestions: sprintTopicAttempts.totalQuestions,
    totalTimeMs: sprintTopicAttempts.totalTimeMs,
  }).from(sprintTopicAttempts).where(where).orderBy(asc(sprintTopicAttempts.id));
}

// ─── Topic grid ───────────────────────────────────────────────────────────────

export interface TopicListEntry {
  topic: number;
  name: string;
  counts: Record<TopicMode, number>;
  best: Record<TopicMode, TopicScore | null>;
}

export async function listTopics(userId: number): Promise<TopicListEntry[]> {
  const rows = await db.select().from(sprintTopicAttempts)
    .where(eq(sprintTopicAttempts.userId, userId)).orderBy(asc(sprintTopicAttempts.id));
  const mine = { du: summarise(rows.filter(r => r.mode === 'du')).get(userId), all: summarise(rows.filter(r => r.mode === 'all')).get(userId) };

  return TOPICS.map((name, i) => {
    const topic = i + 1;
    return {
      topic, name,
      counts: { du: pool(topic, 'du').length, all: pool(topic, 'all').length },
      best: { du: mine.du?.get(topic)?.best ?? null, all: mine.all?.get(topic)?.best ?? null },
    };
  });
}

// ─── A round ──────────────────────────────────────────────────────────────────

export function drawRound(topic: number, mode: TopicMode): SprintTakingQuestion[] {
  const qs = [...pool(topic, mode)];
  for (let i = qs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [qs[i], qs[j]] = [qs[j], qs[i]];
  }
  return qs.slice(0, ROUND_SIZE).map((q, i) => ({
    id: q.id, number: i + 1, stem: q.stem, options: q.options,
    correctKey: q.answer, explanation: q.explanation ?? null, source: q.asked ?? null,
  }));
}

export interface TopicSubmitResult extends TopicScore {
  attemptNumber: number;
  isBest: boolean;
  best: TopicScore;
  first: TopicScore;
}

export async function submitTopicAttempt(
  userId: number, topic: number, mode: TopicMode, answers: SprintSubmitAnswer[],
): Promise<TopicSubmitResult> {
  // Grade only questions that belong to this topic+mode, once each.
  const seen = new Set<number>();
  const graded = answers.filter(a => {
    const q = BY_ID.get(a.questionId);
    if (!q || q.topic !== topic || (mode === 'du' && !q.du) || seen.has(a.questionId)) return false;
    seen.add(a.questionId);
    return true;
  }).slice(0, ROUND_SIZE);
  if (graded.length === 0) throw new ApiException('No valid answers submitted', 400);

  let totalCorrect = 0, totalTimeMs = 0;
  const stored = graded.map(a => {
    if (a.selectedKey !== null && a.selectedKey === BY_ID.get(a.questionId)!.answer) totalCorrect++;
    const timeSpentMs = Math.max(0, Math.min(a.timeSpentMs, 60 * 60 * 1000));
    totalTimeMs += timeSpentMs;
    return { questionId: a.questionId, selectedKey: a.selectedKey, timeSpentMs };
  });
  const score = { totalCorrect, totalQuestions: graded.length, totalTimeMs };

  const prior = await selectAttempts(and(
    eq(sprintTopicAttempts.userId, userId), eq(sprintTopicAttempts.topic, topic), eq(sprintTopicAttempts.mode, mode),
  ));
  await db.insert(sprintTopicAttempts).values({ userId, topic, mode, ...score, answers: JSON.stringify(stored) });

  const prev = summarise(prior).get(userId)?.get(topic);
  const isBest = !prev || better(score, prev.best);
  return {
    ...score,
    attemptNumber: (prev?.attempts ?? 0) + 1,
    isBest,
    best: isBest ? score : prev!.best,
    first: prev?.first ?? score,
  };
}

// ─── Leaderboards ─────────────────────────────────────────────────────────────

async function names(userIds: number[]): Promise<Map<number, string>> {
  if (userIds.length === 0) return new Map();
  const rows = await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, userIds));
  return new Map(rows.map(r => [r.id, r.name]));
}

function topPlusMe<T extends { isMe: boolean }>(ranked: T[], n: number): T[] {
  const top = ranked.slice(0, n);
  const me = ranked.find(r => r.isMe);
  if (me && !top.includes(me)) top.push(me);
  return top;
}

export interface TopicLeaderboardRow {
  rank: number; userId: number; name: string; isMe: boolean;
  best: TopicScore; first: TopicScore; attempts: number;
}

/** One topic + mode, ranked by best % then best time. Top 5 + the viewer. */
export async function topicLeaderboard(topic: number, mode: TopicMode, userId: number): Promise<TopicLeaderboardRow[]> {
  const rows = await selectAttempts(and(eq(sprintTopicAttempts.topic, topic), eq(sprintTopicAttempts.mode, mode)));
  const stats = [...summarise(rows)].map(([uid, t]) => ({ uid, s: t.get(topic)! }));
  stats.sort((a, b) => (better(a.s.best, b.s.best) ? -1 : better(b.s.best, a.s.best) ? 1 : 0));
  const nameOf = await names(stats.map(x => x.uid));
  return topPlusMe(stats.map((x, i) => ({
    rank: i + 1, userId: x.uid, name: nameOf.get(x.uid) ?? 'Student', isMe: x.uid === userId,
    best: x.s.best, first: x.s.first, attempts: x.s.attempts,
  })), 5);
}

export interface OverallLeaderboardRow {
  rank: number; userId: number; name: string; isMe: boolean;
  topicsDone: number;
  avgBestPct: number;   // 0..100
  avgFirstPct: number;  // 0..100
  attempts: number;     // total across topics
}

/**
 * All topics in one mode. Ranked by the SUM of best % across topics, so covering more
 * topics counts (one lucky 100% on a single topic doesn't top the board). Top 10 + viewer.
 * ponytail: loads every attempt for the mode and aggregates in JS — fine at class scale;
 * move to a GROUP BY if attempts reach six figures.
 */
export async function overallLeaderboard(mode: TopicMode, userId: number): Promise<OverallLeaderboardRow[]> {
  const rows = await selectAttempts(eq(sprintTopicAttempts.mode, mode));
  const agg = [...summarise(rows)].map(([uid, topics]) => {
    const list = [...topics.values()];
    const sumBest = list.reduce((s, t) => s + pct(t.best.totalCorrect, t.best.totalQuestions), 0);
    const sumFirst = list.reduce((s, t) => s + pct(t.first.totalCorrect, t.first.totalQuestions), 0);
    return {
      uid, sumBest, topicsDone: list.length,
      avgBestPct: Math.round((sumBest / list.length) * 100),
      avgFirstPct: Math.round((sumFirst / list.length) * 100),
      attempts: list.reduce((s, t) => s + t.attempts, 0),
    };
  });
  agg.sort((a, b) => b.sumBest - a.sumBest || b.avgBestPct - a.avgBestPct);
  const nameOf = await names(agg.map(x => x.uid));
  return topPlusMe(agg.map((x, i) => ({
    rank: i + 1, userId: x.uid, name: nameOf.get(x.uid) ?? 'Student', isMe: x.uid === userId,
    topicsDone: x.topicsDone, avgBestPct: x.avgBestPct, avgFirstPct: x.avgFirstPct, attempts: x.attempts,
  })), 10);
}

export const TOPIC_COUNT = TOPICS.length;
