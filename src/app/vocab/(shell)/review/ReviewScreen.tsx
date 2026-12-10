'use client';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import Celebration from '@/components/vocab/Celebration';
import UpgradeModal from '@/components/vocab/UpgradeModal';
import { limitKindOf } from '@/lib/vocab/limit';
import { LexiArtwork, LexiRender } from '@/components/vocab/LexiAsset';
import { lxFs } from '@/lib/vocab/ui';
import { postWithRetry } from '@/lib/vocab/post-with-retry';
import type { ReviewWord as ReviewDataWord } from '@/lib/vocab/review-data';
import { LearnHeader, LearnSegments } from '@/components/vocab/LearnSegments';
import { CtaRow, ReviewWordRow } from '../study/ReviewTab';
import { T, cardEnter, riseIn, staggerDelay, useLxReducedMotion } from '@/lib/vocab/motion';

// ─── Types ────────────────────────────────────────────────────────────────────

type Rating = 'got_it' | 'unsure' | 'missed_it';

interface ReviewWord {
  wordId:          number;
  word:            string;
  definition:      string;
  exampleSentence: string;
  partOfSpeech:    string;
  masteryLevel:    string;
  masteryScore:    number;
}

interface Props {
  words:      ReviewWord[];   // the session queue (capped)
  dueCount:   number;         // total due, may exceed the queue
  weakWords:  ReviewDataWord[];
  autoStart?: boolean;
}

// ─── CSS tokens ───────────────────────────────────────────────────────────────

const C = {
  base:     'var(--color-lx-base)',
  surface:  'var(--color-lx-surface)',
  elevated: 'var(--color-lx-elevated)',
  border:   'var(--color-lx-border)',
  gold:     'var(--color-lx-accent-gold)',
  success:  'var(--color-lx-success)',
  warning:  'var(--color-lx-warning)',
  textPrim: 'var(--color-lx-text-primary)',
  textSec:  'var(--color-lx-text-secondary)',
  textMuted:'var(--color-lx-text-muted)',
} as const;

const SERIF = "var(--font-lexi-word), Georgia, serif";
const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";

// ─── Completion screen ────────────────────────────────────────────────────────

function ReviewComplete({
  total, gotCount, missedCount, onDone,
}: { total: number; gotCount: number; missedCount: number; onDone: () => void }) {
  const router = useRouter();
  const fb     = useVocabFeedback();
  const [celebrated, setCelebrated] = useState(false);

  // Fire complete feedback once on mount
  const onMounted = useCallback((node: HTMLDivElement | null) => {
    if (node && !celebrated) {
      fb.play('complete');
      setCelebrated(true);
    }
  }, [celebrated, fb]);

  const reduced = useLxReducedMotion();

  return (
    <motion.div
      ref={onMounted}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        minHeight: 'calc(100dvh - 72px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '2rem 1.5rem', gap: '1.5rem', textAlign: 'center',
      }}
    >
      <Celebration active intensity="full" />

      {/* Zap icon */}
      <div
        className="lx-anim-pop-in"
        style={{
          width: 104, height: 104, borderRadius: '50%',
          background: 'transparent',
          border: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <LexiArtwork path="review/review-complete.webp" width={96} height={96} />
      </div>

      <div>
        <motion.h2
          {...riseIn(reduced)}
          style={{ fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-display)'), fontWeight: 700, fontStyle: 'italic', color: C.textPrim, lineHeight: 1 }}
        >
          All caught up
        </motion.h2>
        <motion.p
          {...riseIn(reduced, staggerDelay(1))}
          style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), color: C.textSec, marginTop: '0.5rem' }}
        >
          {total} word{total !== 1 ? 's' : ''} reviewed
        </motion.p>
      </div>

      {/* Stats */}
      <motion.div
        {...riseIn(reduced, staggerDelay(2))}
        style={{
          display: 'flex', gap: 12, width: '100%', maxWidth: 340,
        }}
      >
        <div style={{
          flex: 1, padding: '1rem', borderRadius: 14,
          background: 'rgba(46,204,113,0.08)', border: '1px solid rgba(46,204,113,0.2)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
        }}>
          <span style={{ fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-display)'), fontWeight: 700, color: C.success }}>{gotCount}</span>
          <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: C.textMuted, letterSpacing: '0.06em' }}>KNOWN</span>
        </div>
        <div style={{
          flex: 1, padding: '1rem', borderRadius: 14,
          background: 'color-mix(in srgb, var(--color-lx-danger) 10%, var(--color-lx-surface))', border: '1px solid color-mix(in srgb, var(--color-lx-danger) 30%, transparent)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
        }}>
          <span style={{ fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-display)'), fontWeight: 700, color: 'var(--color-lx-danger)' }}>{missedCount}</span>
          <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: C.textMuted, letterSpacing: '0.06em' }}>MISSED</span>
        </div>
      </motion.div>

      <motion.div {...riseIn(reduced, staggerDelay(3))} style={{ width: '100%', maxWidth: 340 }}>
      <button
        onClick={onDone}
        className="lx-press"
        style={{
          width: '100%', padding: '1rem',
          background: 'var(--color-lx-action)', color: 'var(--color-lx-on-action)', border: 'none', borderRadius: 16,
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600, cursor: 'pointer',
        }}
      >
        Back to Home
      </button>
      </motion.div>

      <button
        onClick={() => router.push('/vocab/study')}
        className="lx-press"
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), color: C.textSec,
        }}
      >
        Continue studying
      </button>
    </motion.div>
  );
}

// ─── Hub: due count, one button, weak words tucked away ───────────────────────

function ReviewHub({
  dueCount, weakWords, canStart, onStart,
}: {
  dueCount: number;
  weakWords: ReviewDataWord[];
  canStart: boolean;
  onStart: () => void;
}) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();
  const [weakOpen, setWeakOpen] = useState(false);
  const minutes = Math.max(1, Math.round((Math.min(dueCount, 30) * 18) / 60));

  return (
    <div
      className="flex flex-col gap-5 px-5 pb-8 md:px-8 md:pt-14 md:max-w-2xl md:w-full md:mx-auto"
      style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}
    >
      <LearnHeader />
      <LearnSegments active="review" dueCount={dueCount} />

      <motion.section
        {...riseIn(reduced)}
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
          gap: '0.5rem', padding: '2rem 1.5rem 1.5rem',
          background: C.surface, border: `1px solid ${C.border}`, borderRadius: 24,
        }}
      >
        {canStart ? (
          <>
            <span
              style={{
                fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-figure)'), fontWeight: 700, lineHeight: 1,
                color: C.textPrim, fontVariantNumeric: 'lining-nums tabular-nums', fontFeatureSettings: '"lnum" 1',
              }}
            >
              {dueCount}
            </span>
            <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), color: C.textPrim, margin: 0, fontWeight: 600 }}>
              {dueCount === 1 ? 'word due for review' : 'words due for review'}
            </p>
            <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: C.textSec, margin: 0 }}>
              About {minutes} min
            </p>
            <button
              type="button"
              onClick={() => { fb.play('tap'); onStart(); }}
              className="lx-action lx-action-primary"
              style={{ width: '100%', minHeight: 52, marginTop: '1.25rem', fontWeight: 650, fontSize: lxFs('var(--lx-fs-body)') }}
            >
              Review now
            </button>
          </>
        ) : (
          <>
            <LexiRender name="empty/all-caught-up" size={160} width={112} height={112} />
            <h2 style={{ fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700, fontStyle: 'italic', color: C.textPrim, margin: '0.5rem 0 0' }}>
              All caught up
            </h2>
            <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: C.textSec, margin: 0 }}>
              Nothing is due right now. Your next words come up tomorrow.
            </p>
          </>
        )}
      </motion.section>

      {weakWords.length > 0 && (
        <section>
          <button
            type="button"
            onClick={() => { fb.play('select'); setWeakOpen(o => !o); }}
            aria-expanded={weakOpen}
            aria-controls="weak-words-panel"
            className="lx-press lx-press-lg"
            style={{
              width: '100%', minHeight: 64, display: 'flex', alignItems: 'center', gap: 12,
              padding: '0.75rem 1rem', textAlign: 'left', cursor: 'pointer',
              background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16,
              color: C.textPrim,
            }}
          >
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600 }}>Weak words</span>
              <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: C.textSec }}>
                {weakWords.length} {weakWords.length === 1 ? 'word' : 'words'} you keep missing
              </span>
            </span>
            <motion.span aria-hidden animate={{ rotate: weakOpen ? 180 : 0 }} transition={T.quick} style={{ display: 'flex', color: C.textMuted }}>
              <ChevronDown size={18} />
            </motion.span>
          </button>
          {weakOpen && (
            <motion.div
              id="weak-words-panel"
              {...riseIn(reduced)}
              style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}
            >
              <CtaRow wordIds={weakWords.map(w => w.wordId)} count={weakWords.length} />
              {weakWords.map(w => <ReviewWordRow key={w.wordId} w={w} variant="weak" />)}
            </motion.div>
          )}
        </section>
      )}
    </div>
  );
}

// ─── Main ReviewScreen ────────────────────────────────────────────────────────

function ReviewSession({ words, onExit }: { words: ReviewWord[]; onExit: () => void }) {
  const router          = useRouter();
  const fb              = useVocabFeedback();
  const reduced         = useLxReducedMotion();
  const [idx, setIdx]   = useState(0);
  const [flipped, setFlipped]   = useState(false);
  const [ratings, setRatings]   = useState<Record<number, Rating>>({});
  const [done, setDone]         = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [limitHit, setLimitHit]   = useState(false);
  const [direction, setDirection]   = useState(1);
  const [saveFailed, setSaveFailed] = useState(false);

  const current  = words[idx];
  const progress = ((idx) / words.length) * 100;

  const gotCount    = Object.values(ratings).filter(r => r === 'got_it').length;
  const missedCount = Object.values(ratings).filter(r => r === 'missed_it').length;

  const handleFlip = useCallback(() => {
    setFlipped(f => {
      if (!f) fb.play('flip');
      return !f;
    });
  }, [fb]);

  const handleRate = useCallback(async (rating: Rating) => {
    if (submitting) return;
    setSubmitting(true);
    setRatings(r => ({ ...r, [current.wordId]: rating }));

    if (rating === 'got_it')    fb.play('gotIt');
    else if (rating === 'unsure') fb.play('unsure');
    else                          fb.play('missed');

    let ok = false;
    try {
      const res = await postWithRetry('/api/vocab/practice/rate', { wordId: current.wordId, rating });
      if (await limitKindOf(res)) {
        setLimitHit(true);
        setSubmitting(false);
        return;
      }
      ok = res.ok;
    } catch { /* network down */ }

    setSubmitting(false);
    setSaveFailed(!ok);
    if (!ok) return; // stay on this card; tapping a rating again retries

    if (idx === words.length - 1) {
      setDone(true);
    } else {
      setDirection(1);
      setIdx(i => i + 1);
      setFlipped(false);
    }
  }, [current, idx, words.length, submitting, fb]);

  if (done) {
    return (
      <ReviewComplete
        total={words.length}
        gotCount={gotCount}
        missedCount={missedCount}
        onDone={() => router.push('/vocab/home')}
      />
    );
  }

  return (
    <div style={{
      minHeight: 'calc(100dvh - 72px)',
      display: 'flex', flexDirection: 'column',
      padding: '1rem 1.25rem 1.5rem',
      maxWidth: 680,
      marginLeft: 'auto', marginRight: 'auto',
      width: '100%',
    }}>

      {limitHit && <UpgradeModal kind="cards" onClose={() => router.push('/vocab/home')} />}

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
        <button
          onClick={onExit}
          className="lx-press"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.textSec, display: 'flex', alignItems: 'center', gap: 4, minHeight: 44, minWidth: 44 }}
        >
          <ArrowLeft size={16} />
          <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)') }}>Review</span>
        </button>

        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600, color: C.textPrim }}>
            {idx + 1} <span style={{ color: C.textMuted, fontWeight: 400 }}>/ {words.length}</span>
          </p>
        </div>

        <div style={{ width: 56 }} /> {/* spacer */}
      </div>

      {/* ── Progress bar ────────────────────────────────────────────── */}
      <div style={{ height: 3, background: C.elevated, borderRadius: 4, marginBottom: '1.25rem', overflow: 'hidden' }}>
        <motion.div
          animate={{ scaleX: progress / 100 }}
          transition={T.base}
          style={{ height: '100%', borderRadius: 4, originX: 0, background: C.gold }}
        />
      </div>

      {/* ── Flashcard ───────────────────────────────────────────────── */}
      {/* Enter-only card swap (C5): no exit, no mode="wait" */}
        <motion.div
          key={current.wordId}
          {...cardEnter(reduced, direction >= 0 ? 1 : -1)}
          style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.875rem' }}
        >
          {/* Front: word + POS + level */}
          <div
            onClick={handleFlip}
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleFlip(); } }}
            aria-label={flipped ? `${current.word}, definition shown` : `Reveal definition of ${current.word}`}
            className="lx-press lx-press-lg"
            style={{
              background: C.surface, border: `1px solid ${C.border}`,
              borderRadius: 20, padding: '1.75rem 1.5rem',
              cursor: 'pointer', position: 'relative', overflow: 'hidden',
              minHeight: 220,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.75rem',
            }}
          >
            {/* Part of speech: the only label before the answer */}
            <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: C.textMuted, fontStyle: 'italic' }}>
              {current.partOfSpeech}
            </span>

            {/* Word */}
            <h2 style={{
              fontFamily: SERIF,
              fontSize: lxFs('var(--lx-fs-display)'),
              fontWeight: 700,
              color: C.textPrim,
              lineHeight: 1,
              position: 'relative',
            }}>
              {current.word}
            </h2>

            {/* Tap hint */}
            {!flipped && (
              <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: C.textMuted, marginTop: 'auto' }}>
                Tap to reveal definition
              </p>
            )}
          </div>

          {/* Back: definition + example */}
          {flipped && (
              <motion.div
                key="back"
                {...riseIn(reduced)}
                style={{
                  background: C.surface, border: `1px solid ${C.border}`,
                  borderRadius: 16, padding: '1.25rem 1.5rem',
                  display: 'flex', flexDirection: 'column', gap: '0.75rem',
                }}
              >
                <p style={{ fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-title)'), color: C.textPrim, lineHeight: 1.6 }}>
                  {current.definition}
                </p>
                {current.exampleSentence && (
                  <p style={{
                    fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-body)'), fontStyle: 'italic',
                    color: C.textSec, lineHeight: 1.65,
                    borderLeft: `2px solid ${C.border}`,
                    paddingLeft: '0.75rem',
                  }}>
                    &ldquo;{current.exampleSentence}&rdquo;
                  </p>
                )}
              </motion.div>
          )}
        </motion.div>

      {/* ── Rating buttons ──────────────────────────────────────────── */}
      {flipped && (
          <motion.div
            key="rating-btns"
            {...riseIn(reduced)}
            style={{ display: 'flex', gap: 10, marginTop: '1rem' }}
          >
            {/* Missed it */}
            <button
              className="lx-press lx-press-lg"
              onClick={() => handleRate('missed_it')}
              disabled={submitting}
              aria-label="Missed"
              style={{
                flex: 1, padding: '0.875rem 0.5rem', minHeight: 44,
                background: 'color-mix(in srgb, var(--color-lx-danger) 10%, var(--color-lx-surface))',
                border: '1.5px solid color-mix(in srgb, var(--color-lx-danger) 30%, transparent)',
                borderRadius: 14, cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}
            >
              <LexiArtwork path="flashcards/missed.svg" width={28} height={28} />
              <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600, color: 'var(--color-lx-danger)', letterSpacing: '0.04em' }}>
                Missed
              </span>
            </button>

            {/* Unsure */}
            <button
              className="lx-press lx-press-lg"
              onClick={() => handleRate('unsure')}
              disabled={submitting}
              aria-label="Unsure"
              style={{
                flex: 1, padding: '0.875rem 0.5rem', minHeight: 44,
                background: 'rgba(244,168,40,0.08)',
                border: '1.5px solid rgba(244,168,40,0.25)',
                borderRadius: 14, cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}
            >
              <LexiArtwork path="flashcards/unsure.svg" width={28} height={28} />
              <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600, color: C.gold, letterSpacing: '0.04em' }}>
                Unsure
              </span>
            </button>

            {/* Got it */}
            <button
              className="lx-press lx-press-lg"
              onClick={() => handleRate('got_it')}
              disabled={submitting}
              aria-label="Got it"
              style={{
                flex: 1.4, padding: '0.875rem 0.5rem', minHeight: 44,
                background: 'rgba(46,204,113,0.08)',
                border: '1.5px solid rgba(46,204,113,0.25)',
                borderRadius: 14, cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}
            >
              <LexiArtwork path="flashcards/got-it.svg" width={28} height={28} />
              <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600, color: C.success, letterSpacing: '0.04em' }}>
                Got it
              </span>
            </button>
          </motion.div>
      )}
      {saveFailed && (
        <p role="alert" style={{ marginTop: '0.75rem', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 500, color: 'var(--color-lx-danger)', textAlign: 'center' }}>
          Couldn&apos;t save — check your connection and tap a rating again.
        </p>
      )}
    </div>
  );
}

// ─── Entry ────────────────────────────────────────────────────────────────────

export default function ReviewScreen({ words, dueCount, weakWords, autoStart = false }: Props) {
  const router = useRouter();
  const [started, setStarted] = useState(autoStart && words.length > 0);

  if (started) {
    return (
      <ReviewSession
        words={words}
        onExit={() => { setStarted(false); router.refresh(); }}
      />
    );
  }
  return (
    <ReviewHub
      dueCount={dueCount}
      weakWords={weakWords}
      canStart={words.length > 0}
      onStart={() => setStarted(true)}
    />
  );
}
