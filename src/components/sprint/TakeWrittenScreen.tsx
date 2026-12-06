'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import RichText from '@/components/workbook/RichText';
import type { SprintDraft, SprintSubmitAnswer, SprintTakingQuestion } from '@/lib/sprint/types';

interface TakeWrittenScreenProps {
  setId: number;
  title: string;
  questions: SprintTakingQuestion[];
  draft: SprintDraft | null;
}

type Entry = SprintDraft['answers'][string];
const EMPTY: Entry = { text: '', checked: false, correct: null, ms: 0 };

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hh = Math.floor(totalSeconds / 3600);
  const mm = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return hh > 0 ? `${hh}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Typed-answer Sprint: write the answer, check it against the model answer, mark yourself.
 * Progress autosaves to the server so the student can pause and resume on any device.
 */
export default function TakeWrittenScreen({ setId, title, questions, draft }: TakeWrittenScreenProps) {
  const router = useRouter();
  const [index, setIndex] = useState(() => Math.min(draft?.index ?? 0, Math.max(0, questions.length - 1)));
  const [answers, setAnswers] = useState<Record<number, Entry>>(() => {
    const init: Record<number, Entry> = {};
    for (const q of questions) init[q.id] = { ...EMPTY, ...(draft?.answers[String(q.id)] ?? {}) };
    return init;
  });
  const [elapsed, setElapsed] = useState(draft?.elapsedMs ?? 0);
  const [showGrid, setShowGrid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Latest values for the timer and for saves that fire outside React's render cycle.
  const latest = useRef({ index, answers, elapsed });
  latest.current = { index, answers, elapsed };
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const question = questions[index];
  const entry = (question && answers[question.id]) || EMPTY;
  const isLast = index === questions.length - 1;

  // Time only runs while the tab is visible; it accrues to the open question.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const { index: i, answers: a } = latest.current;
      const q = questions[i];
      setElapsed(e => e + 250);
      if (q) setAnswers(prev => ({ ...prev, [q.id]: { ...(prev[q.id] ?? EMPTY), ms: (a[q.id]?.ms ?? 0) + 250 } }));
    }, 250);
    return () => clearInterval(id);
  }, [questions]);

  const save = useCallback(async (keepalive = false) => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (!dirty.current) return;
    dirty.current = false;
    const { index: i, answers: a, elapsed: e } = latest.current;
    const byId: SprintDraft['answers'] = {};
    for (const [id, v] of Object.entries(a)) byId[id] = v;
    try {
      await fetch(`/api/sprint/${setId}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ index: i, elapsedMs: e, answers: byId }),
        keepalive,
      });
    } catch { dirty.current = true; } // retried on the next change / pause
  }, [setId]);

  // Mark changes worth saving (typing, checking, marking, moving) and save shortly after.
  function touch() {
    dirty.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void save(); }, 800);
  }

  useEffect(() => {
    const flush = () => { void save(true); };
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, [save]);

  function update(patch: Partial<Entry>) {
    if (!question) return;
    setAnswers(prev => ({ ...prev, [question.id]: { ...(prev[question.id] ?? EMPTY), ...patch } }));
    touch();
  }

  function goTo(i: number) {
    setIndex(Math.max(0, Math.min(questions.length - 1, i)));
    touch();
    window.scrollTo({ top: 0 });
  }

  async function pause() {
    dirty.current = true; // always write the exact position and time
    await save();
    router.push('/sprint');
  }

  async function finish() {
    const open = questions.filter(q => {
      const a = answers[q.id];
      return !a?.checked || a.correct === null;
    }).length;
    if (open > 0 && !window.confirm(`${open} question${open === 1 ? ' is' : 's are'} unchecked or unmarked and will count as not correct. Finish anyway?`)) return;
    setSubmitting(true);
    setError(null);
    const payload: SprintSubmitAnswer[] = questions.map(q => {
      const a = answers[q.id] ?? EMPTY;
      return { questionId: q.id, selectedKey: a.text.trim() || null, timeSpentMs: a.ms, selfCorrect: a.checked && a.correct === true };
    });
    try {
      const res = await fetch(`/api/sprint/${setId}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? 'Could not submit your attempt.');
        setSubmitting(false);
        return;
      }
      router.replace(`/sprint/${setId}/results`);
    } catch {
      setError('Network error — check your connection. Your answers are saved; try again.');
      setSubmitting(false);
    }
  }

  function next() {
    if (isLast) void finish(); else goTo(index + 1);
  }

  if (!question) {
    return (
      <div className="min-h-screen bg-exam-base text-exam-ink flex items-center justify-center px-4">
        <p className="text-exam-ink-muted">This set has no questions.</p>
      </div>
    );
  }

  const checkedCount = questions.filter(q => answers[q.id]?.checked).length;
  const marked = entry.correct !== null;

  return (
    <main className="min-h-screen bg-exam-base text-exam-ink" style={{ paddingTop: 'max(6rem, calc(6rem + env(safe-area-inset-top)))' }}>
      {/* Masthead — sticky top-24 (6rem) clears the fixed floating nav on scroll */}
      <div className="border-b border-exam-border bg-exam-surface sticky top-24 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-exam-gold text-xs font-bold uppercase tracking-widest truncate">{title}</p>
            <p className="text-exam-ink-faint text-xs mt-0.5">
              Question {index + 1} of {questions.length} · {checkedCount} checked
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-base font-bold text-exam-ink tabular-nums">{formatElapsed(elapsed)}</span>
            <button onClick={pause} className="px-3 py-1.5 rounded-lg border border-exam-border text-xs font-semibold text-exam-ink-muted hover:text-exam-ink transition-colors">
              Pause
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="text-base leading-relaxed text-exam-ink">
          <RichText content={question.stem} />
        </div>

        <textarea
          value={entry.text}
          onChange={e => update({ text: e.target.value })}
          disabled={entry.checked}
          rows={5}
          maxLength={2000}
          placeholder="Type your answer here…"
          aria-label="Your answer"
          className="w-full rounded-xl border border-exam-border bg-exam-elevated p-3 text-base leading-relaxed text-exam-ink placeholder:text-exam-ink-faint focus:outline-none focus:border-exam-gold disabled:opacity-80"
        />

        {entry.checked && (
          <div className="space-y-4">
            <div className="rounded-xl border border-exam-gold/40 bg-exam-gold/10 p-4">
              <p className="text-exam-gold text-xs font-bold uppercase tracking-widest mb-2">Model answer</p>
              <div className="text-base leading-relaxed text-exam-ink"><RichText content={question.explanation ?? ''} /></div>
            </div>
            <div>
              <p className="text-sm text-exam-ink-muted mb-2">Compare with your answer. Did you get it?</p>
              <div className="flex gap-3">
                <button
                  onClick={() => update({ correct: true })}
                  aria-pressed={entry.correct === true}
                  className={['flex-1 px-4 py-2.5 rounded-lg text-sm font-bold border transition-colors',
                    entry.correct === true ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'border-exam-border text-exam-ink-muted hover:border-emerald-500/60'].join(' ')}
                >
                  I got it
                </button>
                <button
                  onClick={() => update({ correct: false })}
                  aria-pressed={entry.correct === false}
                  className={['flex-1 px-4 py-2.5 rounded-lg text-sm font-bold border transition-colors',
                    entry.correct === false ? 'bg-red-500/20 border-red-400 text-red-400' : 'border-exam-border text-exam-ink-muted hover:border-red-400/60'].join(' ')}
                >
                  Not quite
                </button>
              </div>
            </div>
          </div>
        )}

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-exam-ink-muted hover:text-exam-ink transition-colors disabled:opacity-30"
          >
            ← Back
          </button>
          <div className="flex items-center gap-3">
            {!entry.checked && (
              <button
                onClick={() => update({ checked: true })}
                className="px-5 py-2.5 rounded-lg text-sm font-bold bg-exam-maroon-bright text-exam-ink hover:brightness-110 transition-[filter]"
              >
                Check answer
              </button>
            )}
            <button
              onClick={next}
              disabled={submitting || (entry.checked && !marked)}
              className={['px-5 py-2.5 rounded-lg text-sm font-bold transition-[filter] disabled:opacity-40',
                entry.checked ? 'bg-exam-maroon-bright text-exam-ink hover:brightness-110' : 'border border-exam-border text-exam-ink-muted hover:text-exam-ink'].join(' ')}
            >
              {submitting ? 'Submitting…' : isLast ? 'Finish' : entry.checked ? 'Next' : 'Skip'}
            </button>
          </div>
        </div>

        <div className="border-t border-exam-border pt-4 flex items-center justify-between">
          <button onClick={() => setShowGrid(s => !s)} className="text-exam-gold text-sm underline">
            {showGrid ? 'Hide questions' : 'All questions'}
          </button>
          {!isLast && (
            <button onClick={finish} disabled={submitting} className="text-exam-ink-muted text-sm underline hover:text-exam-ink">
              Finish now
            </button>
          )}
        </div>
        {showGrid && (
          <div className="grid grid-cols-8 sm:grid-cols-10 gap-2">
            {questions.map((q, i) => {
              const a = answers[q.id];
              const tone = a?.checked
                ? a.correct === true ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : a.correct === false ? 'border-red-400 bg-red-500/15 text-red-400'
                  : 'border-exam-gold bg-exam-gold/10 text-exam-gold'
                : a?.text ? 'border-exam-gold/50 text-exam-ink' : 'border-exam-border text-exam-ink-muted';
              return (
                <button
                  key={q.id}
                  onClick={() => { goTo(i); setShowGrid(false); }}
                  aria-label={`Go to question ${q.number}`}
                  className={['h-9 rounded-md border text-xs font-semibold tabular-nums', tone, i === index ? 'ring-2 ring-exam-ink' : ''].join(' ')}
                >
                  {q.number}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
