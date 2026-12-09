import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/db', () => ({ db: {}, vocabErrorLogs: {} }));
import { examCoreProgress } from '../exams/progress';
import { milestonesReached, examBadgeId, EXAM_BADGE_DEFS } from '../badges/exam-badges';
import { BADGE_DEFS } from '../badges/definitions';
import { promptContextLine, DEFAULT_PROMPT_CONTEXT } from '../quiz-generator';

describe('examCoreProgress', () => {
  const tree = [
    { tier: 'core', themes: [{ wordIds: [1, 2] }, { wordIds: [3] }] },
    { tier: 'core', themes: [{ wordIds: [4] }, { wordIds: [5] }, { wordIds: [] }] },
    { tier: 'advanced', themes: [{ wordIds: [6] }] },
  ];
  it('counts only fully reviewed core themes and ignores empty/advanced ones', () => {
    const p = examCoreProgress(tree, new Set([1, 2, 3, 4]));
    expect(p).toMatchObject({ total: 4, completed: 3, unlocked: true });
  });
  it('stays locked below 70%', () => {
    expect(examCoreProgress(tree, new Set([1, 2])).unlocked).toBe(false);
  });
  it('an empty exam never unlocks', () => {
    expect(examCoreProgress([], new Set()).unlocked).toBe(false);
  });
});

describe('per-exam badges', () => {
  it('reaches 25/50/75/100 thresholds', () => {
    expect(milestonesReached(0, 100)).toEqual([]);
    expect(milestonesReached(50, 100)).toEqual([25, 50]);
    expect(milestonesReached(100, 100)).toEqual([25, 50, 75, 100]);
    expect(milestonesReached(5, 0)).toEqual([]);
  });
  it('is added alongside existing badges, ids unique', () => {
    expect(BADGE_DEFS.some((b) => b.id === 'the_800_club')).toBe(true);
    expect(BADGE_DEFS.some((b) => b.id === examBadgeId('gre', 50))).toBe(true);
    expect(EXAM_BADGE_DEFS.length).toBe(20);
    expect(new Set(BADGE_DEFS.map((b) => b.id)).size).toBe(BADGE_DEFS.length);
  });
});

describe('promptContextLine', () => {
  it('falls back to the legacy copy', () => {
    expect(promptContextLine(undefined)).toBe(DEFAULT_PROMPT_CONTEXT);
    expect(promptContextLine('  ')).toBe(DEFAULT_PROMPT_CONTEXT);
  });
  it('uses the exam context when given', () => {
    expect(promptContextLine('the GRE Verbal Reasoning section')).toContain('GRE Verbal');
  });
});
