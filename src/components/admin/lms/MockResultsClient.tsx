'use client';

/**
 * /admin/mocks/[id] — one mock's combined results: MCQ + written (essay series) per student,
 * ranked the same way students see it. Says plainly when written marks are missing from the
 * totals (no series linked, scripts still to mark) and links to where to fix that.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Download, Trophy } from 'lucide-react';
import type { MockAdminLeaderboard, MockAdminLeaderboardRow } from '@/lib/mocks/types';
import {
  SPIN_CSS, EmptyState, GhostBtn, fmtDhaka,
  BORDER, BORDER_FIELD, FONT_HEADING, INFO, INFO_BG, MUTED, OK, OK_BG, R_LG, R_MD, R_PILL, R_SM,
  RED, SLATE, SURFACE, SURFACE_ALT, T_BASE, T_SM, T_XL, T_XS, WARN, WARN_BG,
} from './lms-shared';
import RelatedLinks from './RelatedLinks';

const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));
const median = (xs: number[]) => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const WRITTEN_LABEL: Record<MockAdminLeaderboardRow['written'], [string, string, string]> = {
  marked:  ['Marked', OK, OK_BG],
  pending: ['To mark', WARN, WARN_BG],
  incomplete: ['Incomplete', WARN, SURFACE_ALT],
  none:    ['Not handed in', MUTED, SURFACE_ALT],
};

type Filter = 'all' | 'pending' | 'incomplete' | 'none';

function Callout({ tone, children }: { tone: 'warn' | 'info'; children: React.ReactNode }) {
  const [fg, bg] = tone === 'warn' ? [WARN, WARN_BG] : [INFO, INFO_BG];
  return (
    <div role="status" style={{ padding: '10px 14px', borderRadius: R_MD, background: bg, color: fg, fontSize: T_SM, lineHeight: 1.5, border: `1px solid ${fg}33` }}>
      {children}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ flex: '1 1 120px', padding: '12px 16px', borderRight: `1px solid ${BORDER}` }}>
      <div style={{ fontSize: T_XL, fontWeight: 700, color: SLATE, fontVariantNumeric: 'tabular-nums', fontFamily: FONT_HEADING }}>{value}</div>
      <div style={{ fontSize: T_XS, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2 }}>{label}</div>
    </div>
  );
}

function downloadCsv(board: MockAdminLeaderboard) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['Rank', 'Name', 'Student ID', `MCQ (/${board.mcqMax})`, 'Written', 'Written out of', 'Written status', 'Total', 'Total out of', 'Source'];
  const lines = board.rows.map(r => [
    r.rank, r.name, r.studentId ?? '', num(r.mcq), num(r.essay), num(r.writtenMax), WRITTEN_LABEL[r.written][0],
    num(r.total), num(board.mcqMax + r.writtenMax), r.online ? 'Online' : 'Paper',
  ]);
  const csv = [head, ...lines].map(l => l.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${board.title.replace(/[^\w-]+/g, '-')}-results.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function MockResultsClient({ id }: { id: number }) {
  const [board, setBoard] = useState<MockAdminLeaderboard | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/mocks/${id}/leaderboard`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
      setBoard(body as MockAdminLeaderboard);
      setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load results'); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (board?.rows ?? []).filter(r =>
      (filter === 'all' || r.written === filter)
      && (!q || r.name.toLowerCase().includes(q) || (r.studentId ?? '').toLowerCase().includes(q)));
  }, [board, query, filter]);

  if (error) {
    return (
      <div style={{ maxWidth: 1100 }}>
        <p style={{ color: RED, fontSize: T_BASE }}>{error}</p>
        <Link href="/admin/mocks" style={{ color: RED, fontSize: T_SM }}>Back to all mocks</Link>
      </div>
    );
  }
  if (!board) return <p style={{ fontSize: T_SM, color: MUTED }}>Loading results…</p>;

  const totals = board.rows.map(r => r.total);
  const maxTotal = board.mcqMax + board.writtenMax;
  const avg = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : 0;
  const essay = board.essay;
  const toMark = essay?.submitted ?? 0;
  const published = board.resultsPublishedAt != null;
  const link: React.CSSProperties = { color: INFO, textDecoration: 'none' };
  const th: React.CSSProperties = {
    textAlign: 'left', padding: '8px 10px', borderBottom: `1px solid ${BORDER}`, fontSize: T_XS, fontWeight: 700,
    color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', background: SURFACE_ALT,
  };
  const td: React.CSSProperties = {
    padding: '9px 10px', borderBottom: `1px solid ${BORDER}`, fontSize: T_SM, color: SLATE,
    fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
  };
  const thn: React.CSSProperties = { ...th, textAlign: 'right' };
  const tdn: React.CSSProperties = { ...td, textAlign: 'right' };

  return (
    <div style={{ maxWidth: 1100 }}>
      <style>{SPIN_CSS}</style>
      <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', fontSize: T_SM, color: MUTED, marginBottom: 8 }}>
        <Link href={`/admin/mocks#mock-${board.id}`} style={link}>Mocks</Link>
        <ChevronRight size={12} aria-hidden />
        <span aria-current="page" style={{ color: SLATE }}>{board.title}</span>
      </nav>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: T_XL, fontWeight: 700, fontFamily: FONT_HEADING, color: SLATE, letterSpacing: '-0.02em' }}>
            {board.title}: results &amp; ranking
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: T_SM, color: MUTED }}>
            {board.isPreMock ? 'Pre-Mock · ' : ''}MCQ out of {num(board.mcqMax)}
            {essay ? ` + written out of ${board.rows.some(r => r.writtenMax !== board.writtenMax) ? 'up to ' : ''}${num(board.writtenMax)}` : ''}
            {' '}= total out of {num(maxTotal)}
            {board.examCode ? ` · exam code ${board.examCode}` : ''}
          </p>
        </div>
        <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: R_PILL, fontSize: T_XS, fontWeight: 700, background: published ? OK_BG : WARN_BG, color: published ? OK : WARN }}>
          {published ? `Published to students ${fmtDhaka(board.resultsPublishedAt!, { dateStyle: 'medium' })}` : 'Not published to students'}
        </span>
      </div>

      <RelatedLinks label="This mock" links={[
        essay && toMark > 0 && { href: `/admin/essays/${essay.id}/mark`, label: 'Mark written scripts', hint: `${toMark} waiting`, primary: true },
        essay && { href: `/admin/essays/${essay.id}`, label: 'Written scripts & marks' },
        { href: `/admin/tests/${board.id}`, label: 'Test console', primary: !(essay && toMark > 0) },
        { href: `/mocks/${board.slug}/results`, label: "Student's view" },
      ]} />

      <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
        {!essay && (
          <Callout tone="warn">
            <strong>Written marks are not in these totals.</strong> No essay series is linked to this mock, so the ranking is MCQ only.
            Link the essay series under &ldquo;Essay series (Part 2)&rdquo; on the{' '}
            <Link href="/admin/mocks" style={{ color: WARN, fontWeight: 700 }}>Mocks page</Link>, then come back.
          </Callout>
        )}
        {essay && toMark > 0 && (
          <Callout tone="warn">
            <strong>{toMark} written script{toMark === 1 ? ' is' : 's are'} still to mark</strong> in {essay.title}. Those students are ranked on MCQ only for now.{' '}
            <Link href={`/admin/essays/${essay.id}/mark`} style={{ color: WARN, fontWeight: 700 }}>Mark them</Link>
          </Callout>
        )}
        {essay && (
          <Callout tone="info">
            Written part: <strong>{essay.title}</strong> · {essay.graded} marked · {essay.rejected} sent back ·{' '}
            {essay.publishedAt ? `essay marks published ${fmtDhaka(essay.publishedAt, { dateStyle: 'medium' })}` : 'essay marks not published yet'}.
          </Callout>
        )}
        {!published && (
          <Callout tone="info">
            Students can&rsquo;t see this ranking yet.{' '}
            <Link href={`/admin/mocks#mock-${board.id}`} style={{ color: INFO, fontWeight: 700 }}>Publish it on the Mocks page</Link>{' '}
            when the answer keys and written marks are in.
          </Callout>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', border: `1px solid ${BORDER}`, borderRadius: R_SM, background: SURFACE, overflow: 'hidden', marginBottom: 16 }}>
        <Stat value={String(board.outOf)} label="Ranked" />
        <Stat value={totals.length ? num(Math.max(...totals)) : '–'} label={`Top (/${num(maxTotal)})`} />
        <Stat value={totals.length ? num(Math.round(avg * 100) / 100) : '–'} label="Average" />
        <Stat value={totals.length ? num(median(totals)) : '–'} label="Median" />
        {essay && <Stat value={`${essay.graded}/${essay.graded + essay.submitted}`} label="Written marked" />}
        {board.notRanked > 0 && <Stat value={String(board.notRanked)} label="Rejected, not ranked" />}
      </div>

      {board.rows.length === 0 ? (
        <EmptyState icon={Trophy} message="Nobody has a submitted result for this mock yet." />
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
            <input
              type="search" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search name or student ID…" aria-label="Search students"
              style={{ flex: '1 1 220px', minWidth: 0, padding: '7px 12px', borderRadius: R_SM, border: `1px solid ${BORDER_FIELD}`, fontSize: T_BASE, color: SLATE, background: SURFACE }}
            />
            {essay && ([['all', 'Everyone'], ['pending', 'Written to mark'], ['incomplete', 'Incomplete'], ['none', 'No written']] as [Filter, string][]).map(([f, label]) => (
              <button
                key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className="lms-btn lms-btn-ghost"
                style={{
                  padding: '6px 12px', borderRadius: R_SM, fontSize: T_SM, fontWeight: 600, cursor: 'pointer',
                  border: `1px solid ${filter === f ? RED : BORDER}`, background: filter === f ? `${RED}10` : 'transparent', color: filter === f ? RED : SLATE,
                }}
              >
                {label}
              </button>
            ))}
            <GhostBtn small onClick={() => downloadCsv(board)}><Download size={13} aria-hidden /> Download CSV</GhostBtn>
          </div>

          <div style={{ overflowX: 'auto', border: `1px solid ${BORDER}`, borderRadius: R_LG, background: SURFACE }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thn}>Rank</th>
                  <th style={th}>Name</th>
                  <th style={th}>Student ID</th>
                  <th style={thn}>MCQ</th>
                  <th style={thn}>Written</th>
                  {essay && <th style={th}>Written status</th>}
                  <th style={thn}>Total</th>
                  <th style={thn}>%</th>
                  <th style={th}>Source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => {
                  const [wl, wfg, wbg] = WRITTEN_LABEL[r.written];
                  return (
                    <tr key={r.userId}>
                      <td style={{ ...tdn, fontWeight: 700 }}>{r.rank}</td>
                      <td style={td}>{r.name}</td>
                      <td style={td}>{r.studentId ?? '–'}</td>
                      <td style={tdn}>{num(r.mcq)}</td>
                      <td style={tdn}>{essay ? <>{num(r.essay)}<span style={{ color: MUTED }}> /{num(r.writtenMax)}</span></> : '–'}</td>
                      {essay && (
                        <td style={td}>
                          <span style={{ padding: '2px 8px', borderRadius: R_PILL, fontSize: T_XS, fontWeight: 700, color: wfg, background: wbg }}>{wl}</span>
                        </td>
                      )}
                      <td style={{ ...tdn, fontWeight: 700 }}>{num(r.total)}</td>
                      <td style={tdn}>{(() => { const out = board.mcqMax + r.writtenMax; return out > 0 ? `${Math.round((r.total / out) * 1000) / 10}%` : '–'; })()}</td>
                      <td style={td}>{r.online ? 'Online' : 'Paper'}</td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: MUTED }}>No students match.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
