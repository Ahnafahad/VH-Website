/**
 * Exam service (spec §3.1): a user's followed exams, the primary exam, an exam's
 * word set and its course tree (units -> themes -> words).
 *
 * Every read degrades to an empty result if the multi-exam schema has not been
 * pushed yet, so merging before `drizzle-kit push` cannot break prod.
 */

import { and, asc, eq, inArray } from 'drizzle-orm';
import {
  db,
  vocabExams, vocabExamUnits, vocabExamThemes, vocabExamThemeWords,
  vocabUserExams, vocabWordSyllabuses,
} from '@/lib/db';
import { isMissingSchemaError, multiExamEnabled } from './flag';

export interface ExamSummary {
  id: number;
  slug: string;
  displayName: string;
  scoreScale: string;
  defaultPassMark: number;
  promptContext: string;
  syllabusId: number | null;
}

export interface UserExam extends ExamSummary {
  targetScore: string | null;
  examDate: Date | null;
  wordsPerDay: number;
  isPrimary: boolean;
  isLockedByCohort: boolean;
}

export interface ExamTreeTheme { id: number; title: string; wordIds: number[] }
export interface ExamTreeUnit  { id: number; title: string; tier: string; themes: ExamTreeTheme[] }

async function safe<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try { return await fn(); } catch (e) {
    if (isMissingSchemaError(e)) return fallback;
    throw e;
  }
}

const examCols = {
  id: vocabExams.id,
  slug: vocabExams.slug,
  displayName: vocabExams.displayName,
  scoreScale: vocabExams.scoreScale,
  defaultPassMark: vocabExams.defaultPassMark,
  promptContext: vocabExams.promptContext,
  syllabusId: vocabExams.syllabusId,
};

export function listActiveExams(): Promise<ExamSummary[]> {
  return safe([], () =>
    db.select(examCols).from(vocabExams).where(eq(vocabExams.isActive, true)).orderBy(asc(vocabExams.order)),
  );
}

export function getExamBySlug(slug: string): Promise<ExamSummary | null> {
  return safe(null, async () => {
    const [row] = await db.select(examCols).from(vocabExams).where(eq(vocabExams.slug, slug)).limit(1);
    return row ?? null;
  });
}

export function getExamById(id: number): Promise<ExamSummary | null> {
  return safe(null, async () => {
    const [row] = await db.select(examCols).from(vocabExams).where(eq(vocabExams.id, id)).limit(1);
    return row ?? null;
  });
}

/** The exams a user follows, primary first. */
export function getUserExams(userId: number): Promise<UserExam[]> {
  return safe([], async () => {
    const rows = await db
      .select({
        ...examCols,
        targetScore: vocabUserExams.targetScore,
        examDate: vocabUserExams.examDate,
        wordsPerDay: vocabUserExams.wordsPerDay,
        isPrimary: vocabUserExams.isPrimary,
        isLockedByCohort: vocabUserExams.isLockedByCohort,
      })
      .from(vocabUserExams)
      .innerJoin(vocabExams, eq(vocabExams.id, vocabUserExams.examId))
      .where(eq(vocabUserExams.userId, userId))
      .orderBy(asc(vocabUserExams.id));
    return rows.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  });
}

/** Primary exam: the flagged one, else the first followed, else null. */
export async function getPrimaryExam(userId: number): Promise<UserExam | null> {
  const exams = await getUserExams(userId);
  return exams.find((e) => e.isPrimary) ?? exams[0] ?? null;
}

export interface FollowInput {
  targetScore?: string | null;
  examDate?: Date | null;
  wordsPerDay?: number;
  makePrimary?: boolean;
}

/**
 * Follow (or update) an exam. The first exam a user follows becomes primary.
 */
export async function followExam(userId: number, examId: number, input: FollowInput = {}): Promise<void> {
  const [existing] = await db
    .select({ id: vocabUserExams.id })
    .from(vocabUserExams)
    .where(and(eq(vocabUserExams.userId, userId), eq(vocabUserExams.examId, examId)))
    .limit(1);
  const anyPrimary = (await getUserExams(userId)).some((e) => e.isPrimary);
  const fields: Partial<typeof vocabUserExams.$inferInsert> = { updatedAt: new Date() };
  if (input.targetScore !== undefined) fields.targetScore = input.targetScore;
  if (input.examDate !== undefined) fields.examDate = input.examDate;
  if (input.wordsPerDay !== undefined) fields.wordsPerDay = input.wordsPerDay;

  if (existing) {
    await db.update(vocabUserExams).set(fields).where(eq(vocabUserExams.id, existing.id));
  } else {
    await db.insert(vocabUserExams).values({ userId, examId, ...fields, isPrimary: !anyPrimary });
  }
  if (input.makePrimary) await setPrimaryExam(userId, examId);
}

export async function setPrimaryExam(userId: number, examId: number): Promise<void> {
  const mine = await getUserExams(userId);
  if (mine.some((e) => e.isLockedByCohort && e.id !== examId)) {
    // A cohort-locked user is pinned to the cohort exam.
    throw new Error('EXAM_LOCKED_BY_COHORT');
  }
  await db.update(vocabUserExams).set({ isPrimary: false }).where(eq(vocabUserExams.userId, userId));
  await db.update(vocabUserExams).set({ isPrimary: true })
    .where(and(eq(vocabUserExams.userId, userId), eq(vocabUserExams.examId, examId)));
}

export async function unfollowExam(userId: number, examId: number): Promise<void> {
  const [row] = await db
    .select({ locked: vocabUserExams.isLockedByCohort, primary: vocabUserExams.isPrimary })
    .from(vocabUserExams)
    .where(and(eq(vocabUserExams.userId, userId), eq(vocabUserExams.examId, examId)))
    .limit(1);
  if (!row) return;
  if (row.locked) throw new Error('EXAM_LOCKED_BY_COHORT');
  await db.delete(vocabUserExams).where(and(eq(vocabUserExams.userId, userId), eq(vocabUserExams.examId, examId)));
  if (row.primary) {
    const [next] = await db.select({ examId: vocabUserExams.examId }).from(vocabUserExams)
      .where(eq(vocabUserExams.userId, userId)).limit(1);
    if (next) {
      await db.update(vocabUserExams).set({ isPrimary: true })
        .where(and(eq(vocabUserExams.userId, userId), eq(vocabUserExams.examId, next.examId)));
    }
  }
}

/** Course tree: units -> themes -> word ids, in course order. */
export function getExamCourseTree(examId: number): Promise<ExamTreeUnit[]> {
  return safe([], async () => {
    const units = await db.select().from(vocabExamUnits)
      .where(eq(vocabExamUnits.examId, examId)).orderBy(asc(vocabExamUnits.sortOrder));
    if (!units.length) return [];
    const themes = await db.select().from(vocabExamThemes)
      .where(inArray(vocabExamThemes.unitId, units.map((u) => u.id))).orderBy(asc(vocabExamThemes.sortOrder));
    const links = themes.length
      ? await db.select().from(vocabExamThemeWords)
          .where(inArray(vocabExamThemeWords.themeId, themes.map((t) => t.id)))
          .orderBy(asc(vocabExamThemeWords.sortOrder))
      : [];
    const wordsByTheme = new Map<number, number[]>();
    for (const l of links) {
      const arr = wordsByTheme.get(l.themeId) ?? [];
      arr.push(l.wordId);
      wordsByTheme.set(l.themeId, arr);
    }
    return units.map((u) => ({
      id: u.id, title: u.title, tier: u.tier,
      themes: themes.filter((t) => t.unitId === u.id)
        .map((t) => ({ id: t.id, title: t.title, wordIds: wordsByTheme.get(t.id) ?? [] })),
    }));
  });
}

/**
 * The exam's word set. Uses the exam's own course tree; if it has none yet
 * (e.g. IELTS/TOEFL before content import), falls back to the linked legacy
 * syllabus so an exam is never silently empty when a syllabus exists.
 */
export async function getExamWordIds(examId: number): Promise<number[]> {
  const tree = await getExamCourseTree(examId);
  const ids = new Set<number>();
  for (const u of tree) for (const t of u.themes) for (const w of t.wordIds) ids.add(w);
  if (ids.size > 0) return [...ids];
  const exam = await getExamById(examId);
  if (!exam?.syllabusId) return [];
  const syllabusId = exam.syllabusId;
  return safe([], async () => {
    const rows = await db.select({ wordId: vocabWordSyllabuses.wordId }).from(vocabWordSyllabuses)
      .where(eq(vocabWordSyllabuses.syllabusId, syllabusId));
    return rows.map((r) => r.wordId);
  });
}

/** The user's primary exam's prompt context, or undefined (flag off / no exam) -> legacy default copy. */
export async function getPromptContextForUser(userId: number): Promise<string | undefined> {
  if (!multiExamEnabled()) return undefined;
  return (await getPrimaryExam(userId))?.promptContext;
}

/** Exams whose course tree contains this word (quota scoping, spec §6.2). Empty if none / schema not pushed. */
export function getExamIdsForWord(wordId: number): Promise<number[]> {
  return safe([], async () => {
    const rows = await db.selectDistinct({ examId: vocabExamUnits.examId }).from(vocabExamThemeWords)
      .innerJoin(vocabExamThemes, eq(vocabExamThemes.id, vocabExamThemeWords.themeId))
      .innerJoin(vocabExamUnits, eq(vocabExamUnits.id, vocabExamThemes.unitId))
      .where(eq(vocabExamThemeWords.wordId, wordId));
    return rows.map((r) => r.examId);
  });
}
