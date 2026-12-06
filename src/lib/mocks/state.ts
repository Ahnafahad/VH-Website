/**
 * Pure result-visibility rules for mock exams (no DB access — unit-testable).
 *
 *   locked      nothing to show yet
 *   provisional the student's own typed/online answers, scored — shown once every window has closed (a
 *               window staff closed early counts) AND it is 8pm Dhaka on the exam day, flagged as "not every copy has been checked yet"
 *   official    staff published the results (scanned OMR scores are in, essays marked) — or, for an FBS elective mock,
 *               8pm Dhaka on the exam day: nobody presses publish there, written marks join the total as teachers mark
 */

import type { Test, TestWindow, TestAttempt } from '@/lib/db/schema';
import { effectiveWindowState, isPracticeFinished } from '@/lib/tests/windows';

export const RESULTS_HOUR_DHAKA = 20;   // sit-in mock results go up at 8pm Dhaka on the exam day (no window may run past it)
const DHAKA_MS = 6 * 3600_000;          // UTC+6, no DST

/** 8pm Dhaka on the Dhaka calendar day of `t`. */
export function resultsTimeFor(t: number): number {
  return Math.floor((t + DHAKA_MS) / 86_400_000) * 86_400_000 + RESULTS_HOUR_DHAKA * 3600_000 - DHAKA_MS;
}

export type MockPhase = 'locked' | 'provisional' | 'official';

export function mockPhase(
  test: Pick<Test, 'resultsPublishedAt'> & { electiveCount?: number | null },
  windows: Pick<TestWindow, 'status' | 'opensAt' | 'closesAt'>[],
  attempt: Pick<TestAttempt, 'status'> | null,
  now: Date = new Date(),
): MockPhase {
  if (test.resultsPublishedAt != null) return 'official';
  if (attempt?.status !== 'submitted' || windows.length === 0) return 'locked';
  const allClosed = windows.every(w => effectiveWindowState(w as TestWindow, now) === 'closed');
  if (!allClosed) return 'locked';
  const examDay = Math.max(...windows.map(w => w.opensAt.getTime()));
  if (now.getTime() < resultsTimeFor(examDay)) return 'locked';
  return (test.electiveCount ?? 0) > 0 ? 'official' : 'provisional';
}

/**
 * Solution sheet release: same clock as mockPhase but the viewer needs no attempt (an absent student with
 * access gets the solutions too). Staff bypass this at the call site.
 */
export function solutionsOpen(
  test: Pick<Test, 'resultsPublishedAt'> & { electiveCount?: number | null },
  windows: Pick<TestWindow, 'status' | 'opensAt' | 'closesAt'>[],
  now: Date = new Date(),
): boolean {
  if (test.resultsPublishedAt != null) return true;
  if (windows.length === 0 || !windows.every(w => effectiveWindowState(w as TestWindow, now) === 'closed')) return false;
  return now.getTime() >= resultsTimeFor(Math.max(...windows.map(w => w.opensAt.getTime())));
}

export type PracticeState = 'none' | 'available' | 'active' | 'done';

/** The window a practice try borrows its duration from. */
export function practiceWindow(windows: TestWindow[]): TestWindow | null {
  return windows.find(w => w.mode === 'online' && w.durationMinutes != null) ?? null;
}

/**
 * One unranked online try at a published mock, for a student who never submitted it. `eligible` = the viewer holds
 * Mock Access themselves (or is staff): the Mock 4 trial's open access does not count. A banned student stays out.
 */
export function practiceState(
  test: Pick<Test, 'isMock' | 'resultsPublishedAt' | 'electiveCount'>,
  windows: TestWindow[],
  attempt: TestAttempt | null,
  eligible: boolean,
  now: Date = new Date(),
): PracticeState {
  if (attempt?.status === 'practice' || attempt?.status === 'practice_done') {
    return isPracticeFinished(attempt, windows.find(w => w.id === attempt.windowId), now) ? 'done' : 'active';
  }
  if (!eligible || !test.isMock || test.resultsPublishedAt == null || test.electiveCount != null) return 'none';
  if (attempt && attempt.status !== 'in_progress') return 'none';
  if (!practiceWindow(windows) || !windows.every(w => effectiveWindowState(w, now) === 'closed')) return 'none';
  return 'available';
}
