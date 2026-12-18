/** Client-safe DTOs for the mocks module (no server imports). */

import type { SectionMissed } from './missed-chances';
import type { MockPhase, PracticeState } from './state';

export type { MockPhase, SectionMissed };

export interface MockWindowDTO {
  id: number;
  mode: string;
  opensAt: number;
  closesAt: number;
  durationMinutes: number | null;
  state: 'upcoming' | 'open' | 'closed';
}

export interface MockEssayDTO {
  seriesId: number;
  title: string;
  deadline: number;
  essayCount: number;
  submitted: number;
  maxMarks: number;
}

export interface MockListEntry {
  slug: string;
  bucket: string;
  title: string;
  examCode: string | null;
  totalQuestions: number;
  totalMarks: number;
  windows: MockWindowDTO[];
  attempt: { status: string; mode: string; submittedAt: number | null } | null;
  phase: MockPhase;
  /** One unranked online try once results are out, for students who never submitted. */
  practice: PracticeState;
  /** elective-subject paper: the student picks their subjects when they start */
  hasElectives: boolean;
  essay: MockEssayDTO | null;
  /** Every window has closed. */
  ended: boolean;
  /** Question-by-question review (their answers vs the keys), once the windows have closed. */
  reviewHref: string | null;
  /** The solutions PDF, once uploaded AND the mock has ended. */
  solutionUrl: string | null;
  /** The interactive solution sheet, once uploaded AND released (see solutionsOpen). */
  solutionsHref: string | null;
}

export interface MockSectionLine {
  title: string;
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unattempted: number;
}

export interface MockMcqSummary {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unattempted: number;
  sections: MockSectionLine[];
}

export interface MockEssayLine {
  index: number;
  /** "Essay N", or the written part's name (FBS). */
  title: string;
  max: number;
  total: number | null;
  status: 'not_submitted' | 'submitted' | 'graded' | 'rejected';
  /** Short-answer part, once graded: each question's mark (out of 1). Null for an essay part. */
  items: { question: string; mark: number | null }[] | null;
  /** The student's marked pages for this part (the essay series page, anchored to the part). */
  pagesHref: string | null;
}

/** online = the student's own entry (no scanned paper behind it) */
export interface MockLeaderboardRow { rank: number; name: string; mcq: number; essay: number; total: number; online: boolean }

/** Staff view: a leaderboard row plus the student ID it is matched on. */
export interface MockAdminLeaderboardRow extends MockLeaderboardRow {
  studentId: string | null;
  userId: number;
  /** Written part: every essay they sit is graded / a script waits to be marked / some graded or sent back but
   *  not all / nothing handed in. See lib/mocks/written-status.ts. */
  written: 'marked' | 'pending' | 'incomplete' | 'none';
  /** What this student's written part is out of (an elective Pre-Mock sitter writes only their subjects' essays). */
  writtenMax: number;
}
export interface MockAdminLeaderboard {
  id: number;
  slug: string;
  bucket: string;
  title: string;
  examCode: string | null;
  isPreMock: boolean;
  outOf: number;
  notRanked: number;
  mcqMax: number;
  /** Highest written maximum any ranked student has; 0 when no essay series is linked. */
  writtenMax: number;
  resultsPublishedAt: number | null;
  /** The linked Part 2 essay series (null = written marks are not counted in the total). */
  essay: { id: number; title: string; publishedAt: number | null; submitted: number; graded: number; rejected: number } | null;
  rows: MockAdminLeaderboardRow[];
}

export type MockResult =
  | { phase: 'locked'; title: string }
  | { phase: 'provisional'; title: string; examCode: string | null; mcq: MockMcqSummary; solutionUrl: string | null; solutionsHref: string | null; reviewHref: string }
  | {
      phase: 'official';
      title: string;
      examCode: string | null;
      mcq: MockMcqSummary | null;
      essays: MockEssayLine[] | null;
      essayTotal: number | null;
      essayMax: number;
      /** The score shown is an unranked practice try (MCQs only). */
      practice: boolean;
      combined: number | null;
      maxTotal: number;
      me: { rank: number; percentile: number; outOf: number; online: boolean } | null;
      /** 'rejected' = paper rejected on review: results shown, no rank */
      omrStatus: string | null;
      hasOmrImage: boolean;
      leaderboard: MockLeaderboardRow[];
      missed: SectionMissed[] | null;
      solutionUrl: string | null;
      solutionsHref: string | null;
      reviewHref: string;
    };

export interface MockAdminEntry {
  id: number;
  slug: string;
  bucket: string;
  title: string;
  status: string;
  examCode: string | null;
  mockBatch: string | null;
  essaySeriesId: number | null;
  /** Elective-subject Pre-Mock (or titled one): listed under Pre Mocks. */
  isPreMock: boolean;
  /** The web solution sheet is loaded (mock_solutions). */
  hasSolution: boolean;
  resultsPublishedAt: number | null;
  totalQuestions: number;
  totalMarks: number;
  windows: MockWindowDTO[];
  cohortSize: number;
  attempts: { inProgress: number; submitted: number; banned: number; scanned: number };
  essay: { title: string; submitted: number; graded: number; rejected: number } | null;
}

export interface MockAdminOverview {
  mocks: MockAdminEntry[];
  /** tests that could be turned into a mock */
  candidates: Array<{ id: number; title: string; slug: string; status: string }>;
  essaySeries: Array<{ id: number; title: string }>;
}
