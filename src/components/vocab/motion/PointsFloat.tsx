'use client';

import { useEffect, useState } from 'react';
import { useLxReducedMotion } from '@/lib/vocab/motion';

type Props = {
  /** Points gained by the latest event. Nothing shows when 0 or less. */
  amount: number;
  /** Change this (e.g. an answer counter) to fire a new float. The first value never fires. */
  trigger: number | string;
  /** Gold only when the gain includes a bonus (combo, streak). */
  gold?: boolean;
  className?: string;
};

/**
 * "+N" that rises 24px and fades out over 480ms (S5). Place inside a `position: relative` parent,
 * next to the total, which must already show its final value. Reduced motion: static "+N" for 800ms.
 */
export default function PointsFloat({ amount, trigger, gold = false, className = '' }: Props) {
  const reduced = useLxReducedMotion();
  const [seen, setSeen] = useState(trigger);
  const [active, setActive] = useState<number | string | null>(null);

  if (seen !== trigger) {
    setSeen(trigger);
    setActive(trigger);
  }

  useEffect(() => {
    if (active === null) return;
    const t = setTimeout(() => setActive(null), reduced ? 800 : 520);
    return () => clearTimeout(t);
  }, [active, reduced]);

  if (active === null || amount <= 0) return null;
  return (
    <span
      key={String(active)}
      aria-hidden="true"
      className={`${reduced ? 'lx-float-static' : 'lx-float'} ${className}`}
      style={{ color: gold ? 'var(--color-lx-accent-gold)' : 'var(--color-lx-text-primary)' }}
    >
      +{amount}
    </span>
  );
}
