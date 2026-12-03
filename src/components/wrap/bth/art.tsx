'use client';

/**
 * Decorative layer of the BTH Wrap: background patterns (the BTH mountain
 * ridges + horizon arc from the logo, op-art rings, checker band, scribbles,
 * sunburst, halftone), product marks, and one emblem per archetype.
 * All purely visual (aria-hidden). `still` = reduced motion.
 */

import { motion } from 'motion/react';
import { BookOpen, FileText, Flag, Gauge, Ghost, Mountain, NotebookPen, PenLine, Feather } from 'lucide-react';
import type { ArchetypeId, WrapCard } from '@/lib/wrap/types';

export const BTH = {
  logoMaroon: '#420809',
  deep: '#1F0507',
  red: '#760F13',
  crimson: '#9A1B20',
  beige: '#D4B094',
  cream: '#FAF5EF',
  clay: '#A86E58',
  sun: '#F2B33D',
};

export type PatternKind = 'peaks' | 'rings' | 'checker' | 'scribble' | 'sunburst' | 'arcs' | 'dots';
export const PATTERNS: PatternKind[] = ['peaks', 'rings', 'checker', 'scribble', 'sunburst', 'arcs', 'dots'];

const ease = [0.22, 1, 0.36, 1] as const;

interface PatternProps { kind: PatternKind; ink: string; accent: string; still?: boolean; seed?: number }

export function Pattern({ kind, ink, accent, still, seed = 0 }: PatternProps) {
  const common = 'pointer-events-none absolute inset-0 h-full w-full';
  switch (kind) {
    case 'peaks': return <Peaks className={common} ink={ink} accent={accent} still={still} low />;
    case 'rings': return (
      <svg className={common} viewBox="0 0 400 712" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <motion.g
          style={{ transformOrigin: `${seed % 2 ? 340 : 60}px 120px` }}
          animate={still ? undefined : { scale: [1, 1.06, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          {Array.from({ length: 16 }, (_, i) => (
            <motion.circle
              key={i} cx={seed % 2 ? 340 : 60} cy={120} r={20 + i * 22} fill="none" stroke={ink} strokeWidth={11} opacity={0.16}
              initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: i * 0.04, ease }}
            />
          ))}
        </motion.g>
      </svg>
    );
    case 'checker': return (
      <svg className={common} viewBox="0 0 400 712" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <motion.g animate={still ? undefined : { x: [0, -64] }} transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}>
          {[648, 680].map((y, row) => Array.from({ length: 16 }, (_, c) => (
            <rect key={`${row}-${c}`} x={c * 32} y={y} width={32} height={32} fill={(c + row) % 2 ? ink : 'transparent'} opacity={0.85} />
          )))}
        </motion.g>
      </svg>
    );
    case 'scribble': return (
      <svg className={common} viewBox="0 0 400 712" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <motion.path
          d="M-20 140 C 80 40, 220 220, 300 120 S 460 60, 380 200 S 120 300, 60 220 S 240 120, 420 260"
          fill="none" stroke={ink} strokeWidth={2.2} strokeLinecap="round" opacity={0.7}
          initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, ease }}
        />
        <motion.path
          d="M-10 600 C 120 520, 200 700, 320 600 S 440 520, 410 640"
          fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round"
          initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.8, delay: 0.6, ease }}
        />
      </svg>
    );
    case 'sunburst': return (
      <svg className={common} viewBox="0 0 400 712" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <motion.g
          style={{ transformOrigin: '200px 760px' }}
          animate={still ? undefined : { rotate: 360 }} transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d="M200 760 L 186 -200 L 214 -200 Z" fill={ink} opacity={0.08} transform={`rotate(${i * 15} 200 760)`} />
          ))}
        </motion.g>
      </svg>
    );
    case 'arcs': return (
      <svg className={common} viewBox="0 0 400 712" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <motion.path
            key={i} d={`M -40 ${640 + i * 20} Q 200 ${570 + i * 20} 440 ${640 + i * 20}`}
            fill="none" stroke={i === 0 ? accent : ink} strokeWidth={i === 0 ? 4 : 2} opacity={i === 0 ? 1 : 0.35}
            initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: i * 0.08, ease }}
          />
        ))}
      </svg>
    );
    case 'dots': return (
      <svg className={common} viewBox="0 0 400 712" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => {
          const d = Math.hypot(c - 9, r - 0) / 13;
          return (
            <motion.circle
              key={`${r}-${c}`} cx={20 + c * 40} cy={20 + r * 40} r={Math.max(1.5, 15 * (1 - d))} fill={ink} opacity={0.18}
              initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.5, delay: (r + c) * 0.03 }}
            />
          );
        }))}
      </svg>
    );
  }
}

/** The BTH logo's mountains + horizon arc, as layered ridges that rise into place. */
export function Peaks({ className, ink, accent, still, sun = 0, low }: { className?: string; ink: string; accent: string; still?: boolean; sun?: number; /** Sit in the bottom fifth, behind card text. */ low?: boolean }) {
  const ridges = [
    { d: 'M0 712 L0 560 L70 500 L120 530 L190 430 L250 500 L300 470 L400 540 L400 712 Z', o: 0.16 },
    { d: 'M0 712 L0 600 L90 560 L150 590 L230 520 L300 580 L360 550 L400 580 L400 712 Z', o: 0.24 },
    { d: 'M0 712 L0 650 L110 620 L200 650 L280 610 L400 640 L400 712 Z', o: 0.36 },
  ];
  return (
    <svg className={className} viewBox="0 0 400 712" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g transform={low ? 'translate(0 150)' : undefined}>
      {sun > 0 && (
        <motion.circle
          cx={200} r={70} fill={accent}
          initial={still ? { cy: 600 - sun * 200 } : { cy: 680 }} animate={{ cy: 600 - sun * 200 }}
          transition={{ duration: 2.6, ease }}
        />
      )}
      <motion.path
        d="M 20 545 Q 200 470 380 545" fill="none" stroke={accent} strokeWidth={3}
        initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease }}
      />
      {ridges.map((r, i) => (
        <motion.path
          key={i} d={r.d} fill={ink} opacity={r.o}
          initial={still ? false : { y: 160 }} animate={{ y: 0 }} transition={{ duration: 1.2, delay: 0.1 + i * 0.12, ease }}
        />
      ))}
      </g>
    </svg>
  );
}

/** Small BTH mountain mark for the story header. */
export function BthMark({ color = 'currentColor' }: { color?: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[13px] font-semibold tracking-wide" style={{ color }}>
      <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden="true">
        <path d="M3 13 L9 7 L11 9 L15 3 L21 10 L23 8 L26 12" fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M1 16 Q14 11 27 16" fill="none" stroke={color} strokeWidth="1.6" />
      </svg>
      <span style={{ fontFamily: 'var(--font-heading), Georgia, serif' }}>BTH Wrap</span>
    </span>
  );
}

export function markLabel(mark: WrapCard['mark']): string { return MARKS[mark].label; }

const MARKS: Record<WrapCard['mark'], { label: string; Icon?: typeof FileText }> = {
  bth: { label: 'BTH', Icon: Mountain },
  mocks: { label: 'Mocks', Icon: FileText },
  marathon: { label: 'Math Marathon', Icon: Flag },
  redline: { label: 'Redline', Icon: PenLine },
  lexicore: { label: 'LexiCore' },
  classes: { label: 'Classes', Icon: BookOpen },
  essays: { label: 'Essays', Icon: Feather },
  workbook: { label: 'Workbook', Icon: NotebookPen },
  reading: { label: 'Reading Speed', Icon: Gauge },
  journey: { label: 'Exorcise the Past', Icon: Ghost },
};

export function ProductMark({ mark, ink, bg }: { mark: WrapCard['mark']; ink: string; bg: string }) {
  const m = MARKS[mark];
  return (
    <span className="inline-flex w-max items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold" style={{ background: ink, color: bg }}>
      <span className="grid h-6 w-6 place-items-center overflow-hidden rounded-full" style={{ background: bg, color: ink }}>
        {m.Icon ? <m.Icon className="h-3.5 w-3.5" /> : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/lexicore-logo.png" alt="" className="h-4 w-auto" />
        )}
      </span>
      {m.label}
    </span>
  );
}

// ─── Archetype emblems ──────────────────────────────────────────────────────

export function Emblem({ id, a, b, still }: { id: ArchetypeId; a: string; b: string; still?: boolean }) {
  const gid = `eg-${id}`;
  const spin = still ? undefined : { rotate: 360 };
  const slow = { duration: 40, repeat: Infinity, ease: 'linear' as const };
  const pop = { initial: still ? false : { scale: 0.2, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: 'spring' as const, stiffness: 180, damping: 14, delay: 0.2 } };
  const shape = (() => {
    switch (id) {
      case 'topper': return (
        <motion.g animate={spin} transition={slow} style={{ transformOrigin: '100px 100px' }}>
          <path d="M100 8 L118 70 L182 58 L132 100 L182 142 L118 130 L100 192 L82 130 L18 142 L68 100 L18 58 L82 70 Z" fill={`url(#${gid})`} />
          <circle cx={100} cy={100} r={26} fill={b} opacity={0.85} />
        </motion.g>
      );
      case 'climber': return (
        <g>
          <path d="M14 178 L70 92 L96 124 L134 50 L186 178 Z" fill={`url(#${gid})`} />
          <motion.g initial={still ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.8, duration: 0.6 }}>
            <path d="M134 50 L134 14 L160 24 L134 34" fill={b} stroke={b} strokeWidth={3} strokeLinejoin="round" />
          </motion.g>
        </g>
      );
      case 'marathoner': return (
        <g>
          {[86, 66, 46, 26].map((r, i) => (
            <motion.ellipse key={r} cx={100} cy={100} rx={r} ry={r * 0.72} fill="none" stroke={i % 2 ? b : `url(#${gid})`} strokeWidth={12}
              initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: i * 0.15 }} />
          ))}
        </g>
      );
      case 'sharpshooter': return (
        <g>
          {[88, 62, 36].map((r, i) => <circle key={r} cx={100} cy={100} r={r} fill={i % 2 ? b : `url(#${gid})`} />)}
          <motion.circle cx={100} cy={100} r={12} fill={b} initial={still ? false : { scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.9, type: 'spring', stiffness: 300, damping: 12 }} />
        </g>
      );
      case 'wordsmith': return (
        <g>
          <rect x={22} y={22} width={156} height={156} rx={28} fill={`url(#${gid})`} transform="rotate(-8 100 100)" />
          <text x={100} y={128} textAnchor="middle" fontSize={88} fontWeight={800} fontStyle="italic" fill={b} style={{ fontFamily: 'var(--font-heading), Georgia, serif' }}>Aa</text>
        </g>
      );
      case 'frontbencher': return (
        <g>
          <motion.g animate={spin} transition={slow} style={{ transformOrigin: '100px 130px' }}>
            {Array.from({ length: 12 }, (_, i) => <path key={i} d="M100 130 L95 20 L105 20 Z" fill={`url(#${gid})`} transform={`rotate(${i * 30} 100 130)`} />)}
          </motion.g>
          <circle cx={100} cy={130} r={40} fill={b} />
          <rect x={20} y={150} width={160} height={40} fill={b} />
        </g>
      );
      case 'nightowl': return (
        <g>
          <path d="M120 24 A 76 76 0 1 0 176 128 A 60 60 0 1 1 120 24 Z" fill={`url(#${gid})`} />
          {[[40, 40], [160, 46], [58, 170], [150, 176]].map(([x, y], i) => (
            <motion.path key={i} d={`M${x} ${y - 9} L${x + 3} ${y - 3} L${x + 9} ${y} L${x + 3} ${y + 3} L${x} ${y + 9} L${x - 3} ${y + 3} L${x - 9} ${y} L${x - 3} ${y - 3} Z`} fill={b}
              animate={still ? undefined : { opacity: [0.3, 1, 0.3] }} transition={{ duration: 2.4, delay: i * 0.5, repeat: Infinity }} />
          ))}
        </g>
      );
      default: return (
        <motion.g animate={spin} transition={slow} style={{ transformOrigin: '100px 100px' }}>
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={100 + 42 * Math.cos((i * Math.PI) / 3)} cy={100 + 42 * Math.sin((i * Math.PI) / 3)} r={40} fill={`url(#${gid})`} opacity={0.85} />
          ))}
          <circle cx={100} cy={100} r={30} fill={b} />
        </motion.g>
      );
    }
  })();
  return (
    <motion.svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true" {...pop}>
      <defs>
        <radialGradient id={gid} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor={b} />
          <stop offset="55%" stopColor={a} />
          <stop offset="100%" stopColor={a} />
        </radialGradient>
      </defs>
      {shape}
    </motion.svg>
  );
}
