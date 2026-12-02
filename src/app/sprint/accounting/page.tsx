'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { TopicListEntry, TopicMode } from '@/lib/sprint/topics';
import { ModeToggle, pctOf, readMode } from './shared';

type PageState =
  | { kind: 'loading' }
  | { kind: 'ready'; topics: TopicListEntry[]; roundSize: number }
  | { kind: 'error'; message: string };

export default function AccountingTopicsPage() {
  const [state, setState] = useState<PageState>({ kind: 'loading' });
  const [mode, setMode] = useState<TopicMode>('du');

  useEffect(() => {
    setMode(readMode());
    let cancelled = false;
    fetch('/api/sprint/accounting')
      .then(async res => {
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) setState({ kind: 'error', message: body.error ?? 'Could not load topics.' });
        else setState({ kind: 'ready', topics: body.topics, roundSize: body.roundSize });
      })
      .catch(() => { if (!cancelled) setState({ kind: 'error', message: 'Network error — check your connection.' }); });
    return () => { cancelled = true; };
  }, []);

  function changeMode(m: TopicMode) {
    setMode(m);
    window.history.replaceState(null, '', `?mode=${m}`);
  }

  const total = state.kind === 'ready' ? state.topics.reduce((s, t) => s + t.counts[mode], 0) : 0;

  return (
    <main className="min-h-screen bg-exam-base text-exam-ink">
      <div className="border-b border-exam-border bg-exam-surface">
        <div className="max-w-5xl mx-auto px-4 pb-8" style={{ paddingTop: 'max(6rem, calc(6rem + env(safe-area-inset-top)))' }}>
          <Link href="/sprint" className="text-exam-ink-faint text-sm hover:text-exam-ink">← Sprint</Link>
          <p className="text-exam-gold text-xs font-bold uppercase tracking-widest mt-4 mb-2">Sprint · Accounting</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold mb-2">Practice by topic</h1>
          <p className="text-exam-ink-muted max-w-xl">
            Pick a topic for a round of {state.kind === 'ready' ? state.roundSize : 10} random questions. Retake as often as you like; your best score is kept for each topic and mode.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ModeToggle mode={mode} onChange={changeMode} />
            {state.kind === 'ready' && <p className="text-exam-ink-muted text-sm">{total.toLocaleString()} questions</p>}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-10">
        {state.kind === 'loading' && <p className="text-exam-ink-muted">Loading…</p>}
        {state.kind === 'error' && <p className="text-red-400">{state.message}</p>}
        {state.kind === 'ready' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.topics.map(t => {
              const n = t.counts[mode];
              const best = t.best[mode];
              const inner = (
                <>
                  <p className="text-xs text-exam-ink-faint">Topic {t.topic}</p>
                  <p className="font-semibold leading-snug min-h-[2.75rem]">{t.name}</p>
                  <div className="flex items-end justify-between gap-2">
                    <p><span className="text-2xl font-bold tabular-nums">{n}</span> <span className="text-exam-ink-faint text-sm">questions</span></p>
                    {best
                      ? <span className="text-xs font-semibold text-exam-success">Best {pctOf(best.totalCorrect, best.totalQuestions)}%</span>
                      : n > 0 && <span className="text-xs text-exam-ink-faint">Not tried</span>}
                  </div>
                </>
              );
              const cls = 'flex flex-col gap-2 rounded-xl border border-exam-border bg-exam-surface p-4';
              return n > 0
                ? <Link key={t.topic} href={`/sprint/accounting/${t.topic}?mode=${mode}`} className={`${cls} hover:border-exam-gold/60 transition-colors`}>{inner}</Link>
                : <div key={t.topic} className={`${cls} opacity-40`} aria-disabled>{inner}</div>;
            })}
          </div>
        )}
      </div>
    </main>
  );
}
