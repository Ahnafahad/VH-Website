'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { ChevronDown, BookOpen, Zap } from 'lucide-react';
import type { ReviewWord } from '@/lib/vocab/review-data';
import { LexiArtwork } from '@/components/vocab/LexiAsset';
import { lxFs } from '@/lib/vocab/ui';
import { T, riseIn, useLxReducedMotion } from '@/lib/vocab/motion';

// ─── Design tokens ────────────────────────────────────────────────────────────

const SERIF = "var(--font-lexi-word), Georgia, serif";
const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";

const C = {
  surface:   'var(--color-lx-surface)',
  elevated:  'var(--color-lx-elevated)',
  border:    'var(--color-lx-border)',
  gold:      'var(--color-lx-accent-gold)',
  textPrim:  'var(--color-lx-text-primary)',
  textSec:   'var(--color-lx-text-secondary)',
  textMuted: 'var(--color-lx-text-muted)',
} as const;

const LEVEL_BG: Record<string, string> = {
  new:      'rgba(180,180,180,0.12)',
  learning: 'rgba(244,168,40,0.15)',
  familiar: 'rgba(56,189,248,0.15)',
  strong:   'rgba(46,204,113,0.15)',
  mastered: 'var(--color-lx-elevated)',
};
const LEVEL_TEXT: Record<string, string> = {
  new:      'rgba(160,160,160,0.9)',
  learning: 'var(--color-lx-accent-gold)',
  familiar: '#38bdf8',
  strong:   'var(--color-lx-success)',
  mastered: 'var(--color-lx-text-primary)',
};

// ─── ReviewWordRow ─────────────────────────────────────────────────────────────

type RowVariant = 'due' | 'weak';

export function ReviewWordRow({
  w, variant,
}: {
  w: ReviewWord;
  variant: RowVariant;
}) {
  const [expanded, setExpanded] = useState(false);
  const reduced = useLxReducedMotion();

  const metaLabel = variant === 'due'
    ? (w.daysOverdue === 0 ? 'Due today' : `${w.daysOverdue}d overdue`)
    : `${Math.round(w.accuracyRate * 100)}% accuracy`;

  const metaColor = variant === 'due' ? C.gold : 'var(--color-lx-danger)';
  const metaBg    = variant === 'due'
    ? 'rgba(244,168,40,0.1)'
    : 'color-mix(in srgb, var(--color-lx-danger) 10%, var(--color-lx-surface))';

  return (
    <div
      style={{
        background: C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: 14,
        overflow: 'hidden',
      }}
    >
      <button
        className="lx-press lx-press-lg"
        onClick={() => setExpanded(e => !e)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          padding: '0.8rem 1rem', gap: '0.6rem',
          background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        {/* Mastery badge */}
        <span style={{
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 700,
          letterSpacing: '0.07em', textTransform: 'uppercase',
          padding: '0.18rem 0.45rem', borderRadius: 7, flexShrink: 0,
          background: LEVEL_BG[w.masteryLevel] ?? LEVEL_BG.new,
          color:      LEVEL_TEXT[w.masteryLevel] ?? LEVEL_TEXT.new,
        }}>
          {w.masteryLevel}
        </span>

        {/* Word + POS */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600,
            fontStyle: 'italic', color: C.textPrim, lineHeight: 1.2,
          }}>
            {w.word}
          </p>
          <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-secondary)', fontStyle: 'italic', marginTop: 1 }}>
            {w.partOfSpeech}
          </p>
        </div>

        {/* Meta tag (overdue / accuracy) + due-state icon */}
        <span style={{
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600,
          letterSpacing: '0.04em',
          padding: '0.2rem 0.5rem', borderRadius: 8, flexShrink: 0,
          background: metaBg, color: metaColor,
          display: 'flex', alignItems: 'center', gap: 4,
        }}>
          {variant === 'due' && (
            w.daysOverdue > 2
              ? <LexiArtwork path="review/overdue.svg" width={10} height={10} />
              : <LexiArtwork path="review/due-now.svg" width={10} height={10} />
          )}
          {metaLabel}
        </span>

        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={T.quick}
          style={{ flexShrink: 0 }}
        >
          <ChevronDown size={13} color={C.textMuted} />
        </motion.div>
      </button>

      {/* Instant height; the content fades in */}
      {expanded && (
          <motion.div
            key="body"
            {...riseIn(reduced)}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: '0 1rem 1rem',
              display: 'flex', flexDirection: 'column', gap: '0.4rem',
            }}>
              <p style={{
                fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-body)'),
                color: C.textSec, lineHeight: 1.65,
              }}>
                {w.definition}
              </p>
              {w.exampleSentence && (
                <p style={{
                  fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-body)'), fontStyle: 'italic',
                  color: C.textMuted, lineHeight: 1.6,
                  borderLeft: `2px solid ${C.border}`, paddingLeft: '0.75rem',
                }}>
                  &ldquo;{w.exampleSentence}&rdquo;
                </p>
              )}
              {/* Extra stats row */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: C.textMuted }}>
                  {w.totalAttempts} attempt{w.totalAttempts !== 1 ? 's' : ''}
                </span>
                {w.consecutiveWrong > 0 && (
                  <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-danger)' }}>
                    {w.consecutiveWrong} wrong in a row
                  </span>
                )}
              </div>
            </div>
          </motion.div>
      )}
    </div>
  );
}

// ─── CTA row ──────────────────────────────────────────────────────────────────

export function CtaRow({
  wordIds, count,
}: {
  wordIds: number[]; count: number;
}) {
  const router = useRouter();
  const ids = wordIds.join(',');

  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: '0.5rem' }}>
      {/* Study — outlined */}
      <button
        className="lx-press"
        onClick={() => router.push(`/vocab/study/review?wordIds=${ids}`)}
        style={{
          flex: 1, minHeight: 48, padding: '0.75rem 0.5rem',
          background: 'transparent',
          border: `1px solid ${C.border}`,
          borderRadius: 13, cursor: 'pointer',
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600,
          color: C.textSec,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
        }}
      >
        <BookOpen size={13} />
        Study {count}
      </button>

      {/* Quiz — ivory */}
      <button
        className="lx-press"
        onClick={() => router.push(`/vocab/practice/quiz?wordIds=${ids}`)}
        style={{
          flex: 1, minHeight: 48, padding: '0.75rem 0.5rem',
          background: 'var(--color-lx-action)',
          border: 'none',
          borderRadius: 13, cursor: 'pointer',
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600,
          color: 'var(--color-lx-on-action)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
        }}
      >
        <Zap size={13} />
        Quiz {count}
      </button>
    </div>
  );
}

