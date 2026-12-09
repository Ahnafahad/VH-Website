'use client';

import { motion } from 'framer-motion';
import { BookOpenText, X } from 'lucide-react';
import { DUR, EASE, T, useLxReducedMotion } from '@/lib/vocab/motion';

export function DailyBrief({ message, onOpen, onDismiss }: { message: string; onOpen: () => void; onDismiss: () => void }) {
  const reduced = useLxReducedMotion();
  return (
    <motion.aside
      className="lx-daily-brief"
      aria-label="Today’s note from L"
      style={{ x: '-50%' }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={reduced ? { opacity: 1, transition: T.reduced } : { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } }}
      exit={reduced ? { opacity: 0, transition: T.reduced } : { opacity: 0, y: 8, transition: T.quick }}
    >
      <button className="lx-daily-brief-main lx-press" type="button" onClick={onOpen}>
        <span className="lx-daily-brief-icon lx-anim-pop-in" aria-hidden><BookOpenText size={18} /></span>
        <span className="lx-daily-brief-copy">
          <strong>Today’s note from L</strong>
          <span>{message}</span>
        </span>
        <span className="lx-daily-brief-open" aria-hidden>Read</span>
      </button>
      <button className="lx-daily-brief-close lx-press" type="button" onClick={onDismiss} aria-label="Dismiss today’s note"><X size={16} /></button>
    </motion.aside>
  );
}
