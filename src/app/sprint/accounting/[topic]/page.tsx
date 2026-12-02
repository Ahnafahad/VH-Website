'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import RichText from '@/components/workbook/RichText';
import SprintOptionCard from '@/components/sprint/SprintOptionCard';
import TakeSprintScreen from '@/components/sprint/TakeSprintScreen';
import type { SprintSubmitAnswer, SprintTakingQuestion } from '@/lib/sprint/types';
import type { TopicLeaderboardRow, TopicMode, TopicScore, TopicSubmitResult } from '@/lib/sprint/topics';
import { MODE_LABEL, TD, TH, formatTime, pctOf, readMode } from '../shared';

interface Round { name: string; mode: TopicMode; questions: SprintTakingQuestion[] }

type PageState =
  | { kind: 'loading' }
  | { kind: 'taking'; round: Round; key: number }
  | { kind: 'done'; round: Round; result: TopicSubmitResult; answers: SprintSubmitAnswer[] }
  | { kind: 'error'; message: string };

export default function AccountingTopicRoundPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = use(params);
  const [state, setState] = useState<PageState>({ kind: 'loading' });

  // Each call draws a fresh random round (also used by "Try again").
  const start = useCallback(() => {
    setState({ kind: 'loading' });
    fetch(`/api/sprint/accounting/${topic}?mode=${readMode()}`)
      .then(async res => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) return setState({ kind: 'error', message: body.error ?? 'Could not load this topic.' });
        setState({ kind: 'taking', round: body, key: Date.now() });
      })
      .catch(() => setState({ kind: 'error', message: 'Network error — check your connection.' }));
  }, [topic]);

  useEffect(() => { start(); }, [start]);

  if (state.kind === 'loading') return <Centered><p className="text-exam-ink-muted">Loading…</p></Centered>;
  if (state.kind === 'error') {
    return <Centered>
      <p className="text-red-400 mb-4">{state.message}</p>
      <Link href="/sprint/accounting" className="text-exam-gold text-sm underline">All topics</Link>
    </Centered>;
  }

  if (state.kind === 'taking') {
    const { round } = state;
    return (
      <TakeSprintScreen
        key={state.key}
        setId={0}
        title={`${round.name} · ${round.mode === 'du' ? 'DU only' : 'All questions'}`}
        questions={round.questions}
        onFinish={async answers => {
          const res = await fetch(`/api/sprint/accounting/${topic}/attempts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: round.mode, answers }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(body.error ?? 'Could not submit your attempt.');
          setState({ kind: 'done', round, result: body, answers });
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return <ResultView topic={topic} round={state.round} result={state.result} answers={state.answers} onRetry={start} />;
}

function ResultView({ topic, round, result, answers, onRetry }: {
  topic: string; round: Round; result: TopicSubmitResult; answers: SprintSubmitAnswer[]; onRetry: () => void;
}) {
  const [board, setBoard] = useState<TopicLeaderboardRow[] | null>(null);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    fetch(`/api/sprint/accounting/${topic}/leaderboard?mode=${round.mode}`)
      .then(res => (res.ok ? res.json() : { rows: [] }))
      .then(body => setBoard(body.rows))
      .catch(() => setBoard([]));
  }, [topic, round.mode]);

  const picked = new Map(answers.map(a => [a.questionId, a.selectedKey]));

  return (
    <main className="min-h-screen bg-exam-base text-exam-ink">
      <div className="border-b border-exam-border bg-exam-surface">
        <div className="max-w-3xl mx-auto px-4 pb-8" style={{ paddingTop: 'max(6rem, calc(6rem + env(safe-area-inset-top)))' }}>
          <p className="text-exam-gold text-xs font-bold uppercase tracking-widest mb-2">Round finished</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">{round.name}</h1>
          <p className="text-exam-ink-muted text-sm mt-1">{MODE_LABEL[round.mode]} · attempt #{result.attemptNumber}</p>

          <div className="grid gap-3 sm:grid-cols-3 mt-6">
            <ScoreTile label="This attempt" score={result} />
            <ScoreTile label={result.isBest && result.attemptNumber > 1 ? 'Your best · new' : 'Your best'} score={result.best} highlight />
            <ScoreTile label="First attempt" score={result.first} />
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button onClick={onRetry} className="px-5 py-2.5 rounded-lg text-sm font-bold bg-exam-maroon-bright text-exam-ink hover:brightness-110 transition-[filter]">
              Try again
            </button>
            <button onClick={() => setShowReview(v => !v)} className="px-4 py-2.5 rounded-lg text-sm font-semibold border border-exam-border hover:border-exam-gold/50">
              {showReview ? 'Hide answers' : 'Review answers'}
            </button>
            <Link href={`/sprint/accounting?mode=${round.mode}`} className="text-exam-gold text-sm underline">All topics</Link>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        {showReview && (
          <section className="space-y-6">
            {round.questions.map(q => {
              const sel = picked.get(q.id) ?? null;
              return (
                <div key={q.id} className="rounded-xl border border-exam-border bg-exam-surface p-4 space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-exam-gold text-xs font-bold uppercase tracking-widest">Question {q.number}</p>
                    <p className={['text-xs font-bold uppercase tracking-wide',
                      sel === null ? 'text-exam-ink-faint' : sel === q.correctKey ? 'text-emerald-500' : 'text-red-400'].join(' ')}>
                      {sel === null ? 'Skipped' : sel === q.correctKey ? 'Correct' : 'Wrong'}
                    </p>
                  </div>
                  <div className="text-base leading-relaxed"><RichText content={q.stem} /></div>
                  <div className="space-y-3">
                    {q.options.map(o => (
                      <SprintOptionCard key={o.key} optionKey={o.key} text={o.text} selected={sel === o.key}
                        revealed isCorrectKey={o.key === q.correctKey} onSelect={() => {}} />
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <section>
          <h2 className="font-serif text-xl font-semibold mb-3">Topic leaderboard · {MODE_LABEL[round.mode]}</h2>
          {board === null ? <p className="text-exam-ink-muted">Loading…</p> : (
            <div className="overflow-x-auto rounded-xl border border-exam-border bg-exam-surface">
              <table className="w-full text-sm">
                <thead><tr>
                  <th className={TH}>#</th><th className={TH}>Student</th><th className={TH}>Best</th>
                  <th className={TH}>Time</th><th className={TH}>First attempt</th><th className={TH}>Attempts</th>
                </tr></thead>
                <tbody>
                  {board.map(r => (
                    <tr key={r.userId} className={r.isMe ? 'bg-exam-maroon/15' : ''}>
                      <td className={TD}>{r.rank}</td>
                      <td className={TD}>{r.name}{r.isMe ? ' (you)' : ''}</td>
                      <td className={TD}>{pctOf(r.best.totalCorrect, r.best.totalQuestions)}%</td>
                      <td className={TD}>{formatTime(r.best.totalTimeMs)}</td>
                      <td className={TD}>{pctOf(r.first.totalCorrect, r.first.totalQuestions)}%</td>
                      <td className={TD}>{r.attempts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Link href="/sprint/leaderboards" className="inline-block mt-4 text-exam-gold text-sm underline">Overall Sprint leaderboards</Link>
        </section>
      </div>
    </main>
  );
}

function ScoreTile({ label, score, highlight }: { label: string; score: TopicScore; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'border-exam-success/60 bg-exam-success/10' : 'border-exam-border bg-exam-elevated'}`}>
      <p className="text-xs uppercase tracking-wider text-exam-ink-faint">{label}</p>
      <p className={`text-2xl font-bold tabular-nums ${highlight ? 'text-exam-success' : ''}`}>
        {score.totalCorrect}/{score.totalQuestions} · {pctOf(score.totalCorrect, score.totalQuestions)}%
      </p>
      <p className="text-sm text-exam-ink-muted tabular-nums">{formatTime(score.totalTimeMs)}</p>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-exam-base text-exam-ink flex items-center justify-center px-4">
      <div className="text-center max-w-sm">{children}</div>
    </div>
  );
}
