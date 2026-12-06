/**
 * Server-side data service for Sprint. Never leaks another student's identity
 * beyond what the leaderboard already shows (name only).
 */

import { db } from '@/lib/db';
import {
  sprintSets, sprintQuestions, sprintAttempts, sprintAnswers, sprintDrafts, users,
  type SprintSet, type SprintAttempt, type LmsSubject,
} from '@/lib/db/schema';
import { and, eq, inArray, desc, asc, sql } from 'drizzle-orm';
import { ApiException } from '@/lib/api-utils';
import type {
  SprintOption, SprintSetListEntry, SprintTakingQuestion,
  SprintSubmitAnswer, SprintAttemptResult, SprintLeaderboardRow,
  SprintLiveStats, SprintLiveQuestionStat, SprintReviewQuestion, SprintDraft,
} from './types';
import { isWrittenQuestion } from './types';

// ─── Lookups ──────────────────────────────────────────────────────────────────

export async function getActiveSet(setId: number): Promise<SprintSet | null> {
  const set = await db.select().from(sprintSets).where(eq(sprintSets.id, setId)).get();
  return set && set.status === 'active' ? set : null;
}

export async function getSet(setId: number): Promise<SprintSet | null> {
  return (await db.select().from(sprintSets).where(eq(sprintSets.id, setId)).get()) ?? null;
}

export async function getUserAttempt(setId: number, userId: number): Promise<SprintAttempt | null> {
  return (await db.select().from(sprintAttempts)
    .where(and(eq(sprintAttempts.setId, setId), eq(sprintAttempts.userId, userId))).get()) ?? null;
}

// ─── Listing (for a student) ───────────────────────────────────────────────────

export async function listActiveSetsForUser(userId: number): Promise<SprintSetListEntry[]> {
  const sets = await db.select().from(sprintSets).where(eq(sprintSets.status, 'active'));
  if (sets.length === 0) return [];

  const setIds = sets.map(s => s.id);
  const [questionCounts, myAttempts, myDrafts] = await Promise.all([
    db.select({ setId: sprintQuestions.setId, count: sql<number>`count(*)` })
      .from(sprintQuestions).where(inArray(sprintQuestions.setId, setIds)).groupBy(sprintQuestions.setId),
    db.select().from(sprintAttempts)
      .where(and(inArray(sprintAttempts.setId, setIds), eq(sprintAttempts.userId, userId))),
    db.select({ setId: sprintDrafts.setId }).from(sprintDrafts)
      .where(and(inArray(sprintDrafts.setId, setIds), eq(sprintDrafts.userId, userId))),
  ]);
  const draftSets = new Set(myDrafts.map(d => d.setId));
  const countBySet = new Map(questionCounts.map(c => [c.setId, c.count]));
  const attemptBySet = new Map(myAttempts.map(a => [a.setId, a]));

  return sets
    .sort((a, b) => a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title))
    .map(s => {
      const attempt = attemptBySet.get(s.id) ?? null;
      return {
        id: s.id,
        subject: s.subject as LmsSubject,
        title: s.title,
        questionCount: countBySet.get(s.id) ?? 0,
        attempt: attempt && {
          totalCorrect: attempt.totalCorrect,
          totalQuestions: attempt.totalQuestions,
          totalTimeMs: attempt.totalTimeMs,
        },
        inProgress: draftSets.has(s.id),
      };
    });
}

// ─── Taking a set ───────────────────────────────────────────────────────────────

export async function getSetQuestionsForTaking(setId: number): Promise<SprintTakingQuestion[]> {
  const rows = await db.select().from(sprintQuestions).where(eq(sprintQuestions.setId, setId));
  return rows
    .sort((a, b) => a.number - b.number)
    .map(q => ({
      id: q.id,
      number: q.number,
      stem: q.stem,
      options: JSON.parse(q.options) as SprintOption[],
      correctKey: q.correctKey,
      explanation: q.explanation,
    }));
}

/** Longest typed answer kept for a written question. */
export const MAX_TYPED_LENGTH = 2000;

export async function submitAttempt(
  set: SprintSet, userId: number, answers: SprintSubmitAnswer[],
): Promise<SprintAttemptResult> {
  const result = await storeAttempt(set, userId, answers);
  await deleteDraft(userId, set.id); // a finished attempt ends any paused one
  return result;
}

async function storeAttempt(
  set: SprintSet, userId: number, answers: SprintSubmitAnswer[],
): Promise<SprintAttemptResult> {
  const questions = await db.select().from(sprintQuestions).where(eq(sprintQuestions.setId, set.id));
  if (questions.length === 0) throw new ApiException('This set has no questions', 409, 'NO_QUESTIONS');

  const answerByQuestion = new Map(answers.map(a => [a.questionId, a]));

  let totalCorrect = 0;
  let totalTimeMs = 0;
  const answerRows = questions.map(q => {
    const a = answerByQuestion.get(q.id);
    const written = isWrittenQuestion({ options: JSON.parse(q.options) });
    // Written: selectedKey is the typed text (capped) and correctness is the student's self-mark.
    const selectedKey = (written ? a?.selectedKey?.slice(0, MAX_TYPED_LENGTH) : a?.selectedKey) || null;
    const isCorrect = written
      ? a?.selfCorrect === true
      : selectedKey !== null && selectedKey === q.correctKey;
    if (isCorrect) totalCorrect++;
    const timeSpentMs = Math.max(0, a?.timeSpentMs ?? 0);
    totalTimeMs += timeSpentMs;
    return { questionId: q.id, selectedKey, isCorrect, timeSpentMs };
  });

  const totals = { totalCorrect, totalQuestions: questions.length, totalTimeMs };

  // One row per (set, user) holds the BEST attempt: retakes overwrite it only
  // when they score higher (or tie on score with a faster time).
  let existing = await getUserAttempt(set.id, userId);
  if (!existing) {
    try {
      const [attempt] = await db.insert(sprintAttempts).values({ setId: set.id, userId, ...totals }).returning();
      await db.insert(sprintAnswers).values(answerRows.map(a => ({ ...a, attemptId: attempt.id })));
      return { ...totals, isBest: true };
    } catch (error) {
      // Lost a double-submit race: fall through and compare against the winner.
      if (!/UNIQUE constraint failed/i.test(error instanceof Error ? error.message : String(error))) throw error;
      existing = await getUserAttempt(set.id, userId);
      if (!existing) throw error;
    }
  }

  const isBest = totalCorrect > existing.totalCorrect
    || (totalCorrect === existing.totalCorrect && totalTimeMs < existing.totalTimeMs);
  if (isBest) {
    await db.update(sprintAttempts).set({ ...totals, submittedAt: new Date() }).where(eq(sprintAttempts.id, existing.id));
    await db.delete(sprintAnswers).where(eq(sprintAnswers.attemptId, existing.id));
    await db.insert(sprintAnswers).values(answerRows.map(a => ({ ...a, attemptId: existing.id })));
  }
  return { ...totals, isBest };
}

// ─── Review (the viewer's own answers, after submitting) ────────────────────────

export async function getAttemptReview(setId: number, userId: number): Promise<SprintReviewQuestion[] | null> {
  const attempt = await getUserAttempt(setId, userId);
  if (!attempt) return null;

  const [questions, answers] = await Promise.all([
    getSetQuestionsForTaking(setId),
    db.select().from(sprintAnswers).where(eq(sprintAnswers.attemptId, attempt.id)),
  ]);
  const byQuestion = new Map(answers.map(a => [a.questionId, a]));
  return questions.map(q => ({
    ...q,
    selectedKey: byQuestion.get(q.id)?.selectedKey ?? null,
    isCorrect: byQuestion.get(q.id)?.isCorrect ?? false,
  }));
}

// ─── Paused typed-answer attempts ───────────────────────────────────────────────

const MAX_DRAFT_BYTES = 400_000; // 80 questions x 2000 chars = 160 KB, with headroom

export async function getDraft(setId: number, userId: number): Promise<SprintDraft | null> {
  const row = await db.select().from(sprintDrafts)
    .where(and(eq(sprintDrafts.setId, setId), eq(sprintDrafts.userId, userId))).get();
  return row ? (JSON.parse(row.data) as SprintDraft) : null;
}

export async function saveDraft(setId: number, userId: number, draft: SprintDraft): Promise<void> {
  const data = JSON.stringify(draft);
  if (data.length > MAX_DRAFT_BYTES) throw new ApiException('Draft too large', 413, 'DRAFT_TOO_LARGE');
  await db.insert(sprintDrafts).values({ userId, setId, data })
    .onConflictDoUpdate({ target: [sprintDrafts.userId, sprintDrafts.setId], set: { data, updatedAt: new Date() } });
}

export async function deleteDraft(userId: number, setId: number): Promise<void> {
  await db.delete(sprintDrafts).where(and(eq(sprintDrafts.userId, userId), eq(sprintDrafts.setId, setId)));
}

// ─── Leaderboard (per set, top 5 + viewer's own row) ───────────────────────────

export async function getLeaderboard(setId: number, userId: number): Promise<SprintLeaderboardRow[]> {
  const rows = await db.select({
    userId: sprintAttempts.userId, name: users.name,
    totalCorrect: sprintAttempts.totalCorrect, totalQuestions: sprintAttempts.totalQuestions,
    totalTimeMs: sprintAttempts.totalTimeMs,
  }).from(sprintAttempts)
    .innerJoin(users, eq(users.id, sprintAttempts.userId))
    .where(eq(sprintAttempts.setId, setId))
    .orderBy(desc(sprintAttempts.totalCorrect), asc(sprintAttempts.totalTimeMs));

  const ranked: SprintLeaderboardRow[] = rows.map((r, i) => ({
    rank: i + 1,
    userId: r.userId,
    name: r.name,
    totalCorrect: r.totalCorrect,
    totalQuestions: r.totalQuestions,
    totalTimeMs: r.totalTimeMs,
    isMe: r.userId === userId,
  }));

  const top5 = ranked.slice(0, 5);
  const mine = ranked.find(r => r.isMe);
  if (mine && !top5.some(r => r.isMe)) top5.push(mine);
  return top5;
}

// ─── Instructor live monitor (submission count, per-question breakdown, full leaderboard) ──

export async function getLiveStats(setId: number): Promise<SprintLiveStats> {
  const set = await getSet(setId);
  if (!set) throw new ApiException('Set not found', 404, 'SET_NOT_FOUND');

  const questions = await db.select().from(sprintQuestions).where(eq(sprintQuestions.setId, setId));
  questions.sort((a, b) => a.number - b.number);

  const [submittedRow, optionCounts, leaderboardRows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(sprintAttempts).where(eq(sprintAttempts.setId, setId)).get(),
    db.select({
      questionId: sprintAnswers.questionId,
      selectedKey: sprintAnswers.selectedKey,
      count: sql<number>`count(*)`,
    }).from(sprintAnswers)
      .innerJoin(sprintQuestions, eq(sprintQuestions.id, sprintAnswers.questionId))
      .where(eq(sprintQuestions.setId, setId))
      .groupBy(sprintAnswers.questionId, sprintAnswers.selectedKey),
    db.select({
      userId: sprintAttempts.userId, name: users.name,
      totalCorrect: sprintAttempts.totalCorrect, totalQuestions: sprintAttempts.totalQuestions,
      totalTimeMs: sprintAttempts.totalTimeMs,
    }).from(sprintAttempts)
      .innerJoin(users, eq(users.id, sprintAttempts.userId))
      .where(eq(sprintAttempts.setId, setId))
      .orderBy(desc(sprintAttempts.totalCorrect), asc(sprintAttempts.totalTimeMs)),
  ]);

  const countsByQuestion = new Map<number, Map<string, number>>();
  for (const row of optionCounts) {
    const key = row.selectedKey ?? '__skipped';
    if (!countsByQuestion.has(row.questionId)) countsByQuestion.set(row.questionId, new Map());
    countsByQuestion.get(row.questionId)!.set(key, row.count);
  }

  const liveQuestions: SprintLiveQuestionStat[] = questions.map(q => {
    const counts = countsByQuestion.get(q.id) ?? new Map();
    let answeredCount = 0;
    const optionCounts: Record<string, number> = {};
    for (const [key, count] of counts) {
      if (key === '__skipped') continue;
      optionCounts[key] = count;
      answeredCount += count;
    }
    return {
      id: q.id, number: q.number, stem: q.stem,
      options: JSON.parse(q.options) as SprintOption[],
      correctKey: q.correctKey,
      counts: optionCounts,
      skipped: counts.get('__skipped') ?? 0,
      correctCount: optionCounts[q.correctKey] ?? 0,
      answeredCount,
    };
  });

  const leaderboard: SprintLeaderboardRow[] = leaderboardRows.map((r, i) => ({
    rank: i + 1,
    userId: r.userId,
    name: r.name,
    totalCorrect: r.totalCorrect,
    totalQuestions: r.totalQuestions,
    totalTimeMs: r.totalTimeMs,
    isMe: false,
  }));

  return {
    set: { id: set.id, subject: set.subject as LmsSubject, title: set.title, status: set.status },
    questionCount: questions.length,
    submittedCount: submittedRow?.count ?? 0,
    questions: liveQuestions,
    leaderboard,
  };
}

// ─── Admin ──────────────────────────────────────────────────────────────────────

export interface SprintSetAdminEntry {
  id: number;
  subject: LmsSubject;
  title: string;
  status: string;
  questionCount: number;
  attemptCount: number;
}

export async function listAllSetsForAdmin(): Promise<SprintSetAdminEntry[]> {
  const sets = await db.select().from(sprintSets);
  if (sets.length === 0) return [];
  const setIds = sets.map(s => s.id);

  const [questionCounts, attemptCounts] = await Promise.all([
    db.select({ setId: sprintQuestions.setId, count: sql<number>`count(*)` })
      .from(sprintQuestions).where(inArray(sprintQuestions.setId, setIds)).groupBy(sprintQuestions.setId),
    db.select({ setId: sprintAttempts.setId, count: sql<number>`count(*)` })
      .from(sprintAttempts).where(inArray(sprintAttempts.setId, setIds)).groupBy(sprintAttempts.setId),
  ]);
  const qCountBySet = new Map(questionCounts.map(c => [c.setId, c.count]));
  const aCountBySet = new Map(attemptCounts.map(c => [c.setId, c.count]));

  return sets
    .sort((a, b) => a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title))
    .map(s => ({
      id: s.id,
      subject: s.subject as LmsSubject,
      title: s.title,
      status: s.status,
      questionCount: qCountBySet.get(s.id) ?? 0,
      attemptCount: aCountBySet.get(s.id) ?? 0,
    }));
}

export async function setSetStatus(id: number, status: 'draft' | 'active'): Promise<void> {
  await db.update(sprintSets).set({ status }).where(eq(sprintSets.id, id));
}

export async function deleteSet(id: number): Promise<void> {
  const attempt = await db.select({ id: sprintAttempts.id }).from(sprintAttempts)
    .where(eq(sprintAttempts.setId, id)).get();
  if (attempt) {
    throw new ApiException('This set has student attempts and cannot be deleted', 409, 'HAS_ATTEMPTS');
  }
  await db.delete(sprintSets).where(eq(sprintSets.id, id));
}
