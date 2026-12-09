import { describe, it, expect } from 'vitest';
import { maxIntervalForExam } from '../srs/deadline-cap';

const now = new Date('2026-12-01T00:00:00Z');
const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000);

describe('maxIntervalForExam', () => {
  it('uses the exam date when present', () => {
    expect(maxIntervalForExam(inDays(20), inDays(90), now)).toBe(20);
  });
  it('falls back to the legacy deadline', () => {
    expect(maxIntervalForExam(null, inDays(45), now)).toBe(45);
  });
  it('has the 1-year default when neither is set', () => {
    expect(maxIntervalForExam(null, null, now)).toBe(365);
  });
  it('uses the passed-deadline grace when the exam date is past', () => {
    expect(maxIntervalForExam(inDays(-3), inDays(90), now)).toBe(180);
  });
});
