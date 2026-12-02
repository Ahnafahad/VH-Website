'use client';

import type { TopicMode } from '@/lib/sprint/topics';

export const MODE_LABEL: Record<TopicMode, string> = { du: 'Dhaka University only', all: 'All questions' };

export const pctOf = (c: number, t: number) => (t ? Math.round((c / t) * 100) : 0);

export function formatTime(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Mode lives in ?mode= so back/forward and shared links keep it. */
export function readMode(): TopicMode {
  return new URLSearchParams(window.location.search).get('mode') === 'all' ? 'all' : 'du';
}

export function ModeToggle({ mode, onChange, labels = MODE_LABEL }: {
  mode: TopicMode; onChange: (m: TopicMode) => void; labels?: Record<TopicMode, string>;
}) {
  return (
    <div role="radiogroup" aria-label="Question set" className="inline-flex rounded-xl border border-exam-border bg-exam-surface p-1">
      {(['du', 'all'] as const).map(m => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
          className={[
            'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            mode === m ? 'bg-exam-gold text-exam-base' : 'text-exam-ink-muted hover:text-exam-ink',
          ].join(' ')}
        >
          {labels[m]}
        </button>
      ))}
    </div>
  );
}

export const TH = 'text-left text-exam-ink-faint font-semibold text-xs uppercase tracking-wider px-3 py-2 border-b border-exam-border';
export const TD = 'px-3 py-2.5 border-b border-exam-border tabular-nums';
