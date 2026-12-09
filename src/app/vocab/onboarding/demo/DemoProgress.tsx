'use client';

import { motion } from 'framer-motion';
import { T } from '@/lib/vocab/motion';

interface Props {
  total:   number;
  current: number;
}

export default function DemoProgress({ total, current }: Props) {
  return (
    <div
      className="flex items-center justify-center gap-1.5"
      role="group"
      aria-label={`Onboarding progress, step ${current + 1} of ${total}`}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        Slide {current + 1} of {total}
      </span>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} aria-hidden className="h-1.5" style={{ width: i === current ? 18 : 6 }}>
          <motion.div
            key={i === current ? 'active' : 'idle'}
            initial={i === current ? { transform: 'scaleX(0.333)' } : false}
            animate={{ transform: 'scaleX(1)' }}
            transition={T.base}
            className="h-full w-full rounded-full"
            style={{
              transformOrigin: 'left',
              background: i === current
                ? 'var(--color-lx-text-primary)'
                : i < current
                ? 'var(--color-lx-text-muted)'
                : 'var(--color-lx-border)',
            }}
          />
        </div>
      ))}
    </div>
  );
}
