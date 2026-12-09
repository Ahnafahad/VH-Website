'use client';

import { useEffect, useState } from 'react';
import { useLxReducedMotion } from '@/lib/vocab/motion';

type Props = {
  /** Change to fire (e.g. a badge id). Falsy = nothing. */
  trigger: string | number | null | undefined;
  /** Max 12 (celebrate-tier cap). */
  count?: number;
  /** Distance travelled in px. */
  radius?: number;
  delay?: number;
  colors?: string[];
};

const DEFAULT_COLORS = ['var(--color-lx-accent-gold)', 'var(--color-lx-text-primary)', 'var(--color-lx-accent-gold)', 'var(--color-lx-text-secondary)'];

/**
 * Celebrate-tier particle burst: up to 12 small squares fly out from the centre of the nearest positioned
 * parent and fade by 480ms (+delay). Transform/opacity only, deterministic angles. Reduced motion: nothing.
 */
export default function Burst({ trigger, count = 12, radius = 56, delay = 0, colors = DEFAULT_COLORS }: Props) {
  const reduced = useLxReducedMotion();
  // Fires on mount when a trigger is given (celebrations mount with theirs), then on every change.
  const [fired, setFired] = useState(trigger);
  const [live, setLive] = useState(trigger || null);
  if (trigger !== fired) {
    setFired(trigger);
    if (trigger) setLive(trigger);
  }

  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => setLive(null), 480 + delay + 50);
    return () => clearTimeout(t);
  }, [live, delay]);

  if (reduced || !live) return null;
  const n = Math.min(count, 12);
  return (
    <span key={String(live)} className="lx-burst" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + (i % 2 ? 0.18 : -0.12);
        const d = radius + (i % 3) * 14;
        return (
          <i
            key={i}
            style={{
              background: colors[i % colors.length],
              animationDelay: `${delay}ms`,
              ['--dx' as string]: `${(Math.cos(a) * d).toFixed(1)}px`,
              ['--dy' as string]: `${(Math.sin(a) * d).toFixed(1)}px`,
            }}
          />
        );
      })}
    </span>
  );
}
