import 'server-only';

import { and, asc, eq, inArray, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';
import {
  db, essaySeries, essaySubmissions, testAnswers, testAttempts, testQuestionGroups, testQuestions, testSections, tests, users,
} from '@/lib/db';
import { parseEssays } from '@/lib/essays/prompts';
import { essayIndexesForSections, parseChosenSections } from '@/lib/tests/diagnostic';
import {
  buildProgressRows, buildStudentReport, sectionGroup, writtenResult, type ProgressRow, type WrittenResult,
} from './student-report';

const PROGRAMME_LABELS: Record<string, string> = { iba: 'IBA', du_fbs: 'FBS' };

export interface ProgressSummary {
  programmes: { bucket: string; label: string }[];
  bucket: string | null;
  mocks: { id: number; title: string; examCode: string | null }[];
  /** Section groups in paper order, for the by-section view. */
  sections: string[];
  rows: ProgressRow[];
}

async function getReportMocks(bucket: string) {
  const mocks = await db.select({
    id: tests.id, title: tests.title, examCode: tests.examCode, isMock: tests.isMock, electiveCount: tests.electiveCount,
  }).from(tests).where(and(eq(tests.isMock, true), eq(tests.bucket, bucket))).orderBy(asc(tests.id));
  if (!mocks.length) return [];

  const sections = await db.select().from(testSections)
    .where(inArray(testSections.testId, mocks.map(mock => mock.id))).orderBy(asc(testSections.order));
  return mocks.map(mock => ({
    ...mock, sections: sections.filter(section => section.testId === mock.id),
  }));
}

/** Submitted, not OMR-rejected; on these mocks if given. */
function eligibleAttempts(mockIds?: number[]) {
  return and(
    mockIds && inArray(testAttempts.testId, mockIds),
    isNotNull(testAttempts.submittedAt),
    or(isNull(testAttempts.omrStatus), ne(testAttempts.omrStatus, 'rejected')),
  );
}

const studentFields = { id: users.id, name: users.name, studentId: users.studentId };

/**
 * Written part of each eligible attempt, keyed `testId:userId`. Same owed-parts rule as the results page:
 * FBS (elective) mocks owe the parts of the sections chosen (part i = section i), titled by section group.
 */
async function writtenByAttempt(mockIds: number[], userId?: number): Promise<Map<string, WrittenResult>> {
  const mocks = await db.select({ id: tests.id, seriesId: tests.essaySeriesId, electiveCount: tests.electiveCount })
    .from(tests).where(and(inArray(tests.id, mockIds), isNotNull(tests.essaySeriesId)));
  if (!mocks.length) return new Map();
  const ids = mocks.map(mock => mock.id);
  const seriesIds = mocks.map(mock => mock.seriesId!);
  const [series, subs, sections, picks] = await Promise.all([
    db.select().from(essaySeries).where(inArray(essaySeries.id, seriesIds)),
    db.select({
      seriesId: essaySubmissions.seriesId, userId: essaySubmissions.userId, essayIndex: essaySubmissions.essayIndex,
      status: essaySubmissions.status, total: essaySubmissions.total,
    }).from(essaySubmissions)
      .where(and(inArray(essaySubmissions.seriesId, seriesIds), userId === undefined ? undefined : eq(essaySubmissions.userId, userId))),
    db.select({ id: testSections.id, testId: testSections.testId, title: testSections.title }).from(testSections)
      .where(inArray(testSections.testId, ids)).orderBy(asc(testSections.order)),
    db.select({ testId: testAttempts.testId, userId: testAttempts.userId, chosen: testAttempts.chosenSections }).from(testAttempts)
      .where(and(eligibleAttempts(ids), userId === undefined ? undefined : eq(testAttempts.userId, userId))),
  ]);

  const result = new Map<string, WrittenResult>();
  for (const pick of picks) {
    const mock = mocks.find(entry => entry.id === pick.testId)!;
    const row = series.find(entry => entry.id === mock.seriesId);
    if (!row) continue;
    const prompts = parseEssays(row);
    const own = sections.filter(section => section.testId === mock.id);
    const elective = mock.electiveCount != null;
    const chosen = parseChosenSections(pick.chosen);
    const owed = elective && chosen.length
      ? essayIndexesForSections(own.map(section => section.id), chosen) : prompts.map((_, index) => index + 1);
    const title = (index: number) => elective && own[index - 1]
      ? sectionGroup(own[index - 1].title) : prompts[index - 1]?.title || `Essay ${index}`;
    const mine = subs.filter(sub => sub.seriesId === mock.seriesId && sub.userId === pick.userId);
    result.set(`${pick.testId}:${pick.userId}`, writtenResult(prompts, owed, mine, title));
  }
  return result;
}

/**
 * Every student's MCQ net on each mock of one programme (IBA and FBS are never mixed), from the stored
 * total_score: on 2026-12-13 it matched the report's recomputed net for all 348 mock attempts.
 * Only mocks somebody has sat get a column. No bucket = the first programme.
 */
export async function getProgressSummary(bucket: string | null): Promise<ProgressSummary> {
  const sat = await db.selectDistinct({ id: tests.id, bucket: tests.bucket, title: tests.title, examCode: tests.examCode })
    .from(tests).innerJoin(testAttempts, eq(testAttempts.testId, tests.id))
    .where(and(eq(tests.isMock, true), eligibleAttempts()))
    .orderBy(asc(tests.id));
  const programmes = [...new Set(sat.map(mock => mock.bucket))]
    .map(value => ({ bucket: value, label: PROGRAMME_LABELS[value] ?? value }));
  const chosen = bucket ?? programmes[0]?.bucket ?? null;
  const mocks = sat.filter(mock => mock.bucket === chosen).map(({ id, title, examCode }) => ({ id, title, examCode }));
  if (!mocks.length) return { programmes, bucket: chosen, mocks, sections: [], rows: [] };

  const ids = mocks.map(mock => mock.id);
  const scores = await db.select({
    ...studentFields, testId: testAttempts.testId, net: testAttempts.totalScore, sectionScores: testAttempts.sectionScores,
  })
    .from(testAttempts).innerJoin(users, eq(testAttempts.userId, users.id))
    .where(and(eligibleAttempts(ids), isNotNull(testAttempts.totalScore)))
    .orderBy(asc(sql`lower(${users.name})`), asc(users.name), asc(users.id));
  // section_scores lists only the sections the attempt sat (FBS electives), with its own score and max.
  const parsed = scores.map(({ sectionScores, ...score }) => ({
    ...score, net: score.net!, sections: parseSectionScores(sectionScores),
  }));
  const [sectionRows, written] = await Promise.all([
    db.select({ testId: testSections.testId, title: testSections.title }).from(testSections)
      .where(inArray(testSections.testId, ids)).orderBy(asc(testSections.testId), asc(testSections.order)),
    writtenByAttempt(ids),
  ]);
  const satGroups = new Set(parsed.flatMap(score => score.sections.map(section => sectionGroup(section.title))));
  return {
    programmes, bucket: chosen, mocks,
    sections: [...new Set(sectionRows.map(section => sectionGroup(section.title)))].filter(title => satGroups.has(title)),
    rows: buildProgressRows(ids, parsed.map(score => ({ ...score, written: written.get(`${score.testId}:${score.id}`) ?? null }))),
  };
}

function parseSectionScores(raw: string | null): { title: string; score: number; maxScore: number }[] {
  try {
    const list = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter(item => typeof item?.title === 'string'
      && typeof item.score === 'number' && typeof item.maxScore === 'number') : [];
  } catch {
    return [];
  }
}

export async function getStudentReport(userId: number, bucket: string) {
  const [mocks, [student]] = await Promise.all([
    getReportMocks(bucket), db.select(studentFields).from(users).where(eq(users.id, userId)),
  ]);
  if (!student || !mocks.length) return null;

  const sat = await db.selectDistinct({ testId: testAttempts.testId }).from(testAttempts)
    .where(and(eligibleAttempts(mocks.map(mock => mock.id)), eq(testAttempts.userId, userId)));
  if (!sat.length) return null;

  const mockIds = sat.map(attempt => attempt.testId);
  const satMocks = mocks.filter(mock => mockIds.includes(mock.id));
  const sectionIds = satMocks.flatMap(mock => mock.sections.map(section => section.id));
  const [questions, groups, attempts, answers, written] = await Promise.all([
    sectionIds.length ? db.select({
      id: testQuestions.id, sectionId: testQuestions.sectionId, number: testQuestions.number,
      order: testQuestions.order, correctKey: testQuestions.correctKey, tag: testQuestions.tag, groupId: testQuestions.groupId,
    }).from(testQuestions).where(inArray(testQuestions.sectionId, sectionIds)) : [],
    sectionIds.length ? db.select({
      id: testQuestionGroups.id, sectionId: testQuestionGroups.sectionId, kind: testQuestionGroups.kind, title: testQuestionGroups.title,
    }).from(testQuestionGroups).where(inArray(testQuestionGroups.sectionId, sectionIds)).orderBy(asc(testQuestionGroups.order)) : [],
    db.select({
      id: testAttempts.id, testId: testAttempts.testId, userId: testAttempts.userId,
      submittedAt: testAttempts.submittedAt, resultSource: testAttempts.resultSource, omrStatus: testAttempts.omrStatus,
      chosenSections: testAttempts.chosenSections,
    }).from(testAttempts).where(eligibleAttempts(mockIds)),
    db.select({
      attemptId: testAnswers.attemptId, questionId: testAnswers.questionId, selectedKey: testAnswers.selectedKey,
    }).from(testAnswers).innerJoin(testAttempts, eq(testAnswers.attemptId, testAttempts.id)).where(eligibleAttempts(mockIds)),
    writtenByAttempt(mockIds, userId),
  ]);

  const answersByAttempt = new Map<number, typeof answers>();
  for (const answer of answers) {
    const entries = answersByAttempt.get(answer.attemptId);
    if (entries) entries.push(answer);
    else answersByAttempt.set(answer.attemptId, [answer]);
  }

  const report = buildStudentReport({
    student,
    mocks: satMocks.map(mock => ({
      ...mock,
      sections: mock.sections.map(section => ({
        ...section,
        questions: questions.filter(question => question.sectionId === section.id),
        groups: groups.filter(group => group.sectionId === section.id),
      })),
      attempts: attempts.filter(attempt => attempt.testId === mock.id).map(attempt => ({
        ...attempt, submittedAt: attempt.submittedAt?.getTime() ?? null, answers: answersByAttempt.get(attempt.id) ?? [],
        chosenSections: parseChosenSections(attempt.chosenSections),
      })),
    })),
  });
  for (const mock of report.mocks) mock.written = written.get(`${mock.id}:${userId}`) ?? null;
  return report.mocks.length ? report : null;
}
