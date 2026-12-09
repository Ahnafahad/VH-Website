'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import DemoSlideLayout from '../DemoSlideLayout';
import PulseRing from '../PulseRing';
import DemoInstruction from '../DemoInstruction';
import { lxFs } from '@/lib/vocab/ui';
import { T, riseIn, useLxReducedMotion } from '@/lib/vocab/motion';

const STEPS = [
  { label: 'Flashcards', color: 'var(--color-lx-study)' },
  { label: 'Quiz',       color: 'var(--color-lx-accent-gold)' },
  { label: 'Complete',   color: 'var(--color-lx-success)' },
];

interface Props { onNext: () => void; stepLabel: string }

export default function SlideCompletion({ onNext, stepLabel }: Props) {
  const [completedStep, setCompletedStep] = useState(-1);
  const allDone = completedStep >= 2;
  const reduced = useLxReducedMotion();

  const advanceStep = () => {
    if (completedStep < 2) setCompletedStep(s => s + 1);
  };

  return (
    <DemoSlideLayout
      icon={<CheckCircle2 size={22} />}
      label="Progression"
      title="The Learning Cycle"
      description="Each theme follows a clear path: study the flashcards, pass the quiz, theme complete. Completing themes unlocks the next unit."
      subtext="Students who complete themes in order retain 40% more than those who skip around randomly."
      ctaLabel="Next"
      ctaDisabled={!allDone}
      onCta={onNext}
      stepLabel={stepLabel}
    >
      <div className="flex w-full flex-col items-center gap-4">
        {/* Top instruction bar */}
        <DemoInstruction
          activeText="Tap the next circle to advance"
          doneText="Theme by theme, you'll cover the entire word bank"
          done={allDone}
          progress={`Step ${completedStep + 2} of 3`}
        />

        {/* Progress steps */}
        <div className="flex items-center gap-0">
          {STEPS.map((step, i) => (
            <div key={step.label} className="flex items-center">
              {/* Step circle */}
              <button
                onClick={i === completedStep + 1 ? advanceStep : undefined}
                className="lx-press relative flex flex-col items-center gap-1.5"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: i === completedStep + 1 ? 'pointer' : 'default',
                  padding: '0 4px',
                }}
              >
                {/* PulseRing on the next step circle */}
                <div className="relative">
                  <PulseRing active={i === completedStep + 1} shape="9999px" />
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2"
                    style={{
                      background: i <= completedStep ? step.color : 'var(--color-lx-elevated)',
                      borderColor: i <= completedStep ? step.color : 'var(--color-lx-border)',
                      transition: 'background var(--lx-dur-quick) var(--lx-ease-out), border-color var(--lx-dur-quick) var(--lx-ease-out)',
                    }}
                  >
                    {i <= completedStep ? (
                      <div key="check" className="lx-anim-pop-in">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      </div>
                    ) : (
                      <span
                        key="num"
                        style={{
                          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                          fontSize: lxFs('0.7rem'),
                          fontWeight: 600,
                          color: 'var(--color-lx-text-muted)',
                        }}
                      >
                        {i + 1}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  style={{
                    fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                    fontSize: lxFs('0.58rem'),
                    fontWeight: 500,
                    color: i <= completedStep ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-muted)',
                    transition: 'color var(--lx-dur-quick) var(--lx-ease-out)',
                  }}
                >
                  {step.label}
                </span>
              </button>

              {/* Connecting line */}
              {i < STEPS.length - 1 && (
                <div className="relative mx-1 h-0.5 w-8">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'var(--color-lx-border)' }}
                  />
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: i < completedStep ? 1 : 0 }}
                    transition={T.base}
                    style={{
                      background: STEPS[i].color,
                      transformOrigin: 'left',
                    }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Confetti burst on completion */}
        <AnimatePresence>
          {allDone && (
            <motion.div
              {...riseIn(reduced)}
              className="flex flex-col items-center gap-1"
            >
              <div className="lx-anim-pop-in" style={{ fontSize: lxFs('1.5rem'), lineHeight: 1 }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-lx-success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <span
                style={{
                  fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                  fontSize: lxFs('0.7rem'),
                  fontWeight: 600,
                  color: 'var(--color-lx-success)',
                }}
              >
                Theme Complete!
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DemoSlideLayout>
  );
}
