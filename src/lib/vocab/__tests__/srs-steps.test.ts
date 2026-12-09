import { describe, it, expect } from 'vitest';
import { nextSrsState, nextSrsStateWithSteps, LEARNING_STEPS_MINUTES } from '../srs/engine';

describe('nextSrsStateWithSteps (sub-day learning steps)', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  const base = { intervalDays: 1, easeFactor: 2.5, repetitions: 0, nextReviewDate: now, learningStep: null as number | null };
  const mins = (d: Date) => Math.round((d.getTime() - now.getTime()) / 60_000);

  it('exposes the 10m and 4h steps', () => {
    expect([...LEARNING_STEPS_MINUTES]).toEqual([10, 240]);
  });
  it('new card: got_it -> 10m, then 4h, then graduates to 1 day', () => {
    const s1 = nextSrsStateWithSteps(base, 'got_it', undefined, now);
    expect(s1.learningStep).toBe(0);
    expect(mins(s1.nextReviewDate)).toBe(10);
    const s2 = nextSrsStateWithSteps(s1, 'got_it', undefined, now);
    expect(s2.learningStep).toBe(1);
    expect(mins(s2.nextReviewDate)).toBe(240);
    const s3 = nextSrsStateWithSteps(s2, 'got_it', undefined, now);
    expect(s3.learningStep).toBeNull();
    expect(s3.repetitions).toBe(1);
    expect(s3.intervalDays).toBe(1);
    expect(mins(s3.nextReviewDate)).toBeGreaterThanOrEqual(23 * 60);
  });
  it('missed_it in learning resets to the first step', () => {
    const s = nextSrsStateWithSteps({ ...base, learningStep: 1 }, 'missed_it', undefined, now);
    expect(s.learningStep).toBe(0);
    expect(mins(s.nextReviewDate)).toBe(10);
  });
  it('unsure in learning repeats the current step', () => {
    const s = nextSrsStateWithSteps({ ...base, learningStep: 1 }, 'unsure', undefined, now);
    expect(s.learningStep).toBe(1);
  });
  it('a lapse on a graduated card re-enters learning at 10m', () => {
    const s = nextSrsStateWithSteps({ ...base, repetitions: 4, intervalDays: 12 }, 'missed_it', undefined, now);
    expect(s.learningStep).toBe(0);
    expect(s.repetitions).toBe(0);
    expect(mins(s.nextReviewDate)).toBe(10);
  });
  it('graduated got_it behaves like plain SM-2', () => {
    const plain = nextSrsState({ ...base, repetitions: 2, intervalDays: 3 }, 'got_it');
    const s = nextSrsStateWithSteps({ ...base, repetitions: 2, intervalDays: 3 }, 'got_it', undefined, now);
    expect(s.intervalDays).toBe(plain.intervalDays);
    expect(s.learningStep).toBeNull();
  });
});
