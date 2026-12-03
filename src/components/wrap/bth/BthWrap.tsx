'use client';

/**
 * The central BTH Wrap: start → intro → "how many questions?" guess → reveal →
 * the student's 12 cards → "can we tell you something?" → archetype → letter →
 * shareable summary.
 */

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Share2, RotateCcw, Check } from 'lucide-react';
import type { Wrap, WrapCard } from '@/lib/wrap/types';
import StoryFrame, { type StoryApi, type StoryScreen } from '../StoryFrame';
import { BTH, BthMark, Emblem, markLabel, Pattern, PATTERNS, Peaks, ProductMark } from './art';
import { CardVisual, CountUp, formatNum } from './Visuals';

const serif = { fontFamily: 'var(--font-heading), Georgia, serif' } as const;
const ease = [0.22, 1, 0.36, 1] as const;

interface Theme { bg: string; ink: string; accent: string }
const THEMES: Theme[] = [
  { bg: BTH.red, ink: BTH.cream, accent: BTH.sun },
  { bg: BTH.cream, ink: BTH.red, accent: BTH.crimson },
  { bg: BTH.beige, ink: BTH.deep, accent: BTH.red },
  { bg: BTH.deep, ink: BTH.cream, accent: BTH.sun },
  { bg: BTH.sun, ink: BTH.deep, accent: BTH.red },
  { bg: BTH.clay, ink: BTH.cream, accent: BTH.deep },
];

const ARCH_COLORS: Record<string, [string, string]> = {
  topper: [BTH.sun, BTH.cream], climber: [BTH.beige, BTH.sun], marathoner: [BTH.crimson, BTH.sun],
  sharpshooter: [BTH.sun, BTH.red], wordsmith: [BTH.cream, BTH.red], frontbencher: [BTH.sun, BTH.beige],
  nightowl: [BTH.beige, BTH.cream], allrounder: [BTH.sun, BTH.clay],
};

function Up({ children, delay = 0, still, className, style }: { children: React.ReactNode; delay?: number; still?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <motion.div className={className} style={style}
      initial={still ? false : { y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 240, damping: 26, delay }}
    >{children}</motion.div>
  );
}

function Pill({ children, onClick, ink, bg, wide }: { children: React.ReactNode; onClick: () => void; ink: string; bg: string; wide?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={`min-h-[52px] rounded-full px-6 text-[16px] font-semibold transition-transform active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${wide ? 'w-full' : ''}`}
      style={{ background: ink, color: bg }}
    >{children}</button>
  );
}

export default function BthWrap({ wrap, onClose }: { wrap: Wrap; onClose: () => void }) {
  const maxGuess = useMemo(() => Math.max(1000, Math.ceil((wrap.totalQuestions * 2.2) / 500) * 500), [wrap.totalQuestions]);
  const [guess, setGuess] = useState(() => Math.round(maxGuess / 4 / 50) * 50);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [told, setTold] = useState(false);
  const [shared, setShared] = useState(false);

  const screens = useMemo<StoryScreen[]>(() => {
    const s: StoryScreen[] = [];
    const first = wrap.firstName;

    // 0 — start gate (sound needs a tap)
    s.push({
      key: 'gate', background: BTH.logoMaroon, ink: BTH.cream,
      render: api => (
        <div className="relative flex h-full flex-col items-center justify-center px-8 text-center">
          <Pattern kind="rings" ink={BTH.cream} accent={BTH.sun} still={api.reducedMotion} />
          <motion.img src="/bth_compact_square_maroon.png" alt="BTH, by Vertical Horizon" className="relative w-44"
            initial={api.reducedMotion ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease }} />
          <Up delay={0.3} still={api.reducedMotion} className="relative mt-2">
            <p className="text-[15px] opacity-80">For {first}</p>
            <h1 className="mt-2 text-[clamp(34px,10vw,46px)] font-extrabold leading-[1.02]" style={serif}>Your 2026,<br />wrapped.</h1>
          </Up>
          <Up delay={0.5} still={api.reducedMotion} className="relative mt-10 flex w-full max-w-[300px] flex-col gap-3">
            <Pill ink={BTH.cream} bg={BTH.logoMaroon} wide onClick={async () => { await api.startSound(); api.next(); }}>Start with sound</Pill>
            <button type="button" className="min-h-[44px] text-[15px] font-medium underline-offset-4 opacity-80 hover:underline" onClick={api.next}>Start quietly</button>
          </Up>
        </div>
      ),
    });

    // 1 — intro
    s.push({
      key: 'intro', duration: 6, background: BTH.red, ink: BTH.cream,
      render: api => (
        <div className="relative h-full">
          <Peaks className="absolute inset-0 h-full w-full" ink={BTH.deep} accent={BTH.sun} still={api.reducedMotion} sun={0.15} />
          <div className="relative flex h-full flex-col justify-center px-7 pb-40">
            {wrap.avatarUrl && (
              <Up still={api.reducedMotion}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={wrap.avatarUrl} alt="" className="mb-5 h-20 w-20 rounded-full object-cover ring-4" style={{ ['--tw-ring-color' as string]: BTH.sun }} />
              </Up>
            )}
            <Up delay={0.1} still={api.reducedMotion}><h2 className="text-[clamp(38px,11vw,52px)] font-extrabold leading-[1.02]" style={serif}>Tomorrow is IBA.</h2></Up>
            <Up delay={0.35} still={api.reducedMotion}><p className="mt-4 max-w-[30ch] text-[18px] leading-snug opacity-90">Before you walk in, look at everything you&apos;ve already done, {first}.</p></Up>
          </div>
        </div>
      ),
    });

    // 2 — the guess
    s.push({
      key: 'guess', background: BTH.deep, ink: BTH.cream,
      render: api => (
        <div className="relative h-full">
          <Pattern kind="dots" ink={BTH.cream} accent={BTH.sun} still={api.reducedMotion} />
          <div className="relative flex h-full flex-col justify-center gap-6 px-7">
            <Up still={api.reducedMotion}><p className="text-[15px] opacity-75">Quick guess before we show you</p></Up>
            <Up delay={0.1} still={api.reducedMotion}><h2 className="text-[clamp(28px,8.4vw,38px)] font-extrabold leading-[1.05]" style={serif}>How many questions do you think you answered on VH this year?</h2></Up>
            <Up delay={0.25} still={api.reducedMotion}>
              <div className="tabular-nums" style={{ ...serif, fontWeight: 800, fontSize: 'clamp(64px,20vw,92px)', lineHeight: 1, color: BTH.sun }}>{formatNum(guess)}</div>
              <input data-interactive type="range" min={0} max={maxGuess} step={50} value={guess}
                onChange={e => { setGuess(Number(e.target.value)); api.tap(); }}
                aria-label="Your guess" className="mt-4 h-11 w-full" style={{ accentColor: BTH.sun }} />
              <div className="flex justify-between text-[12px] opacity-60"><span>0</span><span>{formatNum(maxGuess)}</span></div>
            </Up>
            <Up delay={0.35} still={api.reducedMotion}><Pill ink={BTH.cream} bg={BTH.deep} wide onClick={() => { api.reveal(); api.next(); }}>Lock it in</Pill></Up>
          </div>
        </div>
      ),
    });

    // 3 — the reveal
    const total = wrap.totalQuestions;
    const diff = total - guess;
    const verdict = Math.abs(diff) <= Math.max(150, total * 0.12) ? 'Spot on. You know your own work.'
      : diff > 0 ? `You guessed ${formatNum(guess)}. You did more than you gave yourself credit for.`
      : `You guessed ${formatNum(guess)}. Every single one of these was real, though.`;
    s.push({
      key: 'total', duration: 8, background: BTH.sun, ink: BTH.deep,
      render: api => (
        <div className="relative h-full">
          <Pattern kind="sunburst" ink={BTH.deep} accent={BTH.red} still={api.reducedMotion} />
          <div className="relative flex h-full flex-col justify-center px-7">
            <Up still={api.reducedMotion}><p className="text-[16px] font-medium">You answered</p></Up>
            <div className="mt-1" style={{ ...serif, fontWeight: 800, fontSize: 'clamp(72px,24vw,128px)', lineHeight: 0.9, letterSpacing: '-0.03em' }}>
              <CountUp to={total} duration={2.2} still={api.reducedMotion} />
            </div>
            <Up delay={0.4} still={api.reducedMotion}><p className="mt-2 text-[clamp(26px,8vw,34px)] font-extrabold" style={serif}>questions.</p></Up>
            <Up delay={1.6} still={api.reducedMotion}><p className="mt-6 max-w-[30ch] text-[17px] leading-snug">{verdict}</p></Up>
          </div>
        </div>
      ),
    });

    // 4–15 — the 12 cards
    wrap.cards.forEach((card, i) => {
      const t = THEMES[(i + 1) % THEMES.length];
      const base = PATTERNS[(i * 3) % PATTERNS.length];
      const kind = card.visual === 'climb' && base === 'peaks' ? 'arcs' : base;
      s.push({
        key: `card-${card.id}`, duration: card.guess && !answers[card.id] ? undefined : 7.5, background: t.bg, ink: t.ink,
        render: api => <CardScreen card={card} theme={t} pattern={kind} index={i} api={api}
          answer={answers[card.id]} onAnswer={a => setAnswers(prev => ({ ...prev, [card.id]: a }))} />,
      });
    });

    // 16 — the reading
    s.push({
      key: 'reading', background: BTH.deep, ink: BTH.cream,
      render: api => (
        <div className="relative h-full">
          <Pattern kind="scribble" ink={BTH.beige} accent={BTH.sun} still={api.reducedMotion} />
          <div className="relative flex h-full flex-col justify-center gap-6 px-7">
            <Up still={api.reducedMotion}><h2 className="text-[clamp(30px,9vw,40px)] font-extrabold leading-[1.05]" style={serif}>{wrap.reading.setup}</h2></Up>
            {!told ? (
              <Up delay={0.4} still={api.reducedMotion}><Pill ink={BTH.cream} bg={BTH.deep} onClick={() => { setTold(true); api.reveal(); }}>Go on…</Pill></Up>
            ) : (
              <>
                <p className="text-[clamp(21px,6.2vw,26px)] leading-[1.35]" style={serif}>
                  {wrap.reading.statement.split(' ').map((w, k) => (
                    <motion.span key={k} className="inline-block whitespace-pre"
                      initial={api.reducedMotion ? false : { opacity: 0, y: 8, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{ delay: k * 0.07, duration: 0.4 }}>{w} </motion.span>
                  ))}
                </p>
                <Up delay={wrap.reading.statement.split(' ').length * 0.07 + 0.6} still={api.reducedMotion}>
                  <p className="text-[15px] italic opacity-70">…how did we know? We were watching you work.</p>
                  <div className="mt-6"><Pill ink={BTH.cream} bg={BTH.deep} onClick={api.next}>Continue</Pill></div>
                </Up>
              </>
            )}
          </div>
        </div>
      ),
    });

    // 17 — archetype
    const [ea, eb] = ARCH_COLORS[wrap.archetype.id] ?? [BTH.sun, BTH.cream];
    s.push({
      key: 'archetype', duration: 10, background: BTH.red, ink: BTH.cream,
      render: api => (
        <div className="relative flex h-full flex-col items-center justify-center px-7 text-center">
          <Up still={api.reducedMotion}><p className="text-[15px] opacity-80">Your archetype</p></Up>
          <div className="relative mt-5 h-[min(46vh,300px)] w-[min(70vw,250px)]">
            {[[-9, BTH.sun], [7, BTH.beige]].map(([rot, c], k) => (
              <motion.div key={k} className="absolute inset-0 rounded-[22px]" style={{ background: c as string }}
                initial={api.reducedMotion ? false : { rotate: 0, opacity: 0 }} animate={{ rotate: rot as number, opacity: 1 }} transition={{ delay: 0.5 + k * 0.1, type: 'spring', stiffness: 120, damping: 14 }} />
            ))}
            <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[22px] p-5" style={{ background: BTH.deep }}
              initial={api.reducedMotion ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }}>
              <div className="h-[48%] w-[80%]"><Emblem id={wrap.archetype.id} a={ea} b={eb} still={api.reducedMotion} /></div>
              <h2 className="text-[clamp(26px,8vw,32px)] font-extrabold leading-none" style={{ ...serif, color: BTH.sun }}>{wrap.archetype.name}</h2>
              <div className="flex flex-wrap justify-center gap-1.5">
                {wrap.archetype.traits.map(tr => <span key={tr} className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: 'rgba(250,245,239,.12)' }}>{tr}</span>)}
              </div>
            </motion.div>
          </div>
          <Up delay={1} still={api.reducedMotion}><p className="mt-8 max-w-[30ch] text-[18px] leading-snug" style={serif}>{wrap.archetype.line}</p></Up>
        </div>
      ),
    });

    // 18 — the letter
    s.push({
      key: 'letter', background: BTH.red, ink: BTH.cream,
      render: api => (
        <div className="relative h-full">
          <Peaks className="absolute inset-0 h-full w-full" ink={BTH.deep} accent={BTH.sun} still={api.reducedMotion} sun={1} />
          <div className="relative flex h-full flex-col justify-start px-6 pb-8 pt-[min(96px,13dvh)]">
            <motion.div className="min-h-0 overflow-y-auto rounded-[22px] p-6 shadow-2xl" style={{ background: BTH.cream, color: BTH.deep }}
              initial={api.reducedMotion ? false : { y: 60, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.6, type: 'spring', stiffness: 120, damping: 18 }}>
              <div className="flex flex-col gap-[0.9em] whitespace-pre-line text-[clamp(15px,2.4dvh,17px)] leading-[1.45]" style={serif}>
                {wrap.letter.split('\n\n').map((para, i) => (
                  <p key={i} className={i === 0 ? 'text-[1.12em] font-bold leading-[1.3]' : undefined}>{para}</p>
                ))}
              </div>
            </motion.div>
            <Up delay={1.6} still={api.reducedMotion} className="mt-6 flex shrink-0 justify-center">
              <Pill ink={BTH.cream} bg={BTH.red} onClick={() => { api.success(); api.next(); }}>One last thing</Pill>
            </Up>
          </div>
        </div>
      ),
    });

    // 19 — summary / share
    s.push({
      key: 'summary', background: BTH.logoMaroon, ink: BTH.cream,
      render: api => (
        <div className="relative flex h-full flex-col items-center justify-center px-6">
          <motion.div className="relative w-full max-w-[340px] overflow-hidden rounded-[24px] p-6" style={{ background: BTH.cream, color: BTH.deep }}
            initial={api.reducedMotion ? false : { scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }}>
            <Peaks className="absolute inset-x-0 bottom-0 h-[45%] w-full" ink={BTH.beige} accent={BTH.red} still />
            <div className="relative">
              <div className="flex items-center gap-3">
                {wrap.avatarUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={wrap.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
                  : <span className="grid h-14 w-14 place-items-center rounded-full text-2xl font-bold" style={{ ...serif, background: BTH.red, color: BTH.cream }}>{first[0]}</span>}
                <div>
                  <p className="text-[20px] font-extrabold leading-tight" style={serif}>{first}</p>
                  <p className="text-[13px] font-semibold" style={{ color: BTH.red }}>{wrap.archetype.name}</p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
                {wrap.summary.map(x => (
                  <div key={x.label}>
                    <dt className="text-[12px] font-medium opacity-70">{x.label}</dt>
                    <dd className="break-words font-extrabold leading-tight" style={{ ...serif, fontSize: x.value.length > 9 ? 18 : x.value.length > 6 ? 22 : 26 }}>{x.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex items-center justify-between text-[11px] font-semibold opacity-80">
                <span>BTH Wrap 2026</span><span>vh-beyondthehorizons.org</span>
              </div>
            </div>
          </motion.div>
          <div className="mt-6 flex w-full max-w-[340px] gap-3">
            <button type="button" onClick={async () => {
              const text = `My 2026 BTH Wrap: ${wrap.archetype.name}. ${wrap.summary.map(x => `${x.label}: ${x.value}`).join(' · ')}`;
              try {
                if (navigator.share) await navigator.share({ title: 'My BTH Wrap', text });
                else await navigator.clipboard.writeText(text);
                setShared(true); api.success();
              } catch { /* dismissed */ }
            }} className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-semibold" style={{ background: BTH.cream, color: BTH.logoMaroon }}>
              {shared ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}{shared ? 'Shared' : 'Share'}
            </button>
            <button type="button" onClick={() => api.goTo(1)} aria-label="Watch again" className="grid min-h-[52px] w-[52px] place-items-center rounded-full border border-white/30">
              <RotateCcw className="h-5 w-5" />
            </button>
          </div>
          <button type="button" onClick={onClose} className="mt-4 min-h-[44px] text-[15px] font-medium opacity-80 hover:underline">Done</button>
        </div>
      ),
    });
    return s;
  }, [wrap, guess, maxGuess, answers, told, shared, onClose]);

  return <StoryFrame screens={screens} preset="bth" backdrop={BTH.deep} mark={<BthMark />} onClose={onClose} />;
}

function CardScreen({ card, theme: t, pattern, index, api, answer, onAnswer }: {
  card: WrapCard; theme: Theme; pattern: (typeof PATTERNS)[number]; index: number; api: StoryApi; answer?: string; onAnswer: (a: string) => void;
}) {
  const still = api.reducedMotion;
  if (card.guess && !answer) {
    return (
      <div className="relative h-full">
        <Pattern kind={pattern} ink={t.ink} accent={t.accent} still={still} seed={index} />
        <div className="relative flex h-full flex-col justify-center gap-5 px-7 pt-16">
          <Up still={still}><ProductMark mark={card.mark} ink={t.ink} bg={t.bg} /></Up>
          <Up delay={0.1} still={still}><h2 className="text-[clamp(28px,8.4vw,36px)] font-extrabold leading-[1.06]" style={serif}>{card.guess.question}</h2></Up>
          <div className="mt-2 flex flex-col gap-2.5">
            {card.guess.options.map((o, k) => (
              <motion.button key={o} type="button"
                className="min-h-[54px] rounded-2xl border-2 px-5 text-left text-[17px] font-semibold transition-colors"
                style={{ borderColor: t.ink, color: t.ink }}
                whileTap={{ scale: 0.97 }}
                initial={still ? false : { x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.25 + k * 0.07 }}
                onClick={() => { onAnswer(o); api.reveal(); }}
              >{o}</motion.button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  const right = card.guess && answer === card.guess.answer;
  return (
    <div className="relative h-full">
      <Pattern kind={pattern} ink={t.ink} accent={t.accent} still={still} seed={index} />
      <div className="relative flex h-full flex-col px-7 pb-12 pt-[88px]">
        <Up still={still}><ProductMark mark={card.mark} ink={t.ink} bg={t.bg} /></Up>
        {card.guess && (
          <Up delay={0.05} still={still}>
            <p className="mt-3 inline-block rounded-full px-3 py-1 text-[13px] font-bold" style={{ background: t.accent, color: t.bg }}>
              {right ? 'You knew it.' : `Close. It was ${card.guess.answer}.`}
            </p>
          </Up>
        )}
        <div className="flex flex-1 flex-col justify-center gap-4">
          {/* Skip the eyebrow when it only repeats the product pill above */}
          {card.eyebrow.toLowerCase() !== markLabel(card.mark).toLowerCase() && (
            <Up delay={0.05} still={still}><p className="text-[15px] font-semibold opacity-80">{card.eyebrow}</p></Up>
          )}
          <CardVisual card={card} ink={t.ink} bg={t.bg} accent={t.accent} still={still} />
          <Up delay={0.5} still={still}><p className="max-w-[28ch] text-[clamp(22px,6.6vw,28px)] font-bold leading-[1.15]" style={serif}>{card.headline}</p></Up>
          {card.detail && <Up delay={0.8} still={still}><p className="max-w-[32ch] text-[16px] leading-snug opacity-85">{card.detail}</p></Up>}
        </div>
        {card.guess && (
          <div className="flex justify-end"><button type="button" onClick={api.next} className="min-h-[44px] rounded-full px-5 text-[15px] font-semibold" style={{ background: t.ink, color: t.bg }}>Next</button></div>
        )}
      </div>
    </div>
  );
}
