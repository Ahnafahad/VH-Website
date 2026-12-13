import { describe, expect, it } from 'vitest';
import { graderRows, partRows, seriesAvg, studentRows, type AnalyticsScript, type AnalyticsSeries } from '../analytics';

const graded = (total: number, graderId = 1): AnalyticsScript => ({ status: 'graded', total, graderId });
const waiting: AnalyticsScript = { status: 'submitted', total: null, graderId: null };
const paper = (id: number, students: AnalyticsSeries['students']): AnalyticsSeries => ({
  id, title: `P${id}`, programme: 'FBS', deadline: `2026-12-0${id}T00:00:00Z`, missing: [], closed: false,
  parts: ['Essay', 'Accounting', 'Economics'].map(title => ({ title, max: 10, named: true })),
  students,
});

const history = [
  paper(1, [{ id: 1, name: 'A', scripts: [graded(5), graded(5), null] }]),
  paper(2, [
    { id: 1, name: 'A', scripts: [graded(8), graded(4), null] },
    { id: 2, name: 'B', scripts: [graded(6, 2), waiting, null] },
  ]),
];

describe('essay analytics', () => {
  it('scores only the marked parts, not the whole paper', () => {
    expect(studentRows(history, 2)).toMatchObject([
      { name: 'A', pct: 60, change: 10 },
      { name: 'B', pct: 60, change: null },
    ]);
    expect(seriesAvg(history[1])).toBe(60);
  });

  it('lists parts weakest first with change from the previous paper', () => {
    expect(partRows(history[1], history[0])).toMatchObject([
      { title: 'Accounting', sat: 2, marked: 1, avg: 40, change: -10 },
      { title: 'Essay', sat: 2, marked: 2, avg: 70, change: 20 },
      { title: 'Economics', sat: 0, avg: null, change: null },
    ]);
  });

  it('scores a sent-back script as zero once the paper has closed', () => {
    const p = paper(3, [{ id: 1, name: 'A', scripts: [graded(8), { status: 'rejected', total: null, graderId: null }, null] }]);
    expect(seriesAvg(p)).toBe(80);
    expect(seriesAvg({ ...p, closed: true })).toBe(40);
  });

  it('compares graders against the same part', () => {
    expect(graderRows(history[1])).toEqual([{ id: 1, count: 2, gap: 5 }, { id: 2, count: 1, gap: -10 }]);
  });
});
