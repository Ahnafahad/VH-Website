'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { OverallLeaderboardRow, TopicMode } from '@/lib/sprint/topics';
import { ModeToggle, TD, TH, readMode } from '../accounting/shared';

const LABELS: Record<TopicMode, string> = { du: 'DU only', all: 'All questions' };

export default function SprintLeaderboardsPage() {
  const [mode, setMode] = useState<TopicMode | null>(null);
  const [data, setData] = useState<{ rows: OverallLeaderboardRow[]; topicCount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setMode(readMode()); }, []);

  useEffect(() => {
    if (!mode) return;
    let cancelled = false;
    setData(null);
    setError(null);
    fetch(`/api/sprint/accounting/leaderboard?mode=${mode}`)
      .then(async res => {
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) setError(body.error ?? 'Could not load the leaderboard.');
        else setData(body);
      })
      .catch(() => { if (!cancelled) setError('Network error — check your connection.'); });
    return () => { cancelled = true; };
  }, [mode]);

  function changeMode(m: TopicMode) {
    setMode(m);
    window.history.replaceState(null, '', `?mode=${m}`);
  }

  return (
    <main className="min-h-screen bg-exam-base text-exam-ink">
      <div className="border-b border-exam-border bg-exam-surface">
        <div className="max-w-4xl mx-auto px-4 pb-8" style={{ paddingTop: 'max(6rem, calc(6rem + env(safe-area-inset-top)))' }}>
          <Link href="/sprint" className="text-exam-ink-faint text-sm hover:text-exam-ink">← Sprint</Link>
          <p className="text-exam-gold text-xs font-bold uppercase tracking-widest mt-4 mb-2">Sprint · Accounting</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold mb-2">Leaderboards</h1>
          <p className="text-exam-ink-muted max-w-xl text-sm">
            Ranked by your best score on every topic added together, so practising more topics moves you up. Each mode has its own board.
          </p>
          <div className="mt-6"><ModeToggle mode={mode ?? 'du'} onChange={changeMode} labels={LABELS} /></div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10">
        {error && <p className="text-red-400">{error}</p>}
        {!error && !data && <p className="text-exam-ink-muted">Loading…</p>}
        {data && data.rows.length === 0 && <p className="text-exam-ink-muted">Nobody has finished a round in this mode yet.</p>}
        {data && data.rows.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-exam-border bg-exam-surface">
            <table className="w-full text-sm">
              <thead><tr>
                <th className={TH}>#</th><th className={TH}>Student</th><th className={TH}>Topics done</th>
                <th className={TH}>Avg best</th><th className={TH}>First attempt (avg)</th><th className={TH}>Attempts</th>
              </tr></thead>
              <tbody>
                {data.rows.map(r => (
                  <tr key={r.userId} className={r.isMe ? 'bg-exam-maroon/15' : ''}>
                    <td className={TD}>{r.rank}</td>
                    <td className={TD}>{r.name}{r.isMe ? ' (you)' : ''}</td>
                    <td className={TD}>{r.topicsDone} / {data.topicCount}</td>
                    <td className={TD}>{r.avgBestPct}%</td>
                    <td className={TD}>{r.avgFirstPct}%</td>
                    <td className={TD}>{r.attempts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
