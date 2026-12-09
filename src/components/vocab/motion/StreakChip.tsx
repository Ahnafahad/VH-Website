'use client';

import { useEffect, useRef } from 'react';
import RollingNumber from './RollingNumber';
import { useLxReducedMotion } from '@/lib/vocab/motion';

type Props = {
  /** Answers in a row right now. 0 after a miss. */
  count: number;
  /** Burst cadence: a ring ping (and bonus label) every `every` in a row. */
  every?: number;
  /** e.g. "Combo +3". Omit for no label (study quizzes). */
  bonusLabel?: string;
  /** Gold ring + label (games with a real bonus). Neutral otherwise. */
  gold?: boolean;
  /** Hide the chip until this many in a row (study quiz chip shows from 3). */
  minShow?: number;
  /** "times" → "×5"; "inarow" → "5 in a row". */
  format?: 'times' | 'inarow';
  /** Show progress pips toward the next burst. */
  pips?: boolean;
  className?: string;
};

/**
 * Game C1 / Game C2: streak tick and combo burst (spec S7 / S7b).
 * Tick: number rolls up, chip pops 1 → 1.12 → 1. Burst (every Nth): ring pings out 480ms + bonus label rises.
 * Miss: resets quietly (fade to muted). Reduced motion: values and labels change with no movement.
 */
export default function StreakChip({ count, every = 5, bonusLabel, gold = false, minShow = 0, format = 'times', pips = false, className = '' }: Props) {
  const reduced = useLxReducedMotion();
  const chipRef = useRef<HTMLSpanElement>(null);
  const prev = useRef(count);

  useEffect(() => {
    const up = count > prev.current;
    prev.current = count;
    if (!up || reduced || !chipRef.current?.animate) return;
    chipRef.current.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.45 }, { transform: 'scale(1)' }],
      { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' },
    );
  }, [count, reduced]);

  if (count < minShow) return null;

  const burst = count > 0 && count % every === 0;
  const filled = count === 0 ? 0 : ((count - 1) % every) + 1;
  const accent = gold ? 'var(--color-lx-accent-gold)' : 'var(--color-lx-text-primary)';

  return (
    <span className={`inline-flex flex-col items-center gap-2 ${minShow > 0 ? 'lx-anim-rise-in' : ''} ${className}`}>
      <span
        ref={chipRef}
        className="relative inline-flex items-center gap-0.5 rounded-full px-3 h-8 text-sm font-semibold tabular-nums"
        style={{
          background: 'var(--color-lx-elevated)',
          border: '1px solid var(--color-lx-border)',
          color: 'var(--color-lx-text-primary)',
          opacity: count === 0 ? 0.6 : 1,
          transition: 'opacity var(--lx-dur-quick) var(--lx-ease-out)',
        }}
      >
        {format === 'times' ? <>×<RollingNumber value={count} /></> : <><RollingNumber value={count} />&nbsp;in a row</>}
        {burst && <span key={`ring-${count}`} className="lx-ring" style={{ color: accent }} aria-hidden="true" />}
        {burst && bonusLabel && (
          <span key={`bonus-${count}`} aria-hidden="true" className={reduced ? 'lx-float-static' : 'lx-float'} style={{ color: accent, top: -10 }}>
            {bonusLabel}
          </span>
        )}
      </span>
      {pips && (
        <span className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: every }, (_, i) => (
            <span
              key={i < filled && i === filled - 1 ? `p${i}-${count}` : `p${i}`}
              className={`block w-2.5 h-2.5 rounded-full ${i < filled && i === filled - 1 ? 'lx-anim-pop-in' : ''}`}
              style={{
                background: i < filled ? 'var(--color-lx-text-primary)' : 'transparent',
                border: `1.5px solid ${i < filled ? 'var(--color-lx-text-primary)' : 'var(--color-lx-border)'}`,
              }}
            />
          ))}
        </span>
      )}
      <span className="sr-only" aria-live="polite">{burst ? `${count} in a row${bonusLabel ? `, ${bonusLabel}` : ''}` : ''}</span>
    </span>
  );
}
