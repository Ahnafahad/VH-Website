'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { DIAGNOSIS_LABELS, type StudentReport, type WrittenResult } from '@/lib/mocks/student-report';
import type { ProgressSummary } from '@/lib/mocks/student-report-data';
import {
  PageHeader, FieldInput, FieldLabel, FieldSelect, GhostBtn,
  BORDER, MUTED, OK, OK_BG, RED, R_LG, R_PILL, SLATE, SURFACE, SURFACE_ALT, WARN, WARN_BG,
} from './lms-shared';

type ReportSection = StudentReport['sections'][number];
type MockSummary = StudentReport['mocks'][number];

const endpoint = '/api/admin/mocks/reports';
const number = (value: number | null) => value === null ? '—' : String(Number(value.toFixed(2)));
const percent = (ratio: number | null) => ratio === null ? '—' : `${number(ratio * 100)}%`;
const compare = (a: number | null, b: number | null) => `${number(a)} / ${number(b)}`;
const compareRate = (a: number | null, b: number | null) => `${percent(a)} / ${percent(b)}`;
/** Light tint of RED for decline chips (no shared token for it). */
const DOWN_BG = '#F6E7E6';
const thirdLabels = ['First', 'Middle', 'Last'];
const mockTitle = (mock: MockSummary) => mock.examCode ? `${mock.title} (${mock.examCode})` : mock.title;

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, cache: 'no-store' });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? `Request failed (${response.status})`);
  return body as T;
}

function ReportTable({ caption, columns, rows, highlights }: {
  caption: string;
  columns: string[];
  rows: ReactNode[][];
  highlights?: boolean[];
}) {
  return (
    <div className="mock-report-table">
      <table>
        <caption>{caption}</caption>
        <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>
          {rows.map(([label, ...cells], i) => (
            <tr key={i} className={highlights?.[i] ? 'mock-report-weak' : undefined}>
              <th scope="row">{label}</th>
              {cells.map((cell, j) => <td key={j}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrendLine({ trend }: { trend: StudentReport['totalTrend'] }) {
  return (
    <p className="mock-report-meta">
      Mean {number(trend.mean)} · Standard deviation {number(trend.standardDeviation)} · Trend {number(trend.slope)} marks per mock
    </p>
  );
}

function SectionBlock({ section, mocks }: { section: ReportSection; mocks: Map<number, MockSummary> }) {
  const title = section.mocks[0].title;
  return (
    <section className="mock-report-panel">
      <h2>{title}</h2>
      <TrendLine trend={section.trend} />
      <ReportTable
        caption="Trend · student / top five"
        columns={['Mock', 'Net', 'Tried', 'Right', 'Wrong', 'Blank', 'Accuracy', 'Pass mark']}
        rows={section.mocks.map(entry => [
          mockTitle(mocks.get(entry.mockId)!),
          compare(entry.stats.net, entry.topFive.net),
          compare(entry.stats.attempted, entry.topFive.attempted),
          compare(entry.stats.correct, entry.topFive.correct),
          compare(entry.stats.wrong, entry.topFive.wrong),
          compare(entry.stats.blank, entry.topFive.blank),
          compareRate(entry.stats.accuracy, entry.topFive.accuracy),
          entry.belowPassMark
            ? <span style={{ color: WARN }}>Below {number(entry.passMark)}</span>
            : number(entry.passMark),
        ])}
      />
      <ReportTable
        caption="Gap to the top five"
        columns={['Mock', 'From attempts', 'From accuracy', 'Total gap', 'Formula top-five net']}
        rows={section.mocks.map(entry => [
          mockTitle(mocks.get(entry.mockId)!), number(entry.gap.volumeMarks), number(entry.gap.precisionMarks),
          number(entry.gap.netGap), number(entry.gap.formulaTopNet),
        ])}
      />
      {section.tags.length > 0 && <ReportTable
        caption="Topics across mocks · weakest tags highlighted"
        columns={['Tag', 'Seen', 'Tried', 'Right', 'Wrong', 'Accuracy', 'Coverage', 'Cohort', 'Top five', 'Marks lost']}
        rows={section.tags.map(tag => [
          tag.tag, tag.seen, tag.attempted, tag.correct, tag.wrong, percent(tag.accuracy),
          percent(tag.coverage), percent(tag.cohortCoverage), percent(tag.topFiveCoverage), number(tag.marksLost),
        ])}
        highlights={section.tags.map(tag => section.weakestTags.includes(tag.tag))}
      />}
      {section.strongestTags.length > 0 && <p className="mock-report-meta">Strongest tags relative to the cohort · {section.strongestTags.join(' · ')}</p>}
      {section.mocks.map((entry, i) => {
        const mock = mocks.get(entry.mockId)!;
        return (
          <section className="mock-report-detail" key={i}>
            <h3>{mockTitle(mock)}{entry.title === title ? '' : ` · ${entry.title}`}</h3>
            {entry.diagnoses.length > 0 && (
              <ul className="mock-report-list">
                {entry.diagnoses.map(diagnosis => (
                  <li key={diagnosis.label}>
                    <strong>{DIAGNOSIS_LABELS[diagnosis.label]}</strong> · {number(diagnosis.marksAtStake)} marks at stake.
                    {' '}{diagnosis.explanation}
                  </li>
                ))}
              </ul>
            )}
            <ReportTable
              caption="Difficulty · student / top five"
              columns={['Band', 'Questions', 'Tried', 'Right', 'Wrong', 'Accuracy']}
              rows={entry.bands.map(band => [
                band.band, band.stats.questions, compare(band.stats.attempted, band.topFive.attempted),
                compare(band.stats.correct, band.topFive.correct), compare(band.stats.wrong, band.topFive.wrong),
                compareRate(band.stats.accuracy, band.topFive.accuracy),
              ])}
            />
            <ReportTable
              caption="By position in the section"
              columns={['Third', 'Questions', 'Accuracy', 'Blank']}
              rows={entry.thirds.map(third => [
                thirdLabels[third.third - 1], third.stats.questions, percent(third.stats.accuracy), third.stats.blank,
              ])}
            />
            {entry.passages.length > 0 && (
              <ReportTable
                caption="Reading comprehension"
                columns={['Passage', 'Right / total']}
                rows={entry.passages.map((passage, index) => [
                  passage.title || `Passage ${index + 1}`, compare(passage.correct, passage.total),
                ])}
              />
            )}
            <ReportTable
              caption="Marks left on the table"
              columns={['Easy marks missed', 'Hard guess penalty', 'Hard guess net']}
              rows={[[number(entry.easyMissMarks), number(entry.hardGuessPenalty), number(entry.hardGuessNet)]]}
            />
            <h4>Questions to review</h4>
            <p><strong>Easy misses</strong> · {entry.easyMissed.map(item => `Q${item.number} (${percent(item.p)} right)`).join(', ') || 'None'}</p>
            <p><strong>Common wrong options picked</strong> · {entry.trapWrong.map(item => `Q${item.number} (${item.option})`).join(', ') || 'None'}</p>
          </section>
        );
      })}
    </section>
  );
}

function Report({ report }: { report: StudentReport }) {
  const mocks = new Map(report.mocks.map(mock => [mock.id, mock]));
  return (
    <article className="mock-report-paper">
      <header className="mock-report-panel">
        <h2>{report.student.name}</h2>
        <p className="mock-report-meta">
          Student ID {report.student.studentId ?? '—'} · {report.mocks.length} {report.mocks.length === 1 ? 'mock' : 'mocks'} sat
        </p>
        <TrendLine trend={report.totalTrend} />
        <ReportTable
          caption="Total trend and rank if all easy misses were correct"
          columns={['Mock', 'Mode', 'Net', 'Rank', 'Percentile', 'Easy marks missed', 'What-if net', 'What-if rank']}
          rows={report.mocks.map(mock => [
            mockTitle(mock),
            <span key="mode" className={`mock-report-mode mock-report-${mock.mode}`}>{mock.mode}</span>,
            number(mock.net), `${mock.rank} / ${mock.cohortSize}`, `${number(mock.percentile)}%`,
            number(mock.easyMissMarks), number(mock.whatIfNet), `${mock.whatIfRank} / ${mock.cohortSize}`,
          ])}
        />
        {report.mocks.some(mock => mock.written) && (
          <ReportTable
            caption="Written part (rank above is MCQ only)"
            columns={['Mock', 'MCQ net', 'Written', 'MCQ + written', 'Written by part']}
            rows={report.mocks.map(mock => [
              mockTitle(mock), number(mock.net), writtenLabel(mock.written),
              mock.written && mock.written.status !== 'none' ? number(mock.net + mock.written.score) : '—',
              mock.written?.parts.map(part => `${part.title} ${part.score === null ? '—' : number(part.score)}/${number(part.max)}`).join(' · ') ?? '—',
            ])}
          />
        )}
      </header>
      <section className="mock-report-panel">
        <h2>Main problems</h2>
        <ul className="mock-report-list">
          {report.sections.map(section => {
            const problem = section.mainProblem;
            return (
              <li key={section.mocks[0].title}>
                <strong>{section.mocks[0].title}</strong> · {problem
                  ? `${DIAGNOSIS_LABELS[problem.label]} · ${problem.recurring ? 'Recurring' : 'Occasional'} (${problem.mocksFired}/${report.mocks.length} mocks) · ${number(problem.marksAtStake)} marks at stake`
                  : 'No diagnosis triggered'}
              </li>
            );
          })}
        </ul>
      </section>
      {report.sections.map(section => <SectionBlock key={section.mocks[0].title} section={section} mocks={mocks} />)}
      {report.actionPlan.length > 0 && (
        <section className="mock-report-panel">
          <h2>Action plan</h2>
          <ul className="mock-report-list">{report.actionPlan.map((step, i) => <li key={i}>{step}</li>)}</ul>
        </section>
      )}
    </article>
  );
}

function signed(value: number) {
  return `${value > 0 ? '+' : ''}${number(value)}`;
}

/** "FBS Pre Mock Test 02" -> "Pre MT 2", "BTH Mock 10" -> "MT 10", "Pre-Mock" -> "Pre MT 1". */
function shortLabel(title: string) {
  const n = title.match(/(\d+)\s*$/)?.[1];
  if (/pre[\s-]*mock/i.test(title)) return `Pre MT ${n ? Number(n) : 1}`;
  return n && /mock/i.test(title) ? `MT ${Number(n)}` : title;
}

/** ▲/▼ chip: colour plus arrow and sign, so the direction never rests on colour alone. */
function Delta({ value, unit = '' }: { value: number | null; unit?: string }) {
  if (value === null) return <span style={{ color: MUTED }}>—</span>;
  if (Math.abs(value) < 0.005) return <span className="mock-delta" style={{ color: MUTED }}>= 0{unit}</span>;
  const up = value > 0;
  return (
    <span className="mock-delta" style={{ color: up ? OK : RED, background: up ? OK_BG : DOWN_BG }}>
      <span aria-hidden>{up ? '▲' : '▼'}</span> {signed(value)}{unit}
    </span>
  );
}

/** Nets over the mocks sat, on one scale shared by every row so a flat line means flat. */
function Sparkline({ nets, min, max, labels }: { nets: (number | null)[]; min: number; max: number; labels: string[] }) {
  const w = 84, h = 24, pad = 3;
  const points = nets.flatMap((net, i) => net === null ? [] : [{
    x: nets.length === 1 ? w / 2 : pad + i * (w - 2 * pad) / (nets.length - 1),
    y: max === min ? h / 2 : h - pad - (net - min) / (max - min) * (h - 2 * pad), net, label: labels[i],
  }]);
  const last = points[points.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={points.map(p => `${p.label} ${number(p.net)}`).join(', ')}>
      <title>{points.map(p => `${p.label}: ${number(p.net)}`).join('\n')}</title>
      {points.length > 1 && <polyline points={points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={MUTED} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
      {last && <circle cx={last.x} cy={last.y} r={3} fill={SLATE} stroke={SURFACE} strokeWidth={1.5} />}
    </svg>
  );
}

/** Background for a score: green above that mock's class average, red below, stronger the further away. */
function heat(net: number, mean: number, sd: number) {
  if (!sd) return undefined;
  const z = Math.max(-2, Math.min(2, (net - mean) / sd));
  if (Math.abs(z) < 0.25) return undefined;
  const alpha = (Math.abs(z) / 2 * 0.32).toFixed(2);
  return z > 0 ? `rgba(47, 107, 79, ${alpha})` : `rgba(118, 15, 19, ${alpha})`;
}

type Row = ProgressSummary['rows'][number];

/** Written marks so far, flagged when not fully marked. */
function writtenLabel(written: WrittenResult | null | undefined) {
  if (!written) return '—';
  if (written.status === 'none') return 'Not submitted';
  const note = { marked: '', pending: ' (marking)', incomplete: ' (incomplete)' }[written.status];
  return `${number(written.score)}/${number(written.max)}${note}`;
}
const pct = (value: number | null) => value === null ? '—' : `${Math.round(value)}%`;

/** Click-to-sort columns: text ascending first, numbers highest first; missing values always last. */
function useSort(initial: string, valueOf: (row: Row, key: string) => string | number | null) {
  const [sort, setSort] = useState({ key: initial, desc: false });
  const sortRows = (rows: Row[]) => [...rows].sort((a, b) => {
    const [x, y] = [valueOf(a, sort.key), valueOf(b, sort.key)];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    const order = x < y ? -1 : x > y ? 1 : 0;
    return sort.desc ? -order : order;
  });
  const header = (key: string, label: string, tip: string) => (
    <th key={key} scope="col" title={tip} aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
      <button type="button" className="mock-sort" onClick={() => setSort(current =>
        ({ key, desc: current.key === key ? !current.desc : key !== 'name' }))}>
        {label}{sort.key === key ? (sort.desc ? ' ↓' : ' ↑') : ''}
      </button>
    </th>
  );
  return { sortRows, header };
}

function columnStats(values: number[]) {
  const mean = values.reduce((a, b) => a + b, 0) / (values.length || 1);
  return { mean, sd: Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length || 1)), n: values.length };
}

/** Everything about one student at a glance: every mock with its section marks, averages, trend. */
function StudentCard({ row, summary, at }: { row: Row; summary: ProgressSummary; at: { x: number; y: number } }) {
  const sat = summary.mocks.flatMap((mock, i) => row.nets[i] === null ? [] : [{
    label: shortLabel(mock.title), net: row.nets[i]!, detail: row.detail[i] ?? [], written: row.written[i],
  }]);
  const hasWritten = sat.some(mock => mock.written);
  const sections = summary.sections.filter(title => row.sections[title]);
  const weakest = [...sections].sort((a, b) => row.sections[a].percent - row.sections[b].percent)[0];
  const width = hasWritten ? 820 : 560; // estimate for keeping it on screen; the card sizes to its content
  const left = Math.max(8, Math.min(at.x, window.innerWidth - width - 8));
  const top = at.y + 300 > window.innerHeight ? Math.max(8, at.y - 300) : at.y;
  return (
    <div className="mock-card" role="tooltip" style={{ left, top }}>
      <strong className="mock-card-name">{row.name}</strong>
      <span className="mock-sid">{row.studentId ?? 'No student ID'} · {sat.length} {sat.length === 1 ? 'mock' : 'mocks'} sat</span>
      <p className="mock-card-stats">
        Avg <strong>{number(row.average)}</strong> · Best <strong>{number(row.best)}</strong> · Avg %ile <strong>{Math.round(row.percentile)}</strong>
        {' '}· Trend <Delta value={row.trend} unit="/mock" /> · Change <Delta value={row.change} />
        {hasWritten && <> · Written avg <strong>{pct(row.writtenPercent)}</strong></>}
      </p>
      <table>
        <thead>
          <tr><th>Mock</th><th>MCQ</th>{hasWritten && <th>Written</th>}{sections.map(title => <th key={title}>{title}</th>)}</tr>
        </thead>
        <tbody>
          {sat.map(mock => (
            <tr key={mock.label}>
              <th>{mock.label}</th><td><strong>{number(mock.net)}</strong></td>
              {hasWritten && <td>{writtenLabel(mock.written)}</td>}
              {sections.map(title => {
                const cell = mock.detail.find(section => section.title === title);
                const part = mock.written?.parts.find(entry => entry.title === title);
                const w = part ? ` · W ${part.score === null ? '—' : number(part.score)}/${number(part.max)}` : '';
                return <td key={title}>{cell ? `${number(cell.score)}/${number(cell.maxScore)}${w}` : '—'}</td>;
              })}
            </tr>
          ))}
          <tr className="mock-card-avg">
            <th>Average</th><td>{number(row.average)}</td>{hasWritten && <td>{pct(row.writtenPercent)}</td>}
            {sections.map(title => {
              const cell = row.sections[title];
              return <td key={title}>{pct(cell.percent)}{cell.written !== null && ` · W ${pct(cell.written)}`}</td>;
            })}
          </tr>
        </tbody>
      </table>
      <p className="mock-sid">
        {weakest && <>Weakest section: {weakest} · </>}{hasWritten && <>W = written marks · </>}Click the name for the full report
      </p>
    </div>
  );
}

function StudentCell({ row, summary, onOpen }: { row: Row; summary: ProgressSummary; onOpen: (id: number) => void }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const show = (target: Element) => {
    const box = target.getBoundingClientRect();
    setAt({ x: box.right + 12, y: box.top });
  };
  return (
    <th scope="row">
      <button type="button" className="mock-report-link" onClick={() => onOpen(row.id)}
        onMouseEnter={event => show(event.currentTarget)} onMouseLeave={() => setAt(null)}
        onFocus={event => show(event.currentTarget)} onBlur={() => setAt(null)}>
        {row.name}
      </button>
      {row.studentId && <span className="mock-sid">{row.studentId}</span>}
      {at && <StudentCard row={row} summary={summary} at={at} />}
    </th>
  );
}

function SectionTable({ summary, rows, onOpen }: { summary: ProgressSummary; rows: Row[]; onOpen: (id: number) => void }) {
  const weakest = (row: Row) => summary.sections
    .filter(title => row.sections[title])
    .sort((a, b) => row.sections[a].percent - row.sections[b].percent)[0] ?? null;
  const { sortRows, header } = useSort('name', (row, key) =>
    key === 'name' ? row.name.toLowerCase() : key === 'weakest' ? weakest(row) : row.sections[key]?.percent ?? null);
  const columns = summary.sections.map(title =>
    columnStats(summary.rows.flatMap(row => row.sections[title] ? [row.sections[title].percent] : [])));
  return (
    <section className="mock-report-panel">
      <div className="mock-kpis">
        {summary.sections.map((title, i) => (
          <div className="mock-kpi" key={title}>
            <span>{title} · class average</span>
            <strong>{Math.round(columns[i].mean)}%</strong>
            <span>{columns[i].n} students</span>
          </div>
        ))}
      </div>
      <p className="mock-report-meta">
        Each cell: the student&apos;s average % of that section&apos;s marks over the mocks they sat it in, and ▲/▼ points
        since their previous mock. Green = above the class average for that section, red = below. FBS electives not
        taken show —. &quot;written&quot; under a cell = their average % on that section&apos;s written part (marked parts only). Hover a name for every mock and section mark; click it for the full report. Click a section to sort.
      </p>
      <div className="mock-report-table">
        <table className="mock-progress mock-sections">
          <thead>
            <tr>
              {header('name', 'Student', 'Sort by name')}
              {summary.sections.map((title, i) => header(title, title, `Sort by ${title} · class average ${Math.round(columns[i].mean)}%`))}
              {header('weakest', 'Weakest', 'The section with this student\'s lowest average %')}
            </tr>
          </thead>
          <tbody>
            {sortRows(rows).map(row => (
              <tr key={row.id}>
                <StudentCell row={row} summary={summary} onOpen={onOpen} />
                {summary.sections.map((title, i) => {
                  const cell = row.sections[title];
                  if (!cell) return <td key={title} style={{ color: MUTED }}>—</td>;
                  return (
                    <td key={title} style={{ background: heat(cell.percent, columns[i].mean, columns[i].sd) }}>
                      <strong>{Math.round(cell.percent)}%</strong> {cell.change !== null && <Delta value={Math.round(cell.change)} />}
                      {cell.written !== null && <span className="mock-sid">written {pct(cell.written)}</span>}
                    </td>
                  );
                })}
                <td>{weakest(row) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

type SortKey = 'name' | 'average' | 'percentile' | 'writtenPercent' | 'trend' | 'change';
const SORTS: { key: SortKey; label: string; tip: string }[] = [
  { key: 'average', label: 'Avg', tip: 'Average MCQ net over the mocks sat' },
  { key: 'percentile', label: 'Avg %ile', tip: 'Average percentile: 100 = top of that mock. Fair across easy and hard mocks' },
  { key: 'writtenPercent', label: 'Written', tip: 'Average written % over the mocks whose written part is fully marked' },
  { key: 'trend', label: 'Trend', tip: 'Marks gained or lost per mock, across every mock sat' },
  { key: 'change', label: 'Change', tip: 'Latest mock minus the previous mock this student sat' },
];

function ProgressTable({ summary, rows, onOpen }: {
  summary: ProgressSummary;
  rows: Row[];
  onOpen: (id: number) => void;
}) {
  const { sortRows, header } = useSort('name', (row, key) =>
    key === 'name' ? row.name.toLowerCase() : row[key as Exclude<SortKey, 'name'>]);
  const labels = summary.mocks.map(mock => shortLabel(mock.title));
  const all = summary.rows;
  const columns = summary.mocks.map((_, i) => columnStats(all.flatMap(row => row.nets[i] === null ? [] : [row.nets[i]!])));
  const everyNet = all.flatMap(row => row.nets.filter((net): net is number => net !== null));
  const [min, max] = [Math.min(...everyNet), Math.max(...everyNet)];
  const improved = all.filter(row => (row.change ?? 0) > 0).length;
  const declined = all.filter(row => (row.change ?? 0) < 0).length;
  const [latest, previous] = [columns.length - 1, columns.length - 2];


  return (
    <section className="mock-report-panel">
      <div className="mock-kpis">
        <div className="mock-kpi"><span>Students</span><strong>{all.length}</strong></div>
        <div className="mock-kpi"><span>Improved since last mock</span><strong style={{ color: OK }}>▲ {improved}</strong></div>
        <div className="mock-kpi"><span>Declined since last mock</span><strong style={{ color: RED }}>▼ {declined}</strong></div>
        <div className="mock-kpi">
          <span>Class average, {labels[latest]}</span>
          <strong>{number(columns[latest]?.mean ?? null)}</strong>
          {previous >= 0 && <Delta value={columns[latest].mean - columns[previous].mean} />}
        </div>
      </div>
      <p className="mock-report-meta">
        Mock columns are MCQ net. Written = average written % over fully marked mocks (hover a name for each mock). Score cells: green = above that mock&apos;s class average, red = below.
        Hover a name for everything about that student; click it for the full report. Click a column to sort.
      </p>
      <div className="mock-report-table">
        <table className="mock-progress">
          <thead>
            <tr>
              {header('name', 'Student', 'Sort by name')}
              {summary.mocks.map((mock, i) => (
                <th key={mock.id} scope="col" title={`${mock.title} · class average ${number(columns[i].mean)} · ${columns[i].n} sat`}>{labels[i]}</th>
              ))}
              <th scope="col" title="Score on every mock sat">Progress</th>
              {SORTS.map(({ key, label, tip }) => header(key, label, tip))}
            </tr>
          </thead>
          <tbody>
            {sortRows(rows).map(row => (
              <tr key={row.id}>
                <StudentCell row={row} summary={summary} onOpen={onOpen} />
                {row.nets.map((net, i) => net === null
                  ? <td key={i} style={{ color: MUTED }}>—</td>
                  : <td key={i} style={{ background: heat(net, columns[i].mean, columns[i].sd) }}>{number(net)}</td>)}
                <td><Sparkline nets={row.nets} min={min} max={max} labels={labels} /></td>
                <td><strong>{number(row.average)}</strong> <span className="mock-sid">best {number(row.best)}</span></td>
                <td>{number(row.percentile)}</td>
                <td>{pct(row.writtenPercent)}</td>
                <td><Delta value={row.trend} unit="/mock" /></td>
                <td><Delta value={row.change} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function MockReportsClient() {
  const [bucket, setBucket] = useState('');
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [listError, setListError] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'mocks' | 'sections'>('mocks');
  const [userId, setUserId] = useState('');
  const [report, setReport] = useState<StudentReport | null>(null);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    void fetchJson<ProgressSummary>(`${endpoint}?bucket=${encodeURIComponent(bucket)}`, request.signal).then(result => {
      if (!request.signal.aborted) setSummary(result);
    }).catch(error => {
      if (!request.signal.aborted) setListError(error.message);
    });
    return () => request.abort();
  }, [bucket]);

  const programme = summary?.bucket ?? '';
  useEffect(() => {
    if (!userId || !programme) return;
    const request = new AbortController();
    void fetchJson<StudentReport>(`${endpoint}?bucket=${encodeURIComponent(programme)}&userId=${userId}`, request.signal).then(result => {
      if (!request.signal.aborted) setReport(result);
    }).catch(error => {
      if (!request.signal.aborted) setReportError(error.message);
    });
    return () => request.abort();
  }, [userId, programme]);

  const choose = (id: string) => {
    setUserId(id);
    setReport(null);
    setReportError('');
  };
  const switchProgramme = (value: string) => {
    choose('');
    setSummary(null);
    setListError('');
    setBucket(value);
  };
  const terms = query.trim().toLowerCase().split(/\s+/);
  const rows = summary?.rows.filter(row =>
    terms.every(term => `${row.name} ${row.studentId ?? ''}`.toLowerCase().includes(term)));

  return (
    <div className="mock-report">
      <style>{reportCss}</style>
      <div className="mock-report-controls">
        <PageHeader title="Mock Reports" action={<GhostBtn small disabled={!report} onClick={() => window.print()}>Print</GhostBtn>} />
        <Link href="/admin/mocks" style={{ color: MUTED, fontSize: 13 }}>Back to mocks</Link>
        <div className="mock-report-picker">
          <div>
            <FieldLabel htmlFor="report-programme">Programme</FieldLabel>
            <FieldSelect id="report-programme" value={programme} disabled={!summary?.programmes.length} onChange={event => switchProgramme(event.target.value)}>
              {!summary?.programmes.length && <option value="">{listError ? 'Unavailable' : 'Loading…'}</option>}
              {summary?.programmes.map(option => <option key={option.bucket} value={option.bucket}>{option.label}</option>)}
            </FieldSelect>
          </div>
          {!userId && (
            <div>
              <FieldLabel htmlFor="report-view">View</FieldLabel>
              <FieldSelect id="report-view" value={view} onChange={event => setView(event.target.value as 'mocks' | 'sections')}>
                <option value="mocks">By mock</option>
                <option value="sections">By section</option>
              </FieldSelect>
            </div>
          )}
          {!userId && (
            <div>
              <FieldLabel htmlFor="report-search">Search students</FieldLabel>
              <FieldInput id="report-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name or student ID" />
            </div>
          )}
        </div>
        {userId && <GhostBtn small onClick={() => choose('')}>← All students</GhostBtn>}
        {(listError || reportError) && <p role="alert" style={{ color: RED }}>{listError || reportError}</p>}
        {!summary && !listError && <p role="status">Loading students…</p>}
        {!userId && rows && !rows.length && <p role="status">No matching students.</p>}
        {userId && !report && !reportError && <p role="status">Loading report…</p>}
      </div>
      {!userId && summary && rows && rows.length > 0 && (view === 'mocks'
        ? <ProgressTable summary={summary} rows={rows} onOpen={id => choose(String(id))} />
        : <SectionTable summary={summary} rows={rows} onOpen={id => choose(String(id))} />)}
      {userId && report && <Report report={report} />}
    </div>
  );
}

const reportCss = `
  #admin-main:has(.mock-report) { min-width: 0; }
  .mock-report { max-width: 1100px; margin: 0 auto; color: ${SLATE}; font-size: 13px; }
  .mock-report-picker { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 12px; margin: 12px 0 18px; }
  .mock-report-paper { display: grid; gap: 16px; }
  .mock-report-panel { padding: 16px; border: 1px solid ${BORDER}; border-radius: ${R_LG}px; background: ${SURFACE}; min-width: 0; }
  .mock-report h2 { margin: 0 0 6px; font-size: 18px; font-weight: 700; }
  .mock-report h3 { margin: 0 0 8px; font-size: 15px; font-weight: 700; }
  .mock-report h4 { margin: 10px 0 3px; font-weight: 700; }
  .mock-report-meta { color: ${MUTED}; margin: 0 0 8px; }
  .mock-report-detail { border-top: 1px solid ${BORDER}; margin-top: 14px; padding-top: 12px; }
  .mock-report-list { margin: 4px 0; padding-left: 18px; list-style: disc; }
  .mock-report-list li + li { margin-top: 4px; }
  .mock-report-table { overflow-x: auto; margin-bottom: 10px; }
  .mock-report-table:last-child { margin-bottom: 0; }
  .mock-report table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  .mock-report caption { text-align: left; font-weight: 700; padding: 3px 0; }
  .mock-report th, .mock-report td { text-align: left; padding: 4px 6px; border-bottom: 1px solid ${BORDER}; }
  .mock-report thead { background: ${SURFACE_ALT}; color: ${MUTED}; }
  .mock-report tbody th { font-weight: 600; }
  .mock-report td { white-space: nowrap; }
  .mock-report-weak { background: ${WARN_BG}; }
  .mock-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin-bottom: 12px; }
  .mock-kpi { border: 1px solid ${BORDER}; border-radius: ${R_LG}px; padding: 10px 12px; background: ${SURFACE_ALT}; display: grid; gap: 2px; }
  .mock-kpi span { color: ${MUTED}; font-size: 12px; }
  .mock-kpi strong { font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .mock-kpi .mock-delta { justify-self: start; }
  .mock-delta { display: inline-block; border-radius: ${R_PILL}px; padding: 1px 8px; font-weight: 600; white-space: nowrap; }
  .mock-progress td { text-align: right; }
  .mock-progress td:nth-last-child(-n+5) { text-align: left; }
  .mock-sections td { text-align: left !important; }
  .mock-progress th { white-space: nowrap; }
  .mock-sort { font: inherit; color: inherit; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; }
  .mock-card { position: fixed; width: max-content; max-width: calc(100vw - 16px); z-index: 50; background: ${SURFACE}; border: 1px solid ${BORDER}; border-radius: ${R_LG}px;
    box-shadow: 0 12px 32px rgba(26, 5, 7, .18); padding: 12px 14px; pointer-events: none; text-align: left; font-weight: 400; }
  .mock-card-name { font-size: 15px; }
  .mock-card-stats { margin: 6px 0 8px; white-space: normal; }
  .mock-card table { font-size: 12px; }
  .mock-card th, .mock-card td { padding: 3px 6px; white-space: nowrap; text-align: left !important; background: none !important; }
  .mock-card-avg { border-top: 2px solid ${BORDER}; color: ${MUTED}; }
  .mock-sid { display: block; color: ${MUTED}; font-size: 11px; font-weight: 400; }
  .mock-report-link { color: inherit; font: inherit; font-weight: 600; text-align: left; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
  .mock-report-mode { display: inline-block; border-radius: ${R_PILL}px; padding: 1px 7px; text-transform: capitalize; font-weight: 600; }
  .mock-report-offline { color: ${OK}; background: ${OK_BG}; }
  .mock-report-online { color: ${SLATE}; background: ${SURFACE_ALT}; }
  @media print {
    body:has(.mock-report) :is(aside, #admin-mobile-header, #admin-bottom-bar, #admin-more-sheet, .mock-report-controls),
    body:has(.mock-report) #admin-main > div > [role="status"] { display: none !important; }
    body:has(.mock-report) #admin-main { margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
    body:has(.mock-report) #admin-main > div { padding: 0 !important; }
    .mock-report { max-width: none; font-size: 9pt; print-color-adjust: exact; }
    .mock-report-paper { display: block; }
    .mock-report-panel { margin-bottom: 10pt; padding: 8pt; }
    .mock-report h2, .mock-report h3, .mock-report h4, .mock-report caption { break-after: avoid; }
    .mock-report-table { overflow: visible; }
    .mock-report tr, .mock-report li { break-inside: avoid; }
    .mock-report th, .mock-report td { padding: 2pt 3pt; white-space: normal; }
  }
`;
