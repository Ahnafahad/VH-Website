'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { T } from '@/lib/vocab/motion';

interface PulseRingProps {
  active: boolean;
  shape?: string;   // border-radius value, e.g. '0.75rem', '9999px'
  color?: string;   // CSS color, defaults to accent-red
}

/**
 * "Tap here" hint: a static outline, plus one finite ping (lx-ring) when it appears.
 * No infinite pulse; reduced motion keeps the outline and drops the ping.
 */
export default function PulseRing({
  active,
  shape = '0.75rem',
  color = 'var(--color-lx-text-primary)',
}: PulseRingProps) {
  return (
    <AnimatePresence>
      {active && (
        <>
          <motion.div
            className="absolute pointer-events-none"
            style={{
              inset:        -4,
              borderRadius: shape,
              border:       `1.5px solid ${color}`,
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={T.quick}
          />
          <span
            aria-hidden
            className="lx-ring"
            style={{ inset: -4, borderRadius: shape, color }}
          />
        </>
      )}
    </AnimatePresence>
  );
}
