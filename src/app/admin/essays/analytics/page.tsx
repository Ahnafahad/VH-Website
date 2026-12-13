'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import {
  BG, BORDER, FieldSelect, MUTED, OK, OK_BG, PageHeader, R_LG, R_PILL, RED, SLATE, SPIN_CSS, SURFACE, SURFACE_ALT, TabBar, T_BASE, T_LG, T_SM, T_XL, T_XS, WARN, WARN_BG,
} from '@/components/admin/lms/lms-shared';
import { graderRows, partRows, seriesAvg, studentPct, studentRows, type AnalyticsSeries, type Programme } from '@/lib/essays/analytics';

interface Data {
  series: AnalyticsSeries[]; // oldest first
  graders: Record<number, string>;
  canSeeGraders: boolean;
}

const tile = { background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: R_LG, padding: 16 } as const;
const h2 = { margin: '0 0 4px', fontSize: T_LG, fontWeight: 700, color: SLATE } as const;
const hint = { margin: '0 0 12px', fontSize: T_SM, color: MUTED } as const;
const th = { padding: '7px 10px', fontSize: T_XS, fontWeight: 700, color: MUTED, textAlign: 'right', whiteSpace: 'nowrap' } as const;
const td = { padding: '7px 10px', fontSize: T_SM, color: SLATE, textAlign: 'right', borderTop: `1px solid ${BORDER}`, whiteSpace: 'nowrap' } as const;
const left = { textAlign: 'left' } as const;

/** Under 40% needs attention, 70% and up is solid. The number is always shown, so colour is never the only cue. */
const heat = (pct: number | null) => (pct === null ? {} : pct < 40 ? { background: WARN_BG, color: WARN, fontWeight: 700 } : pct >= 70 ? { background: OK_BG, color: OK } : {});
const short = (title: string) => title.replace(/\s*[·:]\s*(Written|Essays?)$/i, '');

function Change({ value }: { value: number | null }) {
  if (value === null) return <span style={{ color: MUTED }}>—</span>;
  return <span style={{ color: value > 0 ? OK : value < 0 ? WARN : MUTED, fontWeight: 700 }}>{value > 0 ? '▲ ' : value < 0 ? '▼ ' : ''}{Math.abs(value)}</span>;
}

export default function EssayAnalyticsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [programme, setProgramme] = useState<Programme>('IBA');
  const [picked, setPicked] = useState<number | null>(null);
  const [view, setView] = useState('paper');
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch('/api/admin/essays/analytics').then(async r => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(j.error ?? 'Could not load analytics'); return; }
      setData(j);
      const latest = [...(j as Data).series].reverse().find(s => seriesAvg(s) !== null);
      if (latest) setProgramme(latest.programme);
    }).catch(() => setError('Network error'));
  }, []);

  if (error) return <p style={{ color: RED, fontSize: T_SM }}>{error}</p>;
  if (!data) return <p style={{ color: MUTED, fontSize: T_SM }}>Loading…</p>;

  const history = data.series.filter(s => s.programme === programme);
  // Default: the newest paper that has marks (failing that, the newest one handed in).
  const series = history.find(s => s.id === picked) ?? [...history].reverse().find(s => seriesAvg(s) !== null) ?? history.at(-1) ?? null;
  const previous = series ? history.slice(0, history.indexOf(series)).reverse().find(s => seriesAvg(s) !== null) ?? null : null;

  return (
    <div style={{ maxWidth: 1180 }}>
      <style>{SPIN_CSS}</style>
      <Link href="/admin/essays" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: T_SM, color: MUTED, textDecoration: 'none', marginBottom: 12 }}>
        <ArrowLeft size={14} aria-hidden /> Essays
      </Link>
      <PageHeader title="Essay analytics" subtitle="What to reteach, who needs help, and who is missing. Practice workbooks and archived papers are not counted." />

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
        <div role="group" aria-label="Programme" style={{ display: 'flex', border: `1px solid ${BORDER}`, borderRadius: R_PILL, padding: 3, background: SURFACE }}>
          {(['IBA', 'FBS'] as const).map(p => (
            <button key={p} type="button" aria-pressed={programme === p} onClick={() => { setProgramme(p); setPicked(null); }}
              style={{ border: 'none', borderRadius: R_PILL, padding: '6px 18px', fontSize: T_BASE, fontWeight: 700, cursor: 'pointer', background: programme === p ? RED : 'transparent', color: programme === p ? SURFACE : MUTED }}>
              {p}
            </button>
          ))}
        </div>
        {series && (
          <div style={{ width: 320, maxWidth: '100%' }}>
            <FieldSelect aria-label="Paper" value={series.id} onChange={e => setPicked(Number(e.target.value))}>
              {[...history].reverse().map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </FieldSelect>
          </div>
        )}
        {series && <Link href={`/admin/essays/${series.id}`} style={{ fontSize: T_SM, color: RED }}>Open scripts →</Link>}
      </div>

      {!series ? (
        <p style={{ fontSize: T_SM, color: MUTED }}>No {programme} written work handed in yet.</p>
      ) : (
        <>
          <Headline series={series} previous={previous} />
          <TabBar tabs={[{ id: 'paper', label: 'This paper' }, { id: 'time', label: 'Students over time' }]} active={view} onChange={setView} />
          {view === 'paper'
            ? <Paper series={series} previous={previous} history={history} graders={data.canSeeGraders ? data.graders : null} />
            : <OverTime history={history} query={query} setQuery={setQuery} />}
        </>
      )}
    </div>
  );
}

function Headline({ series, previous }: { series: AnalyticsSeries; previous: AnalyticsSeries | null }) {
  const avg = seriesAvg(series);
  const before = previous ? seriesAvg(previous) : null;
  const scripts = series.students.flatMap(s => s.scripts).filter(s => s !== null);
  const count = (status: string) => scripts.filter(s => s.status === status).length;
  const eligible = series.students.length + series.missing.length;
  const items: [string, React.ReactNode, React.ReactNode][] = [
    ['Class average', avg === null ? '—' : `${avg}%`, previous && avg !== null && before !== null
      ? <><Change value={Math.round((avg - before) * 10) / 10} /> vs {short(previous.title)}</>
      : 'No earlier paper to compare'],
    ['Handed in', series.students.length, `of ${eligible} who can sit it`],
    ['Still to mark', count('submitted'), `${count('graded')} scripts marked`],
    ['Sent back', count('rejected'), 'waiting for a new photo'],
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 16 }}>
      {items.map(([label, value, note]) => (
        <div key={label} style={tile}>
          <div style={{ fontSize: T_XS, color: MUTED, fontWeight: 700 }}>{label}</div>
          <div style={{ fontSize: T_XL, fontWeight: 700, color: SLATE, margin: '2px 0' }}>{value}</div>
          <div style={{ fontSize: T_XS, color: MUTED }}>{note}</div>
        </div>
      ))}
    </div>
  );
}

function Paper({ series, previous, history, graders }: {
  series: AnalyticsSeries; previous: AnalyticsSeries | null; history: AnalyticsSeries[]; graders: Record<number, string> | null;
}) {
  const parts = partRows(series, previous);
  const students = studentRows(history, series.id);
  const noun = series.programme === 'FBS' ? 'Section' : 'Essay';
  const marking = graders ? graderRows(series) : [];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
      <section style={tile}>
        <h2 style={h2}>Where the class lost marks</h2>
        <p style={hint}>Weakest first. The average covers only students who answered that {noun.toLowerCase()}.</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: SURFACE_ALT }}>
              <tr>
                <th style={{ ...th, ...left }}>{noun}</th>
                <th style={{ ...th, ...left, width: '45%' }}>Average</th>
                <th style={th}>Change</th>
                <th style={th}>Answered by</th>
                <th style={th}>Under 40%</th>
              </tr>
            </thead>
            <tbody>
              {parts.map(p => (
                <tr key={p.title}>
                  <td style={{ ...td, ...left, fontWeight: 700 }}>{p.title}</td>
                  <td style={{ ...td, ...left }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 80, height: 10, borderRadius: R_PILL, background: BG }}>
                        <div style={{ width: `${p.avg ?? 0}%`, height: '100%', borderRadius: R_PILL, background: p.avg !== null && p.avg < 40 ? WARN : RED }} />
                      </div>
                      <span style={{ width: 48, textAlign: 'right', fontWeight: 700 }}>{p.avg === null ? '—' : `${p.avg}%`}</span>
                    </div>
                  </td>
                  <td style={td}><Change value={p.change} /></td>
                  <td style={td}>{p.sat}{p.marked < p.sat && <span style={{ color: MUTED }}> ({p.marked} marked)</span>}</td>
                  <td style={td}>{p.below40 || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={tile}>
        <h2 style={h2}>Who needs help</h2>
        <p style={hint}>Lowest score first. Score is marks earned out of the parts that were marked; once a paper closes, a sent-back script counts as zero. Change is in percentage points since the student&apos;s last paper.</p>
        <div style={{ overflow: 'auto', maxHeight: 520 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: SURFACE_ALT, position: 'sticky', top: 0 }}>
              <tr>
                <th style={{ ...th, ...left }}>Student</th>
                <th style={th}>Score</th>
                <th style={th}>Change</th>
                {series.parts.map(p => <th key={p.title} style={th}>{p.title}</th>)}
              </tr>
            </thead>
            <tbody>
              {students.map(st => (
                <tr key={st.id}>
                  <td style={{ ...td, ...left, fontWeight: 600 }}>{st.name}</td>
                  <td style={{ ...td, ...heat(st.pct), fontWeight: 700 }}>{st.pct === null ? '—' : `${st.pct}%`}</td>
                  <td style={td}><Change value={st.change} /></td>
                  {st.cells.map((c, i) => (
                    <td key={series.parts[i].title} style={{ ...td, ...(c?.status === 'graded' ? heat(((c.total ?? 0) / c.max) * 100) : { color: MUTED }) }}>
                      {!c ? '·' : c.status === 'graded' ? `${c.total}/${c.max}` : c.status === 'rejected' ? 'sent back' : 'to mark'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={tile}>
        <h2 style={h2}>Didn&apos;t hand in ({series.missing.length})</h2>
        <p style={{ margin: 0, fontSize: T_SM, color: SLATE, lineHeight: 1.8 }}>
          {series.missing.length ? series.missing.map(m => m.name).join(', ') : 'Everyone handed something in.'}
        </p>
      </section>

      {graders && marking.length > 1 && (
        <section style={tile}>
          <h2 style={h2}>Marking consistency</h2>
          <p style={hint}>How far each grader sits from the average of the same {noun.toLowerCase()}, in percentage points. Admins only.</p>
          {marking.map(g => (
            <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: T_SM, color: SLATE, padding: '6px 0', borderTop: `1px solid ${BORDER}` }}>
              <span>{graders[g.id] ?? '—'} <span style={{ color: MUTED }}>· {g.count} script{g.count === 1 ? '' : 's'}</span></span>
              <span style={{ fontWeight: 700 }}>
                {Math.abs(g.gap) < 5 ? 'in line' : `${Math.abs(g.gap)} ${g.gap > 0 ? 'more generous' : 'stricter'}`}
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function OverTime({ history, query, setQuery }: { history: AnalyticsSeries[]; query: string; setQuery: (q: string) => void }) {
  const papers = history.filter(s => seriesAvg(s) !== null);
  const trend = papers.map(s => ({ label: short(s.title), avg: seriesAvg(s) }));
  const students = new Map<number, { name: string; scores: Map<number, number> }>();
  for (const s of papers) {
    for (const st of s.students) {
      const pct = studentPct(s, st);
      if (pct === null) continue;
      const row = students.get(st.id) ?? { name: st.name, scores: new Map<number, number>() };
      row.scores.set(s.id, pct);
      students.set(st.id, row);
    }
  }
  const rows = [...students]
    .filter(([, r]) => r.name.toLowerCase().includes(query.toLowerCase()))
    .sort(([, a], [, b]) => a.name.localeCompare(b.name));

  if (!papers.length) return <p style={{ fontSize: T_SM, color: MUTED }}>Nothing marked yet.</p>;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
      <section style={tile}>
        <h2 style={h2}>Class average, paper by paper</h2>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={trend} margin={{ top: 22, right: 30, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke={BORDER} />
            <XAxis dataKey="label" interval={0} padding={{ left: 40, right: 40 }} tick={{ fill: MUTED, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} unit="%" tick={{ fill: MUTED, fontSize: 11 }} tickLine={false} axisLine={false} />
            <Line type="linear" dataKey="avg" stroke={RED} strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false}>
              <LabelList dataKey="avg" position="top" fontSize={11} fill={SLATE} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section style={tile}>
        <h2 style={h2}>Each student</h2>
        <p style={hint}>Newest paper first. A dot means nothing marked for that paper.</p>
        <input aria-label="Search students" placeholder="Search students" value={query} onChange={e => setQuery(e.target.value)}
          style={{ width: 260, maxWidth: '100%', border: `1px solid ${BORDER}`, borderRadius: R_LG, padding: '8px 10px', fontSize: T_BASE, marginBottom: 10 }} />
        <div style={{ overflow: 'auto', maxHeight: 560 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: SURFACE_ALT, position: 'sticky', top: 0 }}>
              <tr>
                <th style={{ ...th, ...left }}>Student</th>
                {[...papers].reverse().map(s => <th key={s.id} style={th}>{short(s.title)}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([id, r]) => (
                <tr key={id}>
                  <td style={{ ...td, ...left, fontWeight: 600 }}>{r.name}</td>
                  {[...papers].reverse().map(s => {
                    const v = r.scores.get(s.id);
                    return <td key={s.id} style={{ ...td, ...heat(v ?? null), ...(v === undefined ? { color: MUTED } : {}) }}>{v === undefined ? '·' : `${v}%`}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
