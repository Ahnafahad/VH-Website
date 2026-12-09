'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotionConfig } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { EASE } from '@/lib/vocab/motion';

// IMPORTANT: This wrapper intentionally uses ONLY opacity animations.
// DO NOT add transform/x/y/scale OR filter (even blur(0px)) here. Both transform
// and any non-none filter create a CSS containing block, which breaks
// position:fixed descendants (QuizConfigSheet, BottomNav, rating bars,
// DailyDossier, etc.) — framer-motion leaves the final inline value in place,
// so `filter: blur(0px)` permanently re-parented fixed children and rendered
// the quiz config sheet off-screen. Opacity alone is safe.

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname           = usePathname();
  const shouldReduceMotion = useReducedMotionConfig();
  const wrapperRef         = useRef<HTMLDivElement>(null);

  // If navigation happens while the tab is hidden, the entrance opacity
  // animation can never visually play and (per the framer-motion bug this
  // hook works around) may never resolve either. Skip it imperatively —
  // this runs client-side only, after hydration, so it can't cause a
  // hydration mismatch.
  useEffect(() => {
    if (document.hidden && wrapperRef.current) {
      wrapperRef.current.style.opacity = '1';
    }
  }, [pathname]);

  // S14: enter-only 120ms opacity fade. No exit and no mode="wait", so the new route never waits on the old one.
  return (
    <motion.div
      key={pathname}
      ref={wrapperRef}
      initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
      animate={{ opacity: 1 }}
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.12, ease: EASE.out }}
    >
      {children}
    </motion.div>
  );
}
