/**
 * Essay analytics maths (client-safe, pure). One rule for every percentage: marks earned as a
 * share of the maximum of the parts that were actually marked. FBS students answer only their
 * chosen subjects, so measuring against every part of the paper would understate everyone.
 */

export type Programme = 'IBA' | 'FBS';

export interface AnalyticsScript {
  status: 'submitted' | 'graded' | 'rejected';
  total: number | null;
  graderId: number | null; // null unless the viewer may see graders
}

export interface AnalyticsSeries {
  id: number;
  title: string;
  programme: Programme;
  deadline: string; // ISO
  /** Past the deadline: a sent-back script can no longer be replaced, so it scores zero (as in the mock ranking). */
  closed: boolean;
  parts: { title: string; max: number; named: boolean }[];
  /** `scripts[i]` answers `parts[i]`; null = not submitted. */
  students: { id: number; name: string; scripts: (AnalyticsScript | null)[] }[];
  missing: { id: number; name: string }[];
}

const round = (n: number) => Math.round(n * 10) / 10;
const mean = (v: number[]) => (v.length ? round(v.reduce((a, b) => a + b, 0) / v.length) : null);
const delta = (now: number | null, before: number | null) => (now === null || before === null ? null : round(now - before));

type Student = AnalyticsSeries['students'][number];

export function studentPct(series: AnalyticsSeries, student: Student): number | null {
  let got = 0;
  let max = 0;
  student.scripts.forEach((s, i) => {
    if (s?.status !== 'graded' && !(s?.status === 'rejected' && series.closed)) return;
    got += s.status === 'graded' ? s.total ?? 0 : 0;
    max += series.parts[i].max;
  });
  return max ? round((got / max) * 100) : null;
}

export const seriesAvg = (series: AnalyticsSeries) =>
  mean(series.students.map(s => studentPct(series, s)).filter((v): v is number => v !== null));

function partPcts(series: AnalyticsSeries, i: number) {
  return series.students.flatMap(st => {
    const s = st.scripts[i];
    return s?.status === 'graded' ? [((s.total ?? 0) / series.parts[i].max) * 100] : [];
  });
}

/** Parts weakest first. `change` compares with the same NAMED part of the previous paper. */
export function partRows(series: AnalyticsSeries, previous: AnalyticsSeries | null) {
  return series.parts
    .map((p, i) => {
      const j = previous && p.named ? previous.parts.findIndex(q => q.title === p.title) : -1;
      const marked = partPcts(series, i);
      const avg = mean(marked);
      return {
        title: p.title,
        max: p.max,
        sat: series.students.filter(s => s.scripts[i]).length,
        marked: marked.length,
        below40: marked.filter(v => v < 40).length,
        avg,
        change: delta(avg, j >= 0 ? mean(partPcts(previous!, j)) : null),
      };
    })
    .sort((a, b) => (a.avg ?? Infinity) - (b.avg ?? Infinity));
}

/** `series` must be one programme, oldest first. */
export function studentRows(history: AnalyticsSeries[], seriesId: number) {
  const at = history.findIndex(s => s.id === seriesId);
  const series = history[at];
  if (!series) return [];
  return series.students
    .map(st => {
      const pct = studentPct(series, st);
      let before: number | null = null;
      for (let k = at - 1; k >= 0 && before === null; k--) {
        const then = history[k].students.find(x => x.id === st.id);
        if (then) before = studentPct(history[k], then);
      }
      return {
        id: st.id,
        name: st.name,
        pct,
        change: delta(pct, before),
        cells: st.scripts.map((s, i) => (s ? { status: s.status, total: s.total, max: series.parts[i].max } : null)),
      };
    })
    .sort((a, b) => (a.pct ?? Infinity) - (b.pct ?? Infinity) || a.name.localeCompare(b.name));
}

/** How far each grader marks from the average of the same part, in percentage points. */
export function graderRows(series: AnalyticsSeries) {
  const gaps = new Map<number, number[]>();
  series.parts.forEach((p, i) => {
    const all = partPcts(series, i);
    if (!all.length) return;
    const avg = all.reduce((a, b) => a + b, 0) / all.length;
    for (const st of series.students) {
      const s = st.scripts[i];
      if (s?.status !== 'graded' || s.graderId === null) continue;
      gaps.set(s.graderId, [...(gaps.get(s.graderId) ?? []), ((s.total ?? 0) / p.max) * 100 - avg]);
    }
  });
  return [...gaps].map(([id, v]) => ({ id, count: v.length, gap: mean(v)! })).sort((a, b) => b.count - a.count);
}
