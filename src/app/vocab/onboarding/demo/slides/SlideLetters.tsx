'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CaseSensitive } from 'lucide-react';
import DemoSlideLayout from '../DemoSlideLayout';
import PulseRing from '../PulseRing';
import DemoInstruction from '../DemoInstruction';
import { lxFs } from '@/lib/vocab/ui';
import { cardEnter, useLxReducedMotion } from '@/lib/vocab/motion';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'M'];
const SAMPLE_WORDS = [
  { word: 'magnate',    mastery: 'strong',   color: 'var(--color-lx-mastery-familiar)' },
  { word: 'mercenary',  mastery: 'learning', color: 'var(--color-lx-mastery-learning)' },
  { word: 'munificent', mastery: 'new',      color: 'var(--color-lx-text-muted)' },
];

interface Props { onNext: () => void; stepLabel: string }

export default function SlideLetters({ onNext, stepLabel }: Props) {
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const unlocked = selectedLetter !== null;
  const reduced = useLxReducedMotion();

  return (
    <DemoSlideLayout
      icon={<CaseSensitive size={22} />}
      label="Alphabetical"
      title="Study by Letter"
      description="Need to quickly find a word from a practice test? Browse alphabetically. Each word shows its mastery level — new, learning, or strong."
      subtext="Perfect for last-minute review before exam day. Filter to 'learning' words to target your weak spots."
      ctaLabel="Next"
      ctaDisabled={!unlocked}
      onCta={onNext}
      stepLabel={stepLabel}
    >
      <div className="flex w-full flex-col items-center gap-3">
        {/* Top instruction bar */}
        <DemoInstruction
          activeText="Tap the highlighted letter M"
          doneText="Quick lookup — perfect for last-minute review"
          done={unlocked}
        />

        <AnimatePresence initial={false}>
          {!selectedLetter ? (
            <motion.div
              key="grid"
              className="grid grid-cols-3 gap-2"
            >
              {LETTERS.map(letter => (
                <div key={letter} className="relative">
                  {letter === 'M' && <PulseRing active={!unlocked} shape="0.5rem" />}
                  <button
                    onClick={() => setSelectedLetter(letter)}
                    className="lx-press flex h-11 w-11 items-center justify-center rounded-lg"
                    style={{
                      background: letter === 'M'
                        ? 'var(--color-lx-elevated)'
                        : 'var(--color-lx-elevated)',
                      border: `1px solid ${letter === 'M' ? 'var(--color-lx-text-primary)' : 'var(--color-lx-border)'}`,
                      cursor: 'pointer',
                      fontFamily: "var(--font-lexi-word), Georgia, serif",
                      fontSize: lxFs('1.1rem'),
                      fontWeight: 600,
                      color: letter === 'M'
                        ? 'var(--color-lx-text-primary)'
                        : 'var(--color-lx-text-secondary)',
                    }}
                  >
                    {letter}
                  </button>
                </div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="words"
              {...cardEnter(reduced)}
              className="flex w-full flex-col gap-2"
            >
              {/* Letter header */}
              <div className="flex items-center gap-2 mb-1">
                <button
                  onClick={() => setSelectedLetter(null)}
                  className="lx-press flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{
                    background: 'var(--color-lx-elevated)',
                    border: '1px solid var(--color-lx-border)',
                    cursor: 'pointer',
                    color: 'var(--color-lx-text-muted)',
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                </button>
                <span
                  style={{
                    fontFamily: "var(--font-lexi-word), Georgia, serif",
                    fontSize: lxFs('1.3rem'),
                    fontWeight: 700,
                    fontStyle: 'italic',
                    color: 'var(--color-lx-text-primary)',
                  }}
                >
                  {selectedLetter}
                </span>
              </div>

              {/* Word list */}
              {SAMPLE_WORDS.map(w => (
                <div
                  key={w.word}
                  className="flex items-center justify-between rounded-lg px-3 py-2"
                  style={{
                    background: 'var(--color-lx-elevated)',
                    border: '1px solid var(--color-lx-border)',
                  }}
                >
                  <span
                    className="lx-word"
                    style={{
                      fontFamily: "var(--font-lexi-word), Georgia, serif",
                      fontSize: lxFs('0.95rem'),
                      fontStyle: 'italic',
                      color: 'var(--color-lx-text-primary)',
                    }}
                  >
                    {w.word}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5"
                    style={{
                      fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                      fontSize: lxFs('0.5rem'),
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: w.color,
                      background: `${w.color}15`,
                      border: `1px solid ${w.color}30`,
                    }}
                  >
                    {w.mastery}
                  </span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DemoSlideLayout>
  );
}
