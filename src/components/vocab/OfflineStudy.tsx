'use client';

/**
 * Offline flashcard session (spec 5.1): a short run through the downloaded exam bundle using the normal card.
 * Every rating goes to the local outbox (no network needed); the sync layer replays it. Works online too.
 * Points and badges are intentionally server-authoritative, so nothing is awarded here.
 */
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import LivingFlashcard, { type LivingCardWord } from '@/components/vocab/LivingFlashcard';
import { DEFAULT_CARD_PREFS } from '@/lib/vocab/card-prefs';
import { OUTBOX_CHANGED, queueOfflineRating } from '@/lib/vocab/offline/ui';
import { lxFs } from '@/lib/vocab/ui';
import type { BundleWord } from '@/lib/vocab/offline/core';

const SESSION_SIZE = 15;
const UI_FONT = { fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' } as const;
type Rating = 'got_it' | 'unsure' | 'missed_it';
const RATINGS: { id: Rating; label: string }[] = [
  { id: 'missed_it', label: 'Missed it' },
  { id: 'unsure', label: 'Unsure' },
  { id: 'got_it', label: 'Got it' },
];

function toCard(w: BundleWord): LivingCardWord {
  return {
    id: w.id, word: w.word, definition: w.definition, partOfSpeech: w.partOfSpeech || null, synonyms: w.synonyms,
    exampleSentence: w.exampleSentence || null,
    enrichment: {
      ipaUk: w.ipaUk, ipaUs: w.ipaUs, audioUkUrl: null, audioUsUrl: null, cefrLevel: null, register: null,
      wordFamily: {}, collocations: w.collocations, senses: [], translations: {},
    },
  };
}

function sample(words: BundleWord[], n: number): BundleWord[] {
  const a = [...words];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

export default function OfflineStudy({ examId, refreshKey }: { examId: number; refreshKey: number }) {
  const reduce = useReducedMotion() ?? false;
  const [deck, setDeck] = useState<BundleWord[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const start = useCallback(async () => {
    const { getBundle } = await import('@/lib/vocab/offline/client-store');
    const b = await getBundle(examId);
    setDeck(b ? sample(b.words, SESSION_SIZE) : []);
    setIndex(0); setFlipped(false);
  }, [examId]);

  useEffect(() => { void start(); }, [start, refreshKey]);

  if (deck === null) return <p role="status" className="m-0 text-sm text-lx-text-muted" style={UI_FONT}>Loading your words…</p>;
  if (deck.length === 0) return <p className="m-0 text-sm text-lx-text-secondary" style={UI_FONT}>Download this exam above to study offline.</p>;

  if (index >= deck.length) {
    return (
      <div className="flex flex-col items-start gap-3" style={UI_FONT}>
        <p className="m-0 text-lx-text-primary" style={{ fontSize: lxFs('1.0625rem') }}>That&rsquo;s {deck.length} cards. Your ratings will sync when you are online.</p>
        <button type="button" onClick={() => void start()} className="min-h-11 rounded-xl bg-lx-text-primary px-4 text-sm font-semibold text-lx-base">Study {SESSION_SIZE} more</button>
      </div>
    );
  }

  const word = deck[index];
  async function rate(rating: Rating) {
    await queueOfflineRating(word.id, rating);
    window.dispatchEvent(new Event(OUTBOX_CHANGED));
    setFlipped(false);
    setIndex((i) => i + 1);
  }

  return (
    <div className="flex flex-col gap-3" style={UI_FONT}>
      <p className="m-0 text-lx-text-muted" style={{ fontSize: lxFs('0.8125rem') }}>Card {index + 1} of {deck.length}</p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={word.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0.1 : 0.2 }}>
          <LivingFlashcard
            word={toCard(word)} prefs={DEFAULT_CARD_PREFS} isFlipped={flipped}
            onFlip={() => setFlipped(true)} onFlipBack={() => setFlipped(false)} reduce={reduce}
          />
        </motion.div>
      </AnimatePresence>
      {flipped ? (
        <div className="grid grid-cols-3 gap-2">
          {RATINGS.map((r) => (
            <button key={r.id} type="button" onClick={() => void rate(r.id)} className="min-h-12 rounded-xl border border-lx-border bg-lx-surface px-2 text-sm font-semibold text-lx-text-primary">
              {r.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="m-0 text-center text-lx-text-muted" style={{ fontSize: lxFs('0.8125rem') }}>Tap the card to reveal, then rate yourself</p>
      )}
    </div>
  );
}
