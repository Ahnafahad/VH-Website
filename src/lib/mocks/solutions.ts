/**
 * Solution sheet data for /mocks/[slug]/solutions: the stored content (mock_solutions, DB only) plus the
 * viewer's own answers and the cohort's per-question stats. Question ids are L1..L30 / M1..M25 / A1..A15:
 * section order 1/2/3 + the question's position in the section. An FBS sheet (format 'fbs') names its MCQ
 * sections in sectionOrder (GE1..MA16); its written items (WES1, WBS3 ...) carry no key and no stats. FBS
 * sitters only answer their chosen sections, so a question's cohort is the attempts that took its section.
 */

import { db } from '@/lib/db';
import {
  essayPages, essaySeries, essaySubmissions, mockSolutions, testAnswers, testAttempts, testQuestions, testSections, users,
} from '@/lib/db/schema';
import { parseEssays, partLabel } from '@/lib/essays/prompts';
import { mcqStats, writtenItemIds, writtenStats, type Script, type Sitter } from '@/lib/mocks/instructor-stats';
import { parseChosenSections } from '@/lib/tests/diagnostic';
import { and, eq, inArray } from 'drizzle-orm';

/** `instructor` adds `staff` (class counts and student names): the caller must have checked the viewer is staff. */
export async function buildSolutionSheetData(
  test: { id: number; slug: string; essaySeriesId?: number | null; totalMarks?: number },
  userId: number,
  name: string,
  instructor = false,
) {
  const row = await db.select().from(mockSolutions).where(eq(mockSolutions.testSlug, test.slug)).get();
  if (!row) return null;

  const data = JSON.parse(row.data) as {
    format?: 'fbs'; sectionOrder?: string[]; sections?: { id: string; paper?: string; compulsory?: boolean }[];
    questions: { id: string; section?: string; kind?: string; format?: string; correctKey: string | null; imageUrl?: string | null }[];
  };
  const order = data.sectionOrder ?? ['L', 'M', 'A'];

  const qs = await db.select({ id: testQuestions.id, order: testQuestions.order, so: testSections.order, imageUrl: testQuestions.imageUrl })
    .from(testQuestions).innerJoin(testSections, eq(testSections.id, testQuestions.sectionId))
    .where(eq(testSections.testId, test.id));
  const qidOf = new Map(qs.map(q => [q.id, `${order[q.so - 1]}${q.order}`]));
  const secs = await db.select({ id: testSections.id, order: testSections.order, title: testSections.title })
    .from(testSections).where(eq(testSections.testId, test.id));
  const letterOf = new Map(secs.map(s => [s.id, order[s.order - 1]]));

  // A rejected OMR paper is excluded from the cohort, as in the leaderboard.
  const attempts = (await db.select().from(testAttempts)
    .where(and(eq(testAttempts.testId, test.id), eq(testAttempts.status, 'submitted'))))
    .filter(a => a.omrStatus !== 'rejected');
  const mineRow = await db.select({ id: testAttempts.id, chosenSections: testAttempts.chosenSections }).from(testAttempts)
    .where(and(eq(testAttempts.testId, test.id), eq(testAttempts.userId, userId))).get();
  const mine = instructor ? undefined : mineRow?.id; // the instructor view has no "my answers"
  const attemptIds = [...new Set([...attempts.map(a => a.id), ...(mine ? [mine] : [])])];
  const answers = attemptIds.length
    ? await db.select().from(testAnswers).where(inArray(testAnswers.attemptId, attemptIds))
    : [];

  // The stored JSON carries no image; the question's diagram lives on test_questions.image_url.
  const imageOf = new Map(qs.filter(q => q.imageUrl).map(q => [qidOf.get(q.id), q.imageUrl]));
  for (const q of data.questions) q.imageUrl ??= imageOf.get(q.id) ?? null;
  const mcqs = data.questions.filter((q): q is typeof q & { correctKey: string } => !!q.correctKey);
  const correct = new Map(mcqs.map(q => [q.id, q.correctKey]));
  const sectionOfQ = new Map(mcqs.map(q => [q.id, q.section ?? q.id.replace(/\d+$/, '')]));

  const myAnswers: Record<string, { picked: string | null; flagged: boolean }> = {};
  for (const id of correct.keys()) myAnswers[id] = { picked: null, flagged: false };
  const counts = new Map<string, Record<string, number>>();
  const inCohort = new Set(attempts.map(a => a.id));
  for (const a of answers) {
    const qid = qidOf.get(a.questionId);
    if (!qid) continue;
    if (a.attemptId === mine) myAnswers[qid] = { picked: a.selectedKey, flagged: a.flagged };
    if (a.selectedKey && inCohort.has(a.attemptId)) {
      const c = counts.get(qid) ?? {};
      c[a.selectedKey] = (c[a.selectedKey] ?? 0) + 1;
      counts.set(qid, c);
    }
  }

  // Sections an attempt sat (letters); null = the whole paper (IBA). An FBS paper scanned from OMR records no
  // choice, so it is the compulsory sections plus every section it answered something in.
  const compulsory = (data.sections ?? []).filter(s => s.paper === 'P1' && s.compulsory).map(s => s.id);
  const answeredIn = new Map<number, Set<string>>();
  for (const a of answers) {
    const sec = a.selectedKey ? qidOf.get(a.questionId)?.replace(/\d+$/, '') : undefined;
    if (sec) answeredIn.set(a.attemptId, (answeredIn.get(a.attemptId) ?? new Set()).add(sec));
  }
  const takenBy = (a: { id: number; chosenSections: string | null }) => {
    if (data.format !== 'fbs') return null;
    const ids = parseChosenSections(a.chosenSections);
    if (ids.length) return new Set(ids.map(id => letterOf.get(id)).filter((x): x is string => !!x));
    return new Set([...compulsory, ...(answeredIn.get(a.id) ?? [])]);
  };

  const n = attempts.length;
  const taken = attempts.map(takenBy);
  const sittersOf = new Map<string, number>(); // per section: attempts that answered it
  for (const sec of new Set(sectionOfQ.values())) sittersOf.set(sec, taken.filter(t => !t || t.has(sec)).length);
  const q: Record<string, unknown> = {};
  for (const [qid, key] of correct) {
    const m = sittersOf.get(sectionOfQ.get(qid)!) ?? n;
    const frac = (x: number) => (m ? Math.round((x / m) * 1000) / 1000 : 0);
    const c = counts.get(qid) ?? {};
    const answered = Object.values(c).reduce((s, x) => s + x, 0);
    q[qid] = {
      right: frac(c[key] ?? 0), wrong: frac(answered - (c[key] ?? 0)), skipped: frac(m - answered), n: m,
      picked: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, frac(v)])),
    };
  }

  const mySections = mineRow && !instructor ? takenBy(mineRow) : null;
  const staff = instructor ? await buildStaffData() : null;
  const written = instructor ? null : await buildMyWritten();
  const sectionTitles = Object.fromEntries(secs.map(s => [order[s.order - 1], s.title]));
  return {
    ...data,
    student: {
      name, answers: myAnswers,
      ...(data.format === 'fbs' ? { taken: mySections ? [...mySections] : null } : {}),
      ...(written ? { written } : {}),
    },
    cohort: { attempts: n, q },
    ...(data.format === 'fbs' ? { sectionTitles } : {}),
    ...(staff ? { staff } : {}),
  };

  /**
   * The viewer's own written marks, keyed by sheet question id: a short-answer question's mark (out of 1),
   * or an essay topic's part mark, plus where to see their marked pages. Only once the series is published.
   */
  async function buildMyWritten() {
    const series = test.essaySeriesId
      ? await db.select().from(essaySeries).where(eq(essaySeries.id, test.essaySeriesId)).get()
      : undefined;
    if (!series) return null;
    const subs = await db.select().from(essaySubmissions)
      .where(and(eq(essaySubmissions.seriesId, series.id), eq(essaySubmissions.userId, userId)));
    const parts = parseEssays(series);
    const sheetWritten = data.questions
      .filter(x => x.format === 'written')
      .map(x => ({ id: x.id, section: x.section ?? x.id.replace(/\d+$/, ''), kind: x.kind ?? '' }));
    const out: Record<string, { mark: number | null; max: number; part: string; status: string; pagesHref: string | null }> = {};
    const entry = (essayIndex: number, mark: number | null, max: number) => {
      const sub = subs.find(x => x.essayIndex === essayIndex);
      const graded = sub?.status === 'graded' && !!series.publishedAt;
      return {
        mark: graded ? mark : null,
        max,
        part: partLabel(parts[essayIndex - 1], essayIndex - 1),
        status: !sub ? 'not_submitted' : graded ? 'graded' : sub.status === 'rejected' ? 'rejected' : 'submitted',
        pagesHref: sub && sub.status !== 'rejected' ? `/essays/${series.id}#part-${essayIndex}` : null,
      };
    };
    for (const [essayIndex, ids] of writtenItemIds(parts, sheetWritten)) {
      const sub = subs.find(x => x.essayIndex === essayIndex);
      const marks = sub ? (JSON.parse(sub.marks || '{}') as { items?: number[] }).items ?? [] : [];
      ids.forEach((id, j) => { out[id] = entry(essayIndex, marks[j] ?? null, 1); });
    }
    // Essay topics: one essay part (FBS: write one of WES1/WES2) → its mark goes on every topic.
    const essayParts = parts.map((p, i) => ({ p, essayIndex: i + 1 })).filter(x => !x.p.items);
    if (essayParts.length === 1) {
      const { p, essayIndex } = essayParts[0];
      const sub = subs.find(x => x.essayIndex === essayIndex);
      for (const q of sheetWritten.filter(x => x.kind === 'essay')) out[q.id] = entry(essayIndex, sub?.total ?? null, p.max);
    }
    return out;
  }

  async function buildStaffData() {
    const series = test.essaySeriesId
      ? await db.select().from(essaySeries).where(eq(essaySeries.id, test.essaySeriesId)).get()
      : undefined;
    const subs = series ? await db.select().from(essaySubmissions).where(eq(essaySubmissions.seriesId, series.id)) : [];
    const ids = [...new Set([...attempts.map(a => a.userId), ...subs.map(s => s.userId)])];
    const names = new Map(ids.length
      ? (await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, ids))).map(u => [u.id, u.name])
      : []);
    const nameOf = (id: number) => names.get(id) || `Student ${id}`;

    const picks = new Map<number, Map<string, string>>();
    for (const a of answers) {
      const qid = qidOf.get(a.questionId);
      if (qid && a.selectedKey) picks.set(a.attemptId, (picks.get(a.attemptId) ?? new Map()).set(qid, a.selectedKey));
    }
    const sitters: Sitter[] = attempts.map((a, i) => ({ name: nameOf(a.userId), taken: taken[i], answers: picks.get(a.id) ?? new Map() }));
    const scripts: Script[] = subs.map(s => ({
      essayIndex: s.essayIndex, status: s.status, total: s.total, name: nameOf(s.userId),
      items: (JSON.parse(s.marks || '{}') as { items?: number[] }).items ?? null,
    }));
    const sheetWritten = data!.questions
      .filter(x => x.format === 'written')
      .map(x => ({ id: x.id, section: x.section ?? x.id.replace(/\d+$/, ''), kind: x.kind ?? '' }));
    const scores = attempts.map(a => a.totalScore).filter((x): x is number => x !== null);

    return {
      students: attempts.length,
      avgScore: scores.length ? Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10 : null,
      maxScore: test.totalMarks,
      q: mcqStats(mcqs.map(m => ({ id: m.id, key: m.correctKey, section: sectionOfQ.get(m.id)! })), sitters),
      hasWritten: !!series,
      ...writtenStats(series ? parseEssays(series) : [], sheetWritten, scripts),
    };
  }
}
