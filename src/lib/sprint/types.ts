import type { LmsSubject } from '@/lib/db/schema';

export interface SprintOption {
  key: string;
  text: string;
}

/** One set as listed on /sprint — includes the viewer's own attempt, if any. */
export interface SprintSetListEntry {
  id: number;
  subject: LmsSubject;
  title: string;
  questionCount: number;
  attempt: { totalCorrect: number; totalQuestions: number; totalTimeMs: number } | null;
  /** A paused typed-answer attempt exists for the viewer. */
  inProgress: boolean;
}

/**
 * Typed-answer ("written") questions have no options. For them `explanation`
 * holds the model answer, `correctKey` is '', and a student's `selectedKey` is
 * the text they typed, self-marked right or wrong.
 */
export function isWrittenQuestion(q: { options: unknown[] }): boolean {
  return q.options.length === 0;
}

/** Paused typed-answer attempt, keyed by question id. */
export interface SprintDraft {
  index: number;
  elapsedMs: number;
  answers: Record<string, { text: string; checked: boolean; correct: boolean | null; ms: number }>;
}

/** A question as sent to the taker — correctKey/explanation included up front, since
 * this is untimed self-checked practice, not a proctored exam: the client withholds
 * them in the UI until the student answers/skips that question. */
export interface SprintTakingQuestion {
  id: number;
  number: number;
  stem: string;
  options: SprintOption[];
  correctKey: string;
  explanation: string | null;
  /** Optional exam tag shown above the stem, e.g. "DU 2019-20 · RU 2018-19". */
  source?: string | null;
}

/** A question as shown on the results page review, with the viewer's own pick. */
export interface SprintReviewQuestion extends SprintTakingQuestion {
  selectedKey: string | null; // null = skipped; typed text for written questions
  /** Stored mark: server-graded for MCQ, the student's own mark for written. */
  isCorrect: boolean;
}

export interface SprintSubmitAnswer {
  questionId: number;
  selectedKey: string | null; // null = skipped; typed text for written questions
  timeSpentMs: number;
  /** Written questions only: the student's self-mark after seeing the model answer. */
  selfCorrect?: boolean;
}

export interface SprintAttemptResult {
  totalCorrect: number;
  totalQuestions: number;
  totalTimeMs: number;
  /** true if this attempt became the user's stored best */
  isBest?: boolean;
}

export interface SprintLeaderboardRow {
  rank: number;
  userId: number;
  name: string;
  totalCorrect: number;
  totalQuestions: number;
  totalTimeMs: number;
  isMe: boolean;
}

/** Per-question option-distribution breakdown for the instructor live view. */
export interface SprintLiveQuestionStat {
  id: number;
  number: number;
  stem: string;
  options: SprintOption[];
  correctKey: string;
  counts: Record<string, number>; // option key -> number of students who picked it
  skipped: number;
  correctCount: number;
  answeredCount: number; // responses so far, excluding skips
}

export interface SprintLiveStats {
  set: { id: number; subject: LmsSubject; title: string; status: string };
  questionCount: number;
  submittedCount: number;
  questions: SprintLiveQuestionStat[];
  leaderboard: SprintLeaderboardRow[]; // full roster, not capped to top 5
}
