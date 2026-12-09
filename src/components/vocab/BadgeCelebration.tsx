'use client';

/**
 * BadgeCelebration — T28
 *
 * Full-screen portal overlay celebrating a newly earned badge.
 * Aesthetic: Ceremonial Revelation — an ancient seal breaking open.
 *
 * Props:
 *   badge      — the EarnedBadge to celebrate
 *   onDismiss  — called when the user collects or auto-dismiss fires
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import type { EarnedBadge } from '@/lib/vocab/badges/checker';
import Burst from '@/components/vocab/motion/Burst';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import {
  Star,
  Flame,
  Shield,
  Target,
  BookOpen,
  Crosshair,
  Zap,
  Layers,
  TrendingUp,
  Calendar,
  RefreshCw,
  Compass,
  Database,
  Brain,
  Trophy,
  Award,
  CheckCircle2,
  Crown,
  Cpu,
  Sparkles,
  Infinity as InfinityIcon,
  type LucideIcon,
} from 'lucide-react';
import { lxFs, LX_Z } from '@/lib/vocab/ui';
import { DUR, EASE, T, riseIn, scrimMotion, useLxReducedMotion } from '@/lib/vocab/motion';

// ─── Badge → icon mapping ─────────────────────────────────────────────────────

const BADGE_ICONS: Record<string, LucideIcon> = {
  first_step:          Star,
  quiz_starter:        BookOpen,
  on_a_roll:           Flame,
  perfectionist:       Target,
  week_warrior:        Shield,
  sharp_shooter:       Crosshair,
  unit_slayer:         Zap,
  analogy_apprentice:  Layers,
  halfway_there:       TrendingUp,
  streak_keeper:       Calendar,
  review_regular:      RefreshCw,
  speed_demon:         Zap,
  leaderboard_climber: TrendingUp,
  vocab_explorer:      Compass,
  the_800_club:        Database,
  analogy_master:      Brain,
  unit_conqueror:      Trophy,
  review_legend:       Award,
  completionist:       CheckCircle2,
  leaderboard_legend:  Crown,
  question_machine:    Cpu,
  flawless_run:        Sparkles,
  word_sovereign:      Crown,
  immortal:            InfinityIcon,
};

// ─── Colour helpers ───────────────────────────────────────────────────────────

/** Gold for long-term / ultimate; neutral otherwise (B0: no crimson). */
function accentFor(category: EarnedBadge['category']): string {
  return category === 'long_term' || category === 'ultimate'
    ? 'var(--color-lx-accent-gold)'
    : 'var(--color-lx-text-secondary)';
}

// ─── Component ────────────────────────────────────────────────────────────────
//
// Timeline (S9 / C11a "full", all done by 900ms, then still):
//   0ms    scrim fades in (quick)
//   60ms   medallion rises 12px with one settle overshoot (~420ms)
//   300ms  one gold sheen sweeps across the medallion (300ms)
//   360ms  label, name, description, button riseIn at 40ms stagger
//   420ms  12-particle burst (ends by 900ms) and the badge haptic
// Reduced motion: everything fades in over 120ms, no sheen, no burst.

interface Props {
  badge:     EarnedBadge;
  onDismiss: () => void;
}

export default function BadgeCelebration({ badge, onDismiss }: Props) {
  const [mounted, setMounted]   = useState(false);
  const feedbackFiredRef        = useRef(false);
  const reduced                 = useLxReducedMotion();
  const fb                      = useVocabFeedback();

  const ultimate   = badge.category === 'ultimate';
  const accent     = accentFor(badge.category);
  const Icon       = BADGE_ICONS[badge.id] ?? Star;
  const dismissMs  = ultimate ? 6000 : 4000;

  // ── SSR guard ──────────────────────────────────────────────────────────────
  useEffect(() => { setMounted(true); }, []);

  // ── ESC key dismiss (accessibility) ──────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mounted, onDismiss]);

  // ── Sound/haptic cue + auto-dismiss ────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;

    // Fire the badge cue as the burst goes off (~420ms); fires once via ref guard.
    const feedbackTimer = setTimeout(() => {
      if (!feedbackFiredRef.current) {
        feedbackFiredRef.current = true;
        fb.play('badge');
      }
    }, reduced ? 120 : 420);

    const dismissTimer = setTimeout(onDismiss, dismissMs);

    return () => {
      clearTimeout(feedbackTimer);
      clearTimeout(dismissTimer);
    };
  }, [mounted, dismissMs, onDismiss]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mounted) return null;

  // Text beats: 360ms + 40ms per item (reduced: all fade in together at 120ms)
  const beat = (i: number) => riseIn(reduced, reduced ? 0 : 0.36 + i * 0.04);

  const content = (
    <motion.div
      key="badge-overlay"
      {...scrimMotion}
      onClick={onDismiss}
      aria-modal="true"
      role="dialog"
      aria-label={`Achievement unlocked: ${badge.name}`}
      style={{
        position:        'fixed',
        inset:           0,
        zIndex:          LX_Z.celebration,
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        background:      'rgba(7, 7, 9, 0.94)',
        padding:         '24px',
        cursor:          'pointer',
      }}
    >
      {/* ── Static seal rays (subtle, no motion) ───────────────────── */}
      <div
        aria-hidden
        style={{
          position:     'absolute',
          width:        '400px',
          height:       '400px',
          pointerEvents:'none',
        }}
      >
        {Array.from({ length: 16 }, (_, i) => (
          <div
            key={i}
            style={{
              position:        'absolute',
              top:             '50%',
              left:            '50%',
              width:           '1px',
              height:          '200px',
              background:      `linear-gradient(to top, transparent, color-mix(in srgb, ${accent} 16%, transparent))`,
              transformOrigin: 'top center',
              transform:       `rotate(${i * 22.5}deg) translateX(-50%)`,
            }}
          />
        ))}
      </div>

      {/* ── Card (stops click-through) ──────────────────────────────── */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position:      'relative',
          display:       'flex',
          flexDirection: 'column',
          alignItems:    'center',
          maxWidth:      '340px',
          width:         '100%',
          textAlign:     'center',
        }}
      >
        {/* ── Medallion ──────────────────────────────────────────────── */}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, transform: 'translateY(12px) scale(0.9)' }}
          animate={reduced
            ? { opacity: 1, transition: T.reduced }
            : {
                opacity: 1,
                transform: ['translateY(12px) scale(0.9)', 'translateY(0px) scale(1.04)', 'translateY(0px) scale(1)'],
                transition: {
                  opacity:   { duration: DUR.quick, delay: 0.06, ease: EASE.out },
                  transform: { duration: 0.42, delay: 0.06, ease: EASE.out, times: [0, 0.6, 1] },
                },
              }}
          style={{
            position:     'relative',
            width:        128,
            height:       128,
            marginBottom: 30,
          }}
        >
          {/* Conic-gradient ring (static) */}
          <div
            aria-hidden
            style={{
              position:     'absolute',
              inset:        0,
              borderRadius: '50%',
              background:   ultimate
                ? `conic-gradient(from 0deg, var(--color-lx-accent-gold), color-mix(in srgb, var(--color-lx-accent-gold) 70%, white) 40%, transparent 55%, transparent 65%, color-mix(in srgb, var(--color-lx-accent-gold) 50%, transparent), var(--color-lx-accent-gold))`
                : `conic-gradient(from 0deg, ${accent}, color-mix(in srgb, ${accent} 70%, white), transparent 42%, transparent 58%, color-mix(in srgb, ${accent} 50%, transparent), ${accent})`,
            }}
          />

          {/* Ambient glow ring */}
          <div
            aria-hidden
            style={{
              position:     'absolute',
              inset:        '3px',
              borderRadius: '50%',
              boxShadow:    `0 0 28px color-mix(in srgb, ${accent} 33%, transparent), 0 0 10px color-mix(in srgb, ${accent} 21%, transparent)`,
              pointerEvents:'none',
            }}
          />

          {/* Inner dark circle */}
          <div
            style={{
              position:       'absolute',
              inset:          '5px',
              borderRadius:   '50%',
              background:     'radial-gradient(circle at 36% 34%, var(--color-lx-elevated), var(--color-lx-base))',
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              border:         `1px solid color-mix(in srgb, ${accent} 16%, transparent)`,
            }}
          >
            <Icon
              size={ultimate ? 44 : 38}
              color={accent}
              strokeWidth={1.4}
              style={{ filter: `drop-shadow(0 0 7px color-mix(in srgb, ${accent} 53%, transparent))` }}
            />
          </div>

          {/* One gold sheen across the medallion at 300ms (clipped to the circle) */}
          {!reduced && (
            <div
              aria-hidden
              style={{
                position: 'absolute', inset: 0, borderRadius: '50%',
                overflow: 'hidden', pointerEvents: 'none',
              }}
            >
              <motion.i
                initial={{ transform: 'translateX(-160%) skewX(-12deg)' }}
                animate={{ transform: 'translateX(320%) skewX(-12deg)' }}
                transition={{ duration: 0.3, delay: 0.3, ease: EASE.out }}
                style={{
                  position: 'absolute', top: 0, left: 0, width: '40%', height: '100%',
                  background: 'linear-gradient(105deg, transparent 0%, rgba(244,168,40,0.45) 50%, transparent 100%)',
                }}
              />
            </div>
          )}

          {/* 12-particle burst at 420ms (ends by 900ms) */}
          <Burst trigger={`badge-${badge.id}`} count={12} radius={64} delay={420} />
        </motion.div>

        {/* ── "Achievement Unlocked" label ────────────────────────────── */}
        <motion.span
          {...beat(0)}
          style={{
            fontFamily:    "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:      lxFs(9.5),
            fontWeight:    600,
            letterSpacing: '0.32em',
            color:         `color-mix(in srgb, ${accent} 73%, transparent)`,
            textTransform: 'uppercase',
            marginBottom:  '10px',
            display:       'block',
          }}
        >
          {ultimate ? '✦  Ultimate Achievement  ✦' : 'Achievement Unlocked'}
        </motion.span>

        {/* ── Badge name ──────────────────────────────────────────────── */}
        <motion.h2
          {...beat(1)}
          style={{
            fontFamily: "var(--font-lexi-word), Georgia, serif",
            fontSize:   lxFs(ultimate ? 38 : 34),
            fontWeight: 600,
            fontStyle:  'italic',
            color:      'var(--color-lx-text-primary)',
            lineHeight: 1.15,
            margin:     '0 0 14px',
            textShadow: `0 0 36px color-mix(in srgb, ${accent} 22%, transparent)`,
          }}
        >
          {badge.name}
        </motion.h2>

        {/* Thin separator */}
        <motion.div
          {...beat(2)}
          aria-hidden
          style={{
            width:        '52px',
            height:       '1px',
            background:   `linear-gradient(to right, transparent, color-mix(in srgb, ${accent} 33%, transparent), transparent)`,
            marginBottom: '14px',
          }}
        />

        {/* ── Description ─────────────────────────────────────────────── */}
        <motion.p
          {...beat(2)}
          style={{
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:   lxFs('13px'),
            fontWeight: 300,
            color:      'rgba(248, 244, 238, 0.50)',
            lineHeight: 1.65,
            margin:     '0 0 28px',
            padding:    '0 10px',
          }}
        >
          {badge.description}
        </motion.p>

        {/* ── Auto-dismiss progress bar ────────────────────────────────── */}
        <div
          aria-hidden
          style={{
            width:        '100%',
            height:       '2px',
            background:   'rgba(248, 244, 238, 0.07)',
            borderRadius: '1px',
            marginBottom: '22px',
            overflow:     'hidden',
          }}
        >
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: dismissMs / 1000, ease: 'linear' }}
            style={{
              height:          '100%',
              background:      `linear-gradient(to right, ${accent}, color-mix(in srgb, ${accent} 44%, transparent))`,
              transformOrigin: 'left center',
            }}
          />
        </div>

        {/* ── Collect button (framer rises the wrapper; the button itself presses via CSS) ── */}
        <motion.div {...beat(3)} style={{ marginBottom: 16 }}>
          <button
            className="lx-press"
            onClick={onDismiss}
            style={{
              fontFamily:    "var(--font-lexi-ui), system-ui, sans-serif",
              fontSize:      lxFs('11px'),
              fontWeight:    600,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color:         accent,
              background:    `color-mix(in srgb, ${accent} 7%, transparent)`,
              border:        `1px solid color-mix(in srgb, ${accent} 22%, transparent)`,
              borderRadius:  '2px',
              padding:       '11px 36px',
              cursor:        'pointer',
            }}
            onMouseEnter={e => {
              const btn = e.currentTarget;
              btn.style.background   = `color-mix(in srgb, ${accent} 13%, transparent)`;
              btn.style.borderColor  = `color-mix(in srgb, ${accent} 44%, transparent)`;
            }}
            onMouseLeave={e => {
              const btn = e.currentTarget;
              btn.style.background  = `color-mix(in srgb, ${accent} 7%, transparent)`;
              btn.style.borderColor = `color-mix(in srgb, ${accent} 22%, transparent)`;
            }}
          >
            Collect
          </button>
        </motion.div>

        {/* ── Category label ───────────────────────────────────────────── */}
        <motion.span
          {...beat(4)}
          style={{
            fontFamily:    "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:      lxFs(9.5),
            fontWeight:    500,
            letterSpacing: '0.26em',
            color:         'rgba(248, 244, 238, 0.20)',
            textTransform: 'uppercase',
          }}
        >
          {badge.category.replace(/_/g, ' ')}
        </motion.span>
      </div>
    </motion.div>
  );

  return createPortal(content, document.body);
}
