'use client';

/**
 * LexiCore Wrap — 7 screens in LexiCore's own language (dark reading instrument,
 * crimson = action, gold = earned, Cormorant for words, Sora for UI):
 * 1 intro · 2 guess → words mastered · 3 the hard-won word · 4–5 highlights ·
 * 6 archetype · 7 a note from L (templated).
 */

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { LexiWrap as LexiWrapData } from '@/lib/vocab/wrap';
import type { ArchetypeId, WrapCard } from '@/lib/wrap/types';
import StoryFrame, { type StoryApi, type StoryScreen } from '@/components/wrap/StoryFrame';
import { CardVisual, CountUp, formatNum } from '@/components/wrap/bth/Visuals';
import { Emblem } from '@/components/wrap/bth/art';

const LX = {
  base: 'var(--color-lx-base)', surface: 'var(--color-lx-surface)', elevated: 'var(--color-lx-elevated)', border: 'var(--color-lx-border)',
  text: 'var(--color-lx-text-primary)', muted: 'var(--color-lx-text-secondary)', gold: 'var(--color-lx-accent-gold)',
  learning: 'var(--color-lx-mastery-learning)', familiar: 'var(--color-lx-mastery-familiar)', strong: 'var(--color-lx-mastery-strong)', mastered: 'var(--color-lx-success)',
};
const word = { fontFamily: 'var(--font-lexi-word), Georgia, serif' } as const;
const ui = { fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' } as const;
const glow = (c: string, at = '50% 30%') => `radial-gradient(90% 60% at ${at}, color-mix(in srgb, ${c} 20%, transparent), transparent 70%), ${LX.base}`;

function Up({ children, delay = 0, still, className }: { children: React.ReactNode; delay?: number; still?: boolean; className?: string }) {
  return (
    <motion.div className={className} initial={still ? false : { y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 240, damping: 26, delay }}>{children}</motion.div>
  );
}

function Btn({ children, onClick, ghost }: { children: React.ReactNode; onClick: () => void; ghost?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className="min-h-[52px] w-full rounded-[14px] px-5 text-[15px] font-semibold transition-transform active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      style={ghost ? { ...ui, color: LX.muted } : { ...ui, background: LX.text, color: LX.base }}
    >{children}</button>
  );
}

function LMark() {
  return (
    <span className="flex items-center gap-2 text-[13px] font-semibold" style={ui}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/lexicore-logo.png" alt="" className="h-5 w-auto" />
      <span style={{ ...word, fontSize: 17, fontWeight: 700, fontStyle: 'italic' }}>LexiCore Wrap</span>
    </span>
  );
}

/** Noise + one glow — LexiCore's atmosphere. */
function Atmosphere() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.05]"
      style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27128%27 height=%27128%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence baseFrequency=%27.9%27/%3E%3C/filter%3E%3Crect width=%27128%27 height=%27128%27 filter=%27url(%23n)%27/%3E%3C/svg%3E")' }} />
  );
}

const MASTERY = [LX.muted, LX.learning, LX.familiar, LX.strong, LX.mastered];

export default function LexiWrap({ wrap, onClose }: { wrap: LexiWrapData; onClose: () => void }) {
  const max = useMemo(() => Math.max(100, Math.ceil((wrap.mastered * 2.4) / 50) * 50), [wrap.mastered]);
  const [guess, setGuess] = useState(() => Math.round(max / 4 / 10) * 10);
  const [locked, setLocked] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);

  const screens = useMemo<StoryScreen[]>(() => {
    const s: StoryScreen[] = [];
    const words = wrap.words.length ? wrap.words : ['lexicon'];

    // 1 — intro
    s.push({
      key: 'intro', background: LX.base, ink: LX.text,
      render: api => (
        <div className="relative flex h-full flex-col items-center justify-center px-8 text-center">
          <Atmosphere />
          <motion.div className="relative"
            initial={api.reducedMotion ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
            <motion.div className="absolute inset-[-30%] rounded-full" style={{ background: 'none' }}
              animate={api.reducedMotion ? undefined : { scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 3, repeat: Infinity }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lexicore-logo.png" alt="LexiCore" className="relative w-32" />
          </motion.div>
          <Up delay={0.3} still={api.reducedMotion} className="relative mt-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ ...ui, color: LX.muted }}>For {wrap.firstName}</p>
            <h1 className="mt-3 text-[clamp(40px,12vw,54px)] font-bold italic leading-[1.02]" style={word}>Your words,<br />wrapped.</h1>
          </Up>
          <Up delay={0.5} still={api.reducedMotion} className="relative mt-10 flex w-full max-w-[300px] flex-col gap-2">
            <Btn onClick={async () => { await api.startSound(); api.next(); }}>Start with sound</Btn>
            <Btn ghost onClick={api.next}>Start quietly</Btn>
          </Up>
        </div>
      ),
    });

    // 2 — guess → words mastered
    s.push({
      key: 'mastered', duration: locked ? 9 : undefined, background: glow(LX.gold, '50% 20%'), ink: LX.text,
      render: api => !locked ? (
        <div className="relative flex h-full flex-col justify-center gap-6 px-7" style={ui}>
          <Atmosphere />
          <Up still={api.reducedMotion}><p className="text-[13px]" style={{ color: LX.muted }}>Before we tell you…</p></Up>
          <Up delay={0.1} still={api.reducedMotion}><h2 className="text-[clamp(32px,9.5vw,42px)] font-bold leading-[1.05]" style={word}>How many words do you think you&apos;ve truly mastered?</h2></Up>
          <Up delay={0.2} still={api.reducedMotion}>
            <div className="tabular-nums" style={{ ...word, fontWeight: 700, fontSize: 'clamp(68px,22vw,100px)', lineHeight: 1, color: LX.gold }}>{formatNum(guess)}</div>
            <input data-interactive type="range" min={0} max={max} step={5} value={guess} aria-label="Your guess"
              onChange={e => { setGuess(Number(e.target.value)); api.tap(); }} className="mt-4 h-11 w-full" style={{ accentColor: LX.text }} />
          </Up>
          <Up delay={0.3} still={api.reducedMotion}><Btn onClick={() => { setLocked(true); api.reveal(); }}>Lock it in</Btn></Up>
        </div>
      ) : (
        <div className="relative flex h-full flex-col justify-center px-7 pt-10" style={ui}>
          <Atmosphere />
          <p className="text-[13px]" style={{ color: LX.muted }}>You&apos;ve mastered</p>
          <div style={{ ...word, fontWeight: 700, fontSize: 'clamp(84px,28vw,140px)', lineHeight: 0.9, color: LX.gold }}>
            <CountUp to={wrap.mastered} duration={1.8} still={api.reducedMotion} />
          </div>
          <p className="text-[clamp(26px,8vw,34px)] font-bold italic" style={word}>words.</p>
          {/* Flashcards fanning out — their own words */}
          <div className="relative mt-6 h-[150px]" aria-hidden="true">
            {words.slice(0, 5).map((w, i) => (
              <motion.div key={w} className="absolute left-1/2 top-0 flex h-[120px] w-[min(48vw,190px)] items-center justify-center rounded-2xl border px-3 text-center"
                style={{ ...word, fontSize: 24, fontWeight: 700, background: LX.surface, borderColor: LX.border, boxShadow: '0 20px 40px -20px #000', marginLeft: 'calc(min(48vw,190px) / -2)' }}
                initial={api.reducedMotion ? false : { y: 80, rotate: 0, opacity: 0, x: 0 }}
                animate={{ y: Math.abs(i - 2) * 8, rotate: (i - 2) * 9, x: (i - 2) * 34, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 160, damping: 17, delay: 0.6 + i * 0.1 }}
              >{w}</motion.div>
            ))}
          </div>
          <Up delay={1.6} still={api.reducedMotion}>
            <p className="mt-4 text-[15px] leading-snug" style={{ color: LX.muted }}>
              {Math.abs(wrap.mastered - guess) <= Math.max(10, wrap.mastered * 0.12) ? 'Spot on. You know your own mind.'
                : guess < wrap.mastered ? `You guessed ${formatNum(guess)}. You know more than you think you do.`
                : `You guessed ${formatNum(guess)}. And every one of these ${formatNum(wrap.mastered)} is locked in.`}
            </p>
            <div className="mt-4 flex h-1.5 overflow-hidden rounded-full" aria-hidden="true">
              {MASTERY.map((c, i) => (
                <motion.span key={c} className="h-full flex-1 origin-left" style={{ background: c }}
                  initial={api.reducedMotion ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.8 + i * 0.12, duration: 0.4 }} />
              ))}
            </div>
          </Up>
        </div>
      ),
    });

    // 3 — the hard-won word (flips)
    s.push({
      key: 'hardest', duration: 9, background: LX.base, ink: LX.text,
      render: api => (
        <div className="relative flex h-full flex-col justify-center px-7" style={ui}>
          <Atmosphere />
          <Up still={api.reducedMotion}><p className="text-[13px]" style={{ color: LX.muted }}>{wrap.hardest ? 'This one fought back' : 'Your strongest word'}</p></Up>
          <div className="relative mx-auto mt-6 h-[min(42vh,300px)] w-[min(76vw,300px)]" style={{ perspective: 1000 }}>
            <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}
              initial={api.reducedMotion ? false : { rotateY: 0 }} animate={{ rotateY: wrap.hardest ? 180 : 0 }}
              transition={{ delay: 1.6, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[20px] border p-6 text-center" style={{ background: LX.surface, borderColor: LX.border, backfaceVisibility: 'hidden' }}>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LX.muted }}>Flashcard</span>
                <span className="mt-3 break-words font-bold" style={{ ...word, fontSize: 'clamp(36px,11vw,48px)' }}>{wrap.hardest?.word ?? words[0]}</span>
              </div>
              {wrap.hardest && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[20px] border p-6 text-center"
                  style={{ background: 'rgba(46,204,113,.08)', borderColor: 'rgba(46,204,113,.3)', transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                  <span className="rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: LX.mastered, color: LX.base }}>Mastered</span>
                  <span className="font-bold italic" style={{ ...word, fontSize: 'clamp(30px,9vw,40px)' }}>{wrap.hardest.word}</span>
                  <span className="text-[14px]" style={{ color: LX.muted }}>Missed {wrap.hardest.misses} times first.</span>
                </div>
              )}
            </motion.div>
          </div>
          <Up delay={2.4} still={api.reducedMotion}>
            <p className="mt-8 text-center text-[clamp(22px,6.5vw,28px)] font-bold leading-tight" style={word}>
              {wrap.hardest ? 'It beat you more than once. It didn’t get to keep winning.' : 'The word you know best of all.'}
            </p>
          </Up>
        </div>
      ),
    });

    // 4–5 — highlights
    wrap.highlights.forEach((card, i) => {
      const tint = [LX.gold, LX.familiar][i % 2];
      s.push({
        key: `hl-${card.id}`, duration: card.guess && !answer ? undefined : 8, background: glow(tint, i % 2 ? '20% 80%' : '80% 20%'), ink: LX.text,
        render: api => <Highlight card={card} tint={tint} api={api} answer={answer} onAnswer={a => setAnswer(a)} />,
      });
    });

    // 6 — archetype
    s.push({
      key: 'archetype', duration: 10, background: glow(LX.gold, '50% 40%'), ink: LX.text,
      render: api => (
        <div className="relative flex h-full flex-col items-center justify-center px-7 text-center" style={ui}>
          <Atmosphere />
          <Up still={api.reducedMotion}><p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LX.muted }}>Your LexiCore type</p></Up>
          <motion.div className="relative mt-6 flex w-[min(76vw,290px)] flex-col items-center gap-3 rounded-[20px] border p-6"
            style={{ background: 'rgba(244,168,40,.06)', borderColor: 'rgba(244,168,40,.3)' }}
            initial={api.reducedMotion ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }}>
            <div className="h-[150px] w-[150px]"><Emblem id={wrap.archetype.id as ArchetypeId} a={LX.text} b={LX.gold} still={api.reducedMotion} /></div>
            <h2 className="text-[clamp(30px,9vw,38px)] font-bold italic leading-none" style={{ ...word, color: LX.gold }}>{wrap.archetype.name}</h2>
            <div className="flex flex-wrap justify-center gap-1.5">
              {wrap.archetype.traits.map(t => <span key={t} className="rounded-md px-2 py-1 text-[11px] font-semibold" style={{ background: LX.elevated, color: LX.muted }}>{t}</span>)}
            </div>
          </motion.div>
          <Up delay={0.9} still={api.reducedMotion}><p className="mt-8 max-w-[28ch] text-[19px] leading-snug" style={word}>{wrap.archetype.line}</p></Up>
        </div>
      ),
    });

    // 7 — a note from L
    s.push({
      key: 'letter', background: LX.base, ink: LX.text,
      render: api => (
        <div className="relative flex h-full flex-col justify-center px-6 pt-16" style={ui}>
          <Atmosphere />
          <motion.div className="relative rounded-[20px] border p-6" style={{ background: LX.surface, borderColor: 'rgba(244,168,40,.35)' }}
            initial={api.reducedMotion ? false : { y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 130, damping: 18 }}>
            <div className="mb-4 flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/lexicore-logo.png" alt="" className="h-6 w-auto" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LX.gold }}>A note from L</span>
            </div>
            <div className="whitespace-pre-line text-[18px] leading-[1.6]" style={word}>{wrap.letter}</div>
          </motion.div>
          <Up delay={1.2} still={api.reducedMotion} className="mt-6"><Btn onClick={() => { api.success(); onClose(); }}>Back to LexiCore</Btn></Up>
        </div>
      ),
    });
    return s;
  }, [wrap, guess, max, locked, answer, onClose]);

  return (
    <div style={{ ['--wrap-serif' as string]: 'var(--font-lexi-word)' }}>
      <StoryFrame screens={screens} preset="lexi" backdrop="#050505" mark={<LMark />} onClose={onClose} />
    </div>
  );
}

function Highlight({ card, tint, api, answer, onAnswer }: { card: WrapCard; tint: string; api: StoryApi; answer: string | null; onAnswer: (a: string) => void }) {
  const still = api.reducedMotion;
  if (card.guess && !answer) {
    return (
      <div className="relative flex h-full flex-col justify-center gap-5 px-7" style={ui}>
        <Atmosphere />
        <Up still={still}><h2 className="text-[clamp(30px,9vw,38px)] font-bold leading-[1.05]" style={word}>{card.guess.question}</h2></Up>
        <div className="flex flex-col gap-2.5">
          {card.guess.options.map((o, k) => (
            <motion.button key={o} type="button" whileTap={{ scale: 0.97 }}
              className="min-h-[54px] rounded-[14px] border px-5 text-left text-[16px] font-semibold"
              style={{ background: LX.surface, borderColor: LX.border, color: LX.text }}
              initial={still ? false : { x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + k * 0.07 }}
              onClick={() => { onAnswer(o); api.reveal(); }}>{o}</motion.button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="relative flex h-full flex-col px-7 pb-12 pt-[92px]" style={ui}>
      <Atmosphere />
      {card.guess && (
        <Up still={still}><span className="rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: tint, color: LX.base }}>
          {answer === card.guess.answer ? 'You knew it.' : `Close. It was ${card.guess.answer.toLowerCase()}.`}
        </span></Up>
      )}
      <div className="flex flex-1 flex-col justify-center gap-4">
        <Up still={still}><p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LX.muted }}>{card.eyebrow}</p></Up>
        <CardVisual card={card} ink={LX.text} bg={LX.base} accent={tint} still={still} />
        <Up delay={0.5} still={still}><p className="max-w-[26ch] text-[clamp(24px,7vw,30px)] font-bold leading-[1.15]" style={word}>{card.headline}</p></Up>
        {card.detail && <Up delay={0.8} still={still}><p className="text-[15px]" style={{ color: LX.muted }}>{card.detail}</p></Up>}
      </div>
      {card.guess && <button type="button" onClick={api.next} className="ml-auto min-h-[44px] rounded-[12px] px-5 text-[14px] font-semibold" style={{ background: LX.elevated }}>Next</button>}
    </div>
  );
}
