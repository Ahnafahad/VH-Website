import { describe, expect, it } from 'vitest';
import { mcqStats, writtenStats } from '../instructor-stats';

describe('mcqStats', () => {
  const sitters = [
    { name: 'A', taken: null, answers: new Map([['L1', 'B']]) },
    { name: 'B', taken: null, answers: new Map([['L1', 'C']]) },
    { name: 'C', taken: null, answers: new Map<string, string>() },
    { name: 'D', taken: new Set(['M']), answers: new Map<string, string>() }, // did not sit L
  ];
  it('splits right / wrong / skipped over the students who sat the section', () => {
    const s = mcqStats([{ id: 'L1', key: 'B', section: 'L' }], sitters).L1;
    expect([s.right, s.wrong, s.skipped, s.n]).toEqual([1, 1, 1, 3]);
    expect(s.topWrong).toBe('C');
    expect(s.names).toEqual({ wrong: [{ name: 'B', picked: 'C' }], skipped: ['C'] });
  });
});

describe('writtenStats', () => {
  const parts = [{ max: 10, prompt: 'essay' }, { max: 2, prompt: '', items: ['x', 'y'] }];
  const sheet = [
    { id: 'WES1', section: 'WES', kind: 'essay' },
    { id: 'WBS1', section: 'WBS', kind: 'short-answer' },
    { id: 'WBS2', section: 'WBS', kind: 'short-answer' },
  ];
  const scripts = [
    { essayIndex: 1, status: 'graded', total: 7, items: null, name: 'A' },
    { essayIndex: 1, status: 'submitted', total: null, items: null, name: 'B' },
    { essayIndex: 2, status: 'graded', total: 1.5, items: [1, 0.5], name: 'A' },
    { essayIndex: 2, status: 'graded', total: 0, items: [0, 0], name: 'B' },
    { essayIndex: 2, status: 'submitted', total: null, items: null, name: 'C' },
  ];
  it('counts graded scripts only', () => {
    const { written, essays } = writtenStats(parts, sheet, scripts);
    expect(written.WBS1).toEqual({ full: 1, half: 0, zero: 1, n: 2, names: { half: [], zero: ['B'] } });
    expect(written.WBS2).toEqual({ full: 0, half: 1, zero: 1, n: 2, names: { half: ['A'], zero: ['B'] } });
    expect(essays).toMatchObject([{ part: 1, ids: ['WES1'], submitted: 2, marked: 1, avg: 7, high: 7, low: 7 }]);
  });
  it('gives no per-question stats when the item count does not match the sheet', () => {
    expect(writtenStats(parts, sheet.slice(0, 2), scripts).written).toEqual({});
  });
});
