/**
 * SM-2 inspired Spaced Repetition Engine.
 * Operates on plain values — no DB calls.
 */

export type SrsRating = 'got_it' | 'unsure' | 'missed_it';

export interface SrsState {
  intervalDays: number;
  easeFactor:   number;
  repetitions:  number;
  nextReviewDate: Date;
}

const MIN_EASE      = 1.3;
const MAX_EASE      = 3.0;
const DEFAULT_EASE  = 2.5;

/**
 * Calculate next SRS state after a self-assessment rating.
 *
 * @param maxIntervalDays  Optional ceiling so the next review never lands
 *                         past the user's deadline. Callers compute this via
 *                         `maxIntervalForDeadline` (deadline-cap.ts). If omitted
 *                         or <=0 the interval is uncapped.
 */
export function nextSrsState(
  current: SrsState,
  rating: SrsRating,
  maxIntervalDays?: number,
): SrsState {
  let { intervalDays, easeFactor, repetitions } = current;

  switch (rating) {
    case 'got_it':
      easeFactor    = Math.min(MAX_EASE, easeFactor + 0.1);
      repetitions  += 1;
      intervalDays  = repetitions === 1 ? 1 : Math.ceil(intervalDays * easeFactor);
      break;

    case 'unsure':
      // Shaky recall: bring the review closer (halve the interval) and drop ease.
      easeFactor   = Math.max(MIN_EASE, easeFactor - 0.15);
      intervalDays = Math.max(1, Math.ceil(intervalDays / 2));
      break;

    case 'missed_it':
      easeFactor   = Math.max(MIN_EASE, easeFactor - 0.2);
      repetitions  = 0;
      intervalDays = 1;
      break;
  }

  if (maxIntervalDays && maxIntervalDays > 0) {
    intervalDays = Math.min(intervalDays, maxIntervalDays);
  }

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);

  return { intervalDays, easeFactor, repetitions, nextReviewDate };
}

/**
 * Check whether a correct quiz answer qualifies for the long-gap bonus.
 * The word must not have been seen as correct in the past 30+ days.
 */
export function isLongGap(lastCorrectAt: Date | null): boolean {
  if (!lastCorrectAt) return false;
  const daysSince = (Date.now() - lastCorrectAt.getTime()) / 86400000;
  return daysSince >= 30;
}

/**
 * Initialize a fresh SRS state for a word entering the pool.
 */
export function initialSrsState(): SrsState {
  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + 1);
  return { intervalDays: 1, easeFactor: DEFAULT_EASE, repetitions: 0, nextReviewDate };
}

// ─── Sub-day learning steps (spec §3.4) ───────────────────────────────────────
// New and lapsed cards pass through two intra-day steps (10 min, 4 h) before
// graduating to the 1-day SM-2 interval. Opt-in: callers use
// `nextSrsStateWithSteps` only when `learningStepsEnabled()`; the plain
// `nextSrsState` above is unchanged.

export const LEARNING_STEPS_MINUTES = [10, 240] as const;

export function learningStepsEnabled(): boolean {
  const v = process.env.LEXICORE_SRS_STEPS;
  return v === '1' || v === 'true';
}

export interface SrsStateWithStep extends SrsState {
  /** null = graduated (normal review); n = index into LEARNING_STEPS_MINUTES. */
  learningStep: number | null;
}

const minutesFrom = (now: Date, m: number) => new Date(now.getTime() + m * 60_000);

export function nextSrsStateWithSteps(
  current: SrsStateWithStep,
  rating: SrsRating,
  maxIntervalDays?: number,
  now: Date = new Date(),
): SrsStateWithStep {
  const isNew = current.learningStep === null && current.repetitions === 0;
  const inLearning = current.learningStep !== null || isNew;
  const last = LEARNING_STEPS_MINUTES.length - 1;

  if (inLearning) {
    const step = current.learningStep ?? -1; // -1: brand-new card, no step taken yet
    if (rating === 'got_it') {
      const next = step + 1;
      if (next <= last) {
        return { ...current, learningStep: next, nextReviewDate: minutesFrom(now, LEARNING_STEPS_MINUTES[next]) };
      }
      // Graduate: 1-day SM-2 interval, capped by the deadline.
      const intervalDays = Math.min(1, maxIntervalDays && maxIntervalDays > 0 ? maxIntervalDays : 1);
      const nextReviewDate = new Date(now);
      nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);
      return {
        intervalDays, easeFactor: Math.min(MAX_EASE, current.easeFactor + 0.1),
        repetitions: 1, nextReviewDate, learningStep: null,
      };
    }
    // unsure: repeat the current step; missed_it: back to the first step.
    const stay = rating === 'unsure' && step >= 0 ? step : 0;
    return {
      ...current,
      easeFactor: Math.max(MIN_EASE, current.easeFactor - (rating === 'missed_it' ? 0.2 : 0.15)),
      learningStep: stay,
      nextReviewDate: minutesFrom(now, LEARNING_STEPS_MINUTES[stay]),
    };
  }

  // Graduated card: normal SM-2, except a lapse re-enters learning.
  if (rating === 'missed_it') {
    return {
      intervalDays: 1,
      easeFactor: Math.max(MIN_EASE, current.easeFactor - 0.2),
      repetitions: 0,
      learningStep: 0,
      nextReviewDate: minutesFrom(now, LEARNING_STEPS_MINUTES[0]),
    };
  }
  return { ...nextSrsState(current, rating, maxIntervalDays), learningStep: null };
}
