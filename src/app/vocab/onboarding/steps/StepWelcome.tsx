'use client';

import { motion } from 'framer-motion';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, staggerDelay, useLxReducedMotion } from '@/lib/vocab/motion';

interface Props {
  userName: string;
  onNext:   () => void;
}

export default function StepWelcome({ userName, onNext }: Props) {
  const firstName          = userName.split(' ')[0];
  const reduced            = useLxReducedMotion();

  return (
    <div className="relative flex flex-col items-center gap-10 overflow-hidden py-4 text-center">

      {/* ── Logo mark ─────────────────────────────────────────────── */}
      <motion.div
        {...riseIn(reduced)}
        className="relative flex flex-col items-center gap-3"
      >
        {/* Logo mark */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lexicore-logo.png"
            alt="LexiCore"
            style={{
              width:     80,
              height:    80,
              objectFit: 'contain',
              position:  'relative',
              zIndex:    1,
            }}
          />
        </div>

        {/* Brand wordmark */}
        <motion.span
          {...riseIn(reduced, staggerDelay(1))}
          className="text-xs font-semibold tracking-[0.32em] uppercase"
          style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
        >
          LexiCore
        </motion.span>
      </motion.div>

      {/* ── Greeting ──────────────────────────────────────────────── */}
      <motion.div
        {...riseIn(reduced, staggerDelay(2))}
        className="flex flex-col gap-3"
      >
        <h1
          style={{
            fontFamily: "var(--font-lexi-word), Georgia, serif",
            fontSize:   lxFs('2.6rem'),
            fontWeight: 700,
            fontStyle:  'italic',
            lineHeight: 1.1,
            color:      'var(--color-lx-text-primary)',
          }}
        >
          {firstName},<br />
          <span style={{ color: 'var(--color-lx-text-primary)' }}>exam day is coming.</span>
        </h1>
        <p
          style={{
            color:      'var(--color-lx-text-secondary)',
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:   lxFs('0.875rem'),
            lineHeight: 1.6,
            maxWidth:   '22rem',
          }}
        >
          LexiCore helps you master the words that decide your IBA, BUP and DU admission — before the pressure peaks. One smart session a day, and you&apos;ll walk in ready.
        </p>
        <p
          style={{
            color:      'var(--color-lx-text-muted)',
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:   lxFs('0.75rem'),
            maxWidth:   '22rem',
          }}
        >
          Start with 100 words, completely free — upgrade anytime for the full 800+ library.
        </p>
      </motion.div>

      {/* ── CTA ───────────────────────────────────────────────────── */}
      <motion.div
        {...riseIn(reduced, staggerDelay(3))}
        className="relative w-full"
      >
        <button
          onClick={onNext}
          className="lx-press relative w-full rounded-[10px] py-4 text-lg font-semibold"
          style={{
            background: 'var(--color-lx-action)',
            color:      'var(--color-lx-on-action)',
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            minHeight:  56,
          }}
        >
          Let&apos;s get started
        </button>
      </motion.div>

      {/* ── Grain overlay ─────────────────────────────────────────── */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ opacity: 0.015 }}
      >
        <filter id="grain-welcome">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain-welcome)" />
      </svg>
    </div>
  );
}
