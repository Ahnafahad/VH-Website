'use client';

import { useEffect, useRef } from 'react';
import { animate, motion } from 'motion/react';
import type { WrapCard } from '@/lib/wrap/types';

const ease = [0.22, 1, 0.36, 1] as const;
const serif = { fontFamily: 'var(--wrap-serif, var(--font-heading)), Georgia, serif' };

export function formatNum(n: number, decimals = 0) {
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Counts from `from` to `to`; writes straight to the DOM so it never re-renders. */
export function CountUp({ to, from = 0, decimals = 0, prefix = '', suffix = '', duration = 1.4, still, delay = 0.15 }: {
  to: number; from?: number; decimals?: number; prefix?: string; suffix?: string; duration?: number; still?: boolean; delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (v: number) => { el.textContent = `${prefix}${formatNum(v, decimals)}${suffix}`; };
    if (still) { write(to); return; }
    write(from);
    const c = animate(from, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: write });
    return () => c.stop();
  }, [to, from, decimals, prefix, suffix, duration, still, delay]);
  return <span ref={ref} className="tabular-nums">{`${prefix}${formatNum(still ? to : from, decimals)}${suffix}`}</span>;
}

interface VisualProps { card: WrapCard; ink: string; bg: string; accent: string; still?: boolean }

export function CardVisual({ card, ink, bg, accent, still }: VisualProps) {
  switch (card.visual) {
    case 'count': return <BigNumber card={card} ink={ink} accent={accent} still={still} />;
    case 'rank': return <Rank card={card} ink={ink} bg={bg} accent={accent} still={still} />;
    case 'climb': return <Climb card={card} ink={ink} accent={accent} still={still} />;
    case 'ring': return <Ring card={card} ink={ink} accent={accent} still={still} />;
    case 'stack': return <Stack card={card} ink={ink} bg={bg} accent={accent} still={still} />;
    case 'bars': return <Bars card={card} ink={ink} accent={accent} still={still} />;
    case 'tiles': return <Tiles card={card} ink={ink} accent={accent} still={still} />;
    case 'clock': return <Clock card={card} ink={ink} accent={accent} still={still} />;
    case 'word': return <Word card={card} ink={ink} accent={accent} still={still} />;
  }
}

function heroSize(text: string) {
  const len = text.length;
  return len <= 3 ? 'clamp(96px, 34vw, 168px)' : len <= 5 ? 'clamp(80px, 26vw, 136px)' : len <= 7 ? 'clamp(64px, 20vw, 108px)' : 'clamp(48px, 15vw, 84px)';
}

function BigNumber({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  const size = heroSize(card.value);
  const n = card.numeric;
  return (
    <div className="relative leading-[0.85]" style={{ ...serif, fontWeight: 800, fontSize: size, letterSpacing: '-0.03em' }}>
      {/* Echo outlines, like a stamp pressed twice */}
      {[2, 1].map(k => (
        <motion.span
          key={k} aria-hidden="true" className="absolute left-0 top-0"
          style={{ WebkitTextStroke: `1.5px ${k === 2 ? accent : ink}`, color: 'transparent', opacity: 0.5 }}
          initial={still ? false : { x: 0, y: 0, opacity: 0 }} animate={{ x: k * 8, y: k * 8, opacity: 0.5 }} transition={{ delay: 1.2, duration: 0.6, ease }}
        >{card.value}</motion.span>
      ))}
      <span className="relative">
        {n !== undefined ? <CountUp to={n} decimals={card.decimals} prefix={card.prefix} suffix={card.suffix} still={still} /> : card.value}
      </span>
    </div>
  );
}

function Rank({ card, ink, bg, accent, still }: VisualProps) {
  const r = card.numeric ?? 1;
  const podium = r <= 3.5;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative grid aspect-square w-[min(62vw,250px)] place-items-center">
        <motion.svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true"
          animate={still ? undefined : { rotate: 360 }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}>
          <circle cx={100} cy={100} r={92} fill="none" stroke={ink} strokeWidth={3} strokeDasharray="6 9" />
          {Array.from({ length: 36 }, (_, i) => (
            <line key={i} x1={100} y1={2} x2={100} y2={i % 3 ? 10 : 16} stroke={accent} strokeWidth={2} transform={`rotate(${i * 10} 100 100)`} />
          ))}
        </motion.svg>
        <motion.div
          className="grid aspect-square w-[78%] place-items-center rounded-full"
          style={{ background: ink, color: bg }}
          initial={still ? false : { scale: 2.2, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.25 }}
        >
          <span style={{ ...serif, fontWeight: 800, fontSize: card.value.length > 3 ? 'clamp(54px,16vw,72px)' : 'clamp(72px,22vw,96px)', lineHeight: 1 }}>
            <CountUp to={r} from={Math.max(r + 9, r * 4)} decimals={card.decimals} prefix="#" still={still} duration={1.2} />
          </span>
        </motion.div>
      </div>
      {podium && (
        <div className="flex items-end gap-2" aria-hidden="true">
          {[2, 1, 3].map((p, i) => (
            <motion.div key={p}
              className="grid w-14 place-items-start justify-center rounded-t-lg pt-1 text-sm font-bold"
              style={{ height: [44, 64, 32][i], background: Math.round(r) === p ? accent : ink, color: bg, opacity: Math.round(r) === p ? 1 : 0.35 }}
              initial={still ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.9 + i * 0.1, duration: 0.5, ease }}
            >{p}</motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function Climb({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  const s = card.series && card.series.length >= 2 ? card.series : [0, card.numeric ?? 1];
  const W = 320, H = 170, min = Math.min(...s), max = Math.max(...s), span = max - min || 1;
  const pts = s.map((v, i) => [10 + (i * (W - 20)) / (s.length - 1), H - 14 - ((v - min) / span) * (H - 40)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${W - 10} ${H} L10 ${H} Z`;
  return (
    <div>
      <div style={{ ...serif, fontWeight: 800, fontSize: heroSize(card.value), lineHeight: 0.85, letterSpacing: '-0.03em' }}>
        {card.numeric !== undefined ? <CountUp to={card.numeric} decimals={card.decimals} prefix={card.prefix} suffix={card.suffix} still={still} /> : card.value}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full overflow-visible" aria-hidden="true">
        <motion.path d={area} fill={ink} initial={still ? false : { opacity: 0 }} animate={{ opacity: 0.14 }} transition={{ delay: 1, duration: 0.8 }} />
        <motion.path d={line} fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"
          initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.3, ease }} />
        {pts.map(([x, y], i) => (
          <motion.circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 8 : 5} fill={i === pts.length - 1 ? accent : ink}
            initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + (1.6 * i) / Math.max(1, pts.length - 1), type: 'spring', stiffness: 400, damping: 15 }} />
        ))}
      </svg>
      {card.labels && card.labels.length === s.length && s.length <= 8 && (
        <div className="mt-1 flex justify-between text-[11px] font-medium opacity-70">
          <span>{card.labels[0]}</span><span>{card.labels[card.labels.length - 1]}</span>
        </div>
      )}
    </div>
  );
}

function Ring({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  const p = Math.max(0, Math.min(100, card.numeric ?? 0));
  return (
    <div className="relative mx-auto grid aspect-square w-[min(64vw,260px)] place-items-center">
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={100} cy={100} r={84} fill="none" stroke={ink} strokeOpacity={0.15} strokeWidth={22} />
        <motion.circle cx={100} cy={100} r={84} fill="none" stroke={accent} strokeWidth={22} strokeLinecap="round"
          initial={still ? false : { pathLength: 0 }} animate={{ pathLength: p / 100 }} transition={{ duration: 1.6, delay: 0.2, ease }} />
        {Array.from({ length: 50 }, (_, i) => (
          <line key={i} x1={100} y1={4} x2={100} y2={9} stroke={ink} strokeOpacity={0.35} strokeWidth={1.5} transform={`rotate(${i * 7.2} 100 100)`} />
        ))}
      </svg>
      <span style={{ ...serif, fontWeight: 800, fontSize: 'clamp(56px,18vw,80px)', lineHeight: 1 }}>
        <CountUp to={p} suffix="%" still={still} duration={1.6} />
      </span>
    </div>
  );
}

function Stack({ card, ink, bg, accent, still }: VisualProps) {
  const labels = (card.labels ?? []).filter(Boolean).slice(0, 5);
  return (
    <div>
      <div style={{ ...serif, fontWeight: 800, fontSize: heroSize(card.value), lineHeight: 0.85, letterSpacing: '-0.03em' }}>
        {card.numeric !== undefined ? <CountUp to={card.numeric} decimals={card.decimals} still={still} /> : card.value}
      </div>
      <div className="mt-4 flex flex-col gap-1.5" aria-hidden="true">
        {labels.map((l, i) => (
          <motion.div key={`${l}-${i}`}
            className="w-max max-w-full truncate px-3 py-0.5"
            style={{ ...serif, fontWeight: 800, fontStyle: 'italic', fontSize: 'clamp(22px,7vw,32px)', lineHeight: 1.15, background: i === 0 ? accent : ink, color: i === 0 ? ink : bg, marginLeft: `${(i % 3) * 6}%`, rotate: `${i % 2 ? 1.5 : -1.5}deg` }}
            initial={still ? false : { x: i % 2 ? 120 : -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.5 + i * 0.09 }}
          >{l}</motion.div>
        ))}
      </div>
    </div>
  );
}

function Bars({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  const s = card.series?.length ? card.series : [0.92, 0.58, 0.81, 0.47, 0.7, 0.36];
  const max = Math.max(...s);
  return (
    <div>
      <div style={{ ...serif, fontWeight: 800, fontSize: heroSize(card.value), lineHeight: 0.85, letterSpacing: '-0.03em' }}>
        {card.numeric !== undefined ? <CountUp to={card.numeric} decimals={card.decimals} still={still} /> : card.value}
      </div>
      <div className="mt-5 flex flex-col gap-2" aria-hidden="true">
        {s.map((v, i) => (
          <motion.div key={i} className="h-4 origin-left rounded-full" style={{ width: `${(v / max) * 100}%`, background: i === 0 ? accent : ink, opacity: i === 0 ? 1 : 0.75 - i * 0.08 }}
            initial={still ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, delay: 0.4 + i * 0.08, ease }} />
        ))}
      </div>
    </div>
  );
}

function Tiles({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  // The number carries the total; the grid is a picture of it, so keep it to 4 rows at most.
  const all = card.series?.length ? card.series : Array.from({ length: Math.max(1, Math.round(card.numeric ?? 1)) }, () => 1);
  const s = all.slice(-32);
  const labelled = card.labels && card.labels.length === s.length && s.length <= 10;
  const cols = labelled ? Math.min(5, s.length) : s.length <= 12 ? 4 : s.length <= 20 ? 5 : 8;
  return (
    <div>
      <div style={{ ...serif, fontWeight: 800, fontSize: heroSize(card.value + (card.suffix ?? '')), lineHeight: 0.85, letterSpacing: '-0.03em' }}>
        {card.numeric !== undefined ? <CountUp to={card.numeric} decimals={card.decimals} prefix={card.prefix} suffix={card.suffix} still={still} /> : card.value}
      </div>
      <div className="mt-5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-hidden="true">
        {s.map((lit, i) => (
          <motion.div key={i}
            className="grid aspect-square place-items-center rounded-md text-[10px] font-bold leading-tight"
            style={{ background: lit ? accent : ink, opacity: lit ? 1 : 0.2, color: ink, perspective: 400 }}
            initial={still ? false : { rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: lit ? 1 : 0.2 }}
            transition={{ duration: 0.45, delay: 0.3 + i * Math.min(0.05, 1.2 / s.length) }}
          >{labelled ? card.labels![i].replace(/^.*?(\d+)$/, '$1') : null}</motion.div>
        ))}
      </div>
    </div>
  );
}

function Clock({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  const h = card.numeric ?? 0;
  const night = h >= 19 || h < 6;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative aspect-square w-[min(60vw,240px)]">
        <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
          <circle cx={100} cy={100} r={94} fill={ink} opacity={0.1} />
          {Array.from({ length: 24 }, (_, i) => (
            <line key={i} x1={100} y1={10} x2={100} y2={i % 6 ? 18 : 26} stroke={ink} strokeWidth={i % 6 ? 2 : 4} transform={`rotate(${i * 15} 100 100)`} opacity={0.6} />
          ))}
          <motion.g style={{ transformOrigin: '100px 100px' }} initial={still ? false : { rotate: 0 }} animate={{ rotate: h * 15 }} transition={{ duration: 2, ease }}>
            <line x1={100} y1={100} x2={100} y2={28} stroke={accent} strokeWidth={7} strokeLinecap="round" />
          </motion.g>
          <circle cx={100} cy={100} r={9} fill={accent} />
          <text x={100} y={150} textAnchor="middle" fontSize={22} fill={ink} opacity={0.8}>{night ? '☾' : '☀'}</text>
        </svg>
      </div>
      <div style={{ ...serif, fontWeight: 800, fontSize: 'clamp(60px,20vw,92px)', lineHeight: 0.9 }}>{card.value}</div>
    </div>
  );
}

function Word({ card, ink, accent, still }: Omit<VisualProps, 'bg'>) {
  const letters = Array.from(card.value);
  const size = card.value.length <= 6 ? 'clamp(64px,20vw,104px)' : card.value.length <= 10 ? 'clamp(48px,14vw,76px)' : 'clamp(36px,10vw,56px)';
  return (
    <div>
      <div className="break-words" style={{ ...serif, fontWeight: 800, fontStyle: 'italic', fontSize: size, lineHeight: 0.95, color: ink }} aria-label={card.value}>
        {letters.map((ch, i) => (
          <motion.span key={i} className="inline-block" aria-hidden="true"
            initial={still ? false : { y: 40, opacity: 0, rotate: -8 }} animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.2 + i * 0.04 }}
          >{ch === ' ' ? ' ' : ch}</motion.span>
        ))}
      </div>
      <svg viewBox="0 0 300 24" className="mt-2 w-[80%]" aria-hidden="true">
        <motion.path d="M4 16 C 60 4, 120 22, 180 10 S 270 8, 296 14" fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round"
          initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.3 + letters.length * 0.04, ease }} />
      </svg>
    </div>
  );
}
