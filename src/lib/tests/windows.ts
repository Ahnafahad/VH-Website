/**
 * Window state + attempt deadline helpers for the online tests module.
 */

import type { TestWindow, TestAttempt, Test } from '@/lib/db/schema';

export type EffectiveWindowState = 'upcoming' | 'open' | 'closed';

/**
 * 'closed' status always wins; 'open' forces open until closesAt;
 * 'scheduled' follows opensAt/closesAt automatically.
 */
export function effectiveWindowState(w: TestWindow, now: Date = new Date()): EffectiveWindowState {
  if (w.status === 'closed') return 'closed';
  if (now > w.closesAt) return 'closed';
  if (w.status === 'open') return 'open';
  return now >= w.opensAt ? 'open' : 'upcoming';
}

/** Unranked practice tries at a published mock: 'practice' while it runs, 'practice_done' once handed in. */
export const PRACTICE_STATUSES = ['practice', 'practice_done'];
export function isPracticeStatus(status: string): boolean {
  return PRACTICE_STATUSES.includes(status);
}

/** Handed in, or its time ran out (the closed tab never came back to hand in). */
export function isPracticeFinished(attempt: TestAttempt, window: TestWindow | undefined, now: Date = new Date()): boolean {
  if (attempt.status === 'practice_done') return true;
  return attempt.status === 'practice' && !!window && attemptDeadline(attempt, window) <= now;
}

/**
 * Hard deadline for an in-progress attempt.
 * Online: startedAt + durationMinutes, capped at the window close.
 * Offline: the window close itself (the window IS the entry slot).
 * Practice runs after the window closed, so only the duration applies.
 */
export function attemptDeadline(attempt: TestAttempt, window: TestWindow): Date {
  if (attempt.mode === 'online' && window.durationMinutes != null) {
    const byDuration = new Date(attempt.startedAt.getTime() + window.durationMinutes * 60_000);
    if (isPracticeStatus(attempt.status)) return byDuration;
    return byDuration < window.closesAt ? byDuration : window.closesAt;
  }
  return window.closesAt;
}

/** Results (the student's answers against the keys) are visible once force-published, or once every
 * window has closed. For a mock this is the MCQ review; the combined rank waits for publishing. */
export function resultsVisible(test: Test, windows: TestWindow[], now: Date = new Date()): boolean {
  if (test.resultsPublishedAt != null) return true;
  if (windows.length === 0) return false;
  return windows.every(w => effectiveWindowState(w, now) === 'closed');
}
