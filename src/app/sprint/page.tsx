'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Trophy } from 'lucide-react';
import { SUBJECT_LABELS } from '@/lib/lms/subject-constants';
import type { SprintSetListEntry } from '@/lib/sprint/types';

type PageState =
  | { kind: 'loading' }
  | { kind: 'ready'; sets: SprintSetListEntry[] }
  | { kind: 'error'; message: string };

export default function SprintHubPage() {
  const [state, setState] = useState<PageState>({ kind: 'loading' });
  const [ghost, setGhost] = useState(false); // IBA students get the Exorcise the Past card

  useEffect(() => {
    fetch('/api/journey').then(res => setGhost(res.ok)).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/sprint')
      .then(async res => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          if (!cancelled) setState({ kind: 'error', message: body.error ?? 'Could not load Sprint.' });
          return;
        }
        const body: { sets: SprintSetListEntry[] } = await res.json();
        if (!cancelled) setState({ kind: 'ready', sets: body.sets });
      })
      .catch(() => { if (!cancelled) setState({ kind: 'error', message: 'Network error — check your connection.' }); });
    return () => { cancelled = true; };
  }, []);

  const bySubject = state.kind === 'ready'
    ? state.sets.reduce<Record<string, SprintSetListEntry[]>>((acc, s) => {
        (acc[s.subject] ??= []).push(s);
        return acc;
      }, { accounting: [] }) // always present: the Accounting by topic card lives here
    : {};

  return (
    <main className="min-h-screen bg-exam-base text-exam-ink">
      <div className="border-b border-exam-border bg-exam-surface">
        <div
          className="max-w-4xl mx-auto px-4 pb-10 sm:pb-14"
          style={{ paddingTop: 'max(6rem, calc(6rem + env(safe-area-inset-top)))' }}
        >
          <p className="text-exam-gold text-xs font-bold uppercase tracking-widest mb-3">Sprint</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-exam-ink mb-2">In-Class Sprints</h1>
          <p className="text-exam-ink-muted text-base max-w-lg">
            Quick rounds with a stopwatch running — answer or skip, see the correct answer right away, then move on. Typed-answer sets can be paused and resumed. Retake any set as often as you like — your best score is kept.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14 space-y-10">
        {ghost && (
          <Link href="/journey" className="block rounded-xl border border-exam-gold/40 bg-exam-gold/10 px-5 py-4 hover:border-exam-gold transition-colors">
            <p className="text-xs font-bold uppercase tracking-widest text-exam-gold">IBA · One hour · Pausable</p>
            <p className="font-serif text-xl font-semibold text-exam-ink">Exorcise the Past</p>
            <p className="text-exam-ink-muted text-sm">The questions that keep haunting you from your last five mocks, hunted down in one pausable hour.</p>
          </Link>
        )}
        {state.kind === 'loading' && <p className="text-exam-ink-muted">Loading…</p>}
        {state.kind === 'error' && !ghost && <p className="text-red-400">{state.message}</p>}
        {Object.entries(bySubject).map(([subject, sets]) => (
          <section key={subject}>
            <h2 className="font-serif text-xl font-semibold mb-4">
              {SUBJECT_LABELS[subject as keyof typeof SUBJECT_LABELS] ?? subject}
            </h2>
            {subject === 'accounting' && <TopicPracticeCard />}
            <div className="grid sm:grid-cols-2 gap-3">
              {sets.map(s => <SetCard key={s.id} set={s} />)}
            </div>
          </section>
        ))}
        {state.kind === 'ready' && (
          <Link href="/sprint/leaderboards" className="inline-flex items-center gap-2 rounded-lg border border-exam-border px-4 py-2.5 text-sm font-semibold text-exam-ink hover:border-exam-gold/50 transition-colors">
            <Trophy className="w-4 h-4 text-exam-gold" aria-hidden /> Sprint leaderboards
          </Link>
        )}
      </div>
    </main>
  );
}

function TopicPracticeCard() {
  return (
    <Link
      href="/sprint/accounting"
      className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-exam-gold/40 bg-exam-gold/10 px-5 py-4 hover:border-exam-gold transition-colors"
    >
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-exam-gold">
          <Sparkles className="w-3.5 h-3.5" aria-label="New" /> Topic practice
        </p>
        <p className="font-serif text-xl font-semibold text-exam-ink">Accounting by topic</p>
        <p className="text-exam-ink-muted text-sm">29 topics · Dhaka University questions or the full bank · best scores saved</p>
      </div>
      <span className="text-xs font-bold uppercase tracking-wide text-exam-ink-muted whitespace-nowrap">Open →</span>
    </Link>
  );
}

function SetCard({ set }: { set: SprintSetListEntry }) {
  const done = !!set.attempt;
  const href = done && !set.inProgress ? `/sprint/${set.id}/results` : `/sprint/${set.id}${done ? '?retake=1' : ''}`;

  return (
    <Link
      href={href}
      className={[
        'rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors',
        done ? 'bg-emerald-500/10 border-emerald-600/40 hover:border-emerald-500'
             : 'bg-exam-elevated border-exam-border hover:border-exam-gold/50',
      ].join(' ')}
    >
      <div>
        <p className="font-semibold text-exam-ink">{set.title}</p>
        <p className="text-xs text-exam-ink-faint mt-0.5">{set.questionCount} questions</p>
      </div>
      <span className="text-xs font-bold uppercase tracking-wide text-exam-ink-muted whitespace-nowrap">
        {done ? `${set.attempt!.totalCorrect}/${set.attempt!.totalQuestions} · Review` : set.inProgress ? 'Resume' : 'Start'}
      </span>
    </Link>
  );
}
