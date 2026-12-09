/**
 * Shared SRS wiring for the flashcard, practice and quiz rate routes (spec §3.4):
 *  - `intervalCapFor`: per-exam deadline cap (primary exam date wins, else the legacy global deadline);
 *  - `advanceSrs`: sub-day learning steps behind LEXICORE_SRS_STEPS, plain SM-2 otherwise.
 */
import { and, eq } from 'drizzle-orm';
import { db, vocabUserProgress, vocabUserExams } from '@/lib/db';
import { isMissingSchemaError } from '@/lib/vocab/exams/flag';
import { maxIntervalForExam } from './deadline-cap';
import {
  initialSrsState, learningStepsEnabled, nextSrsState, nextSrsStateWithSteps, type SrsRating, type SrsStateWithStep,
} from './engine';

type Reader = Pick<typeof db, 'select'>;

export async function intervalCapFor(client: Reader, userId: number, now: Date = new Date()): Promise<number> {
  const [progress] = await client.select({ deadline: vocabUserProgress.deadline })
    .from(vocabUserProgress).where(eq(vocabUserProgress.userId, userId)).limit(1);
  let examDate: Date | null = null;
  try {
    const [ex] = await client.select({ examDate: vocabUserExams.examDate })
      .from(vocabUserExams).where(and(eq(vocabUserExams.userId, userId), eq(vocabUserExams.isPrimary, true))).limit(1);
    examDate = ex?.examDate ?? null;
  } catch (e) {
    if (!isMissingSchemaError(e)) throw e;   // multi-exam tables not pushed yet: legacy deadline only
  }
  return maxIntervalForExam(examDate, progress?.deadline ?? null, now);
}

export interface SrsRecordLike {
  srsIntervalDays: number | null;
  srsEaseFactor: number | null;
  srsRepetitions: number | null;
  srsNextReviewDate: Date | null;
  srsLearningStep?: number | null;
}

export type AdvancedSrs = SrsStateWithStep & { stepped: boolean };

/** Next SRS state for one rating. `rec` null = the word has no record yet. */
export function advanceSrs(rec: SrsRecordLike | null, rating: SrsRating, cap: number, now: Date): AdvancedSrs {
  const steps = learningStepsEnabled();
  if (!rec) {
    if (!steps) return { ...initialSrsState(), learningStep: null, stepped: false };
    return { ...nextSrsStateWithSteps({ ...initialSrsState(), learningStep: null }, rating, cap, now), stepped: true };
  }
  const cur = {
    intervalDays: rec.srsIntervalDays ?? 1,
    easeFactor: rec.srsEaseFactor ?? 2.5,
    repetitions: rec.srsRepetitions ?? 0,
    nextReviewDate: rec.srsNextReviewDate ?? now,
  };
  if (steps) return { ...nextSrsStateWithSteps({ ...cur, learningStep: rec.srsLearningStep ?? null }, rating, cap, now), stepped: true };
  return { ...nextSrsState(cur, rating, cap), learningStep: null, stepped: false };
}
