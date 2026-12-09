'use client';

/**
 * Celebration — restrained in-session celebration effect (pass, badge and 5-streak moments only).
 *
 * Two parts: a quick gold opacity flash and a <Burst> of up to 12 gold flecks from the anchor point.
 * Everything is transform/opacity only and finishes by 900ms. Reduced motion: a brief flash, no flecks.
 *
 * This component does NOT play sound or haptics — callers should fire
 * `play('complete' | 'badge' | 'levelUp')` alongside activating this component.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LX_Z } from '@/lib/vocab/ui';
import { DUR, EASE, useLxReducedMotion } from '@/lib/vocab/motion';
import Burst from '@/components/vocab/motion/Burst';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CelebrationProps {
  active:      boolean;
  intensity?:  'subtle' | 'full';
  /** Normalized 0..1 viewport coords. Default: { x: 0.5, y: 0.42 } */
  anchor?:     { x: number; y: number };
  onDone?:     () => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GOLD   = 'var(--color-lx-accent-gold)';
const CREAM  = 'var(--color-lx-text-primary)';
const ANTIQUE = 'color-mix(in srgb, var(--color-lx-accent-gold) 75%, var(--color-lx-text-secondary))';

const FLECK_COLORS = [GOLD, CREAM, ANTIQUE, GOLD, GOLD];

// Celebrate tier cap: everything is over by 900ms.
const DONE_DELAY = DUR.celebrate * 1000;

// ─── Component ────────────────────────────────────────────────────────────────

export default function Celebration({
  active,
  intensity = 'subtle',
  anchor    = { x: 0.5, y: 0.42 },
  onDone,
}: CelebrationProps) {
  const [mounted, setMounted] = useState(false);
  const [burstId, setBurstId] = useState(0);
  const reduceMotion          = useLxReducedMotion();
  const doneTimer             = useRef<ReturnType<typeof setTimeout> | null>(null);

  // SSR guard — match the portal pattern from BadgeCelebration
  useEffect(() => { setMounted(true); }, []);

  const fireDone = useCallback(() => {
    if (onDone) onDone();
  }, [onDone]);

  useEffect(() => {
    if (!active) return;
    setBurstId(n => n + 1);
    doneTimer.current = setTimeout(fireDone, DONE_DELAY);
    return () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
    };
  }, [active, fireDone]);

  if (!mounted) return null;

  // Anchor point (fixed, from viewport top-left); the translate is static (never animated by framer)
  const anchorStyle: React.CSSProperties = {
    position: 'fixed',
    left:     `${anchor.x * 100}%`,
    top:      `${anchor.y * 100}%`,
    pointerEvents: 'none',
    zIndex: LX_Z.celebration,
  };
  const glow = intensity === 'full' ? 560 : 360;

  const content = (
    <AnimatePresence>
      {active && (
        <>
          {/* ── 1. Quick gold flash (opacity only) ───────────────────── */}
          <motion.div
            key="glow-flash"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: reduceMotion ? 0.5 : [0, intensity === 'full' ? 0.8 : 0.55, 0] }}
            exit={{ opacity: 0, transition: { duration: DUR.quick } }}
            transition={{ duration: reduceMotion ? 0.12 : 0.6, ease: EASE.out }}
            style={{
              ...anchorStyle,
              width:        glow,
              height:       glow,
              marginLeft:   -glow / 2,
              marginTop:    -glow / 2,
              borderRadius: '50%',
              background:   `radial-gradient(circle at center,
                color-mix(in srgb, ${GOLD} 13%, transparent) 0%,
                color-mix(in srgb, ${GOLD} 7%, transparent) 35%,
                transparent 72%
              )`,
            }}
          />

          {/* ── 2. Gold-foil flecks (<=12, <=530ms, none when reduced) ── */}
          <div aria-hidden style={{ ...anchorStyle, width: 0, height: 0 }}>
            <Burst
              trigger={burstId || null}
              count={intensity === 'full' ? 12 : 8}
              radius={intensity === 'full' ? 110 : 80}
              colors={FLECK_COLORS}
            />
          </div>
        </>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
