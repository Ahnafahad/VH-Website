'use client';

import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { BookOpenText, Calculator, ClipboardCheck, ClipboardList, CalendarPlus, NotebookPen, PenLine, Printer, Route, Timer } from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import type { DashboardGames } from '@/lib/lms/dashboard-data';
import type { UserProduct } from '@/lib/db/schema';
import { ACCENT, INK, INK_40, INK_64, RULE_16, SURFACE } from '@/components/lms/tokens';

interface Props {
  games: DashboardGames;
  products: UserProduct[];
  /** Redline (Sentence Correction Mastery) is open to this student. */
  showRedline?: boolean;
  /** Student has a batch and an LMS product — PrintDesk is open to them. */
  showPrintDesk?: boolean;
  /** Mock Exams are open to this student. */
  showMocks?: boolean;
}

interface GameBlock {
  name: string;
  href: string;
  icon: React.ComponentType<LucideProps>;
  stat: (games: DashboardGames) => string;
  secondary?: (games: DashboardGames) => string | null;
}

// Launcher order: the most-used tools first (see design-lab/lms/usage/INSIGHTS.md).
const BLOCKS: GameBlock[] = [
  {
    name: 'Mocks',
    href: '/mocks',
    icon: ClipboardCheck,
    stat: () => 'Full-length mock exams →',
  },
  {
    name: 'Sprint',
    href: '/sprint',
    icon: Timer,
    stat: () => 'In-class MCQ rounds →',
  },
  {
    name: 'Essays',
    href: '/essays',
    icon: NotebookPen,
    stat: () => 'Submit & see marked scripts →',
  },
  {
    name: 'Redline',
    href: '/redline',
    icon: PenLine,
    stat: () => 'Sentence correction levels →',
  },
  {
    name: 'LexiCore',
    href: '/vocab/home',
    icon: BookOpenText,
    stat: (g) =>
      g.vocab
        ? `${g.vocab.totalPoints.toLocaleString('en-US')} pts · ${g.vocab.streakDays}-day streak`
        : 'Start learning →',
    secondary: (g) =>
      g.vocab
        ? `${g.vocab.masteredCount}/${g.vocab.totalTracked} words mastered`
        : null,
  },
  {
    name: 'Marathon',
    href: '/marathon',
    icon: Route,
    stat: () => 'Chapter drills →',
  },
  {
    name: 'Zap',
    href: '/games/mental-math',
    icon: Calculator,
    stat: (g) =>
      g.math
        ? `best ${g.math.bestScore} · ${g.math.overallAccuracy}% acc`
        : 'Play now →',
  },
  {
    name: 'FBS Accounting',
    href: '/games/fbs-accounting',
    icon: ClipboardList,
    stat: (g) =>
      g.accounting
        ? `${g.accounting.totalMastered}/${g.accounting.totalQuestions} mastered`
        : 'Start →',
  },
  {
    name: 'Book Session',
    href: '/dashboard/book',
    icon: CalendarPlus,
    stat: () => 'Book a 1-on-1 →',
  },
  {
    name: 'PrintDesk',
    href: '/printdesk',
    icon: Printer,
    stat: () => 'Request printed copies →',
  },
];

export default function GamesStrip({ games, products, showRedline = false, showPrintDesk = false, showMocks = false }: Props) {
  const prefersReduced = useReducedMotion();
  const hasFbs = products.includes('fbs') || products.includes('fbs_detailed');
  const visibleBlocks = BLOCKS.filter(block => block.href !== '/games/fbs-accounting' || games.accounting !== null)
    .filter(block => block.href !== '/sprint' || hasFbs)
    .filter(block => block.href !== '/redline' || showRedline)
    .filter(block => block.href !== '/printdesk' || showPrintDesk)
    .filter(block => block.href !== '/mocks' || showMocks);

  return (
    <div>
      {/* Section marker */}
      <div className="flex items-center gap-3 mb-5">
        <span
          className="font-heading italic text-sm flex-shrink-0"
          style={{ color: ACCENT }}
        >
          jump to
        </span>
        <div className="flex-1 h-px" style={{ backgroundColor: RULE_16 }} />
      </div>

      <div
        className="grid grid-cols-3 lg:grid-cols-5 rounded-lg overflow-hidden"
        style={{ border: `1px solid ${RULE_16}` }}
      >
        {visibleBlocks.map((block) => {
          const Icon = block.icon;
          const statText = block.stat(games);
          const secondaryText = block.secondary?.(games);

          return (
            <motion.div
              key={block.href}
              whileTap={prefersReduced ? {} : { scale: 0.99 }}
              transition={{ type: 'spring' as const, stiffness: 400, damping: 28 }}
              style={{ outline: `1px solid ${RULE_16}`, outlineOffset: '-0.5px' }}
            >
              <Link
                href={block.href}
                className="flex flex-col gap-1.5 sm:gap-2 p-3 sm:p-5 h-full transition-colors group"
                style={{ minHeight: '44px' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = SURFACE; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = ''; }}
              >
                <Icon
                  className="w-5 h-5 flex-shrink-0"
                  style={{ color: ACCENT }}
                  strokeWidth={1.5}
                />
                <span
                  className="font-heading text-base sm:text-lg leading-tight"
                  style={{ color: INK, letterSpacing: '-0.01em' }}
                >
                  {block.name}
                </span>
                <span
                  className="text-xs sm:text-sm"
                  style={{
                    fontFamily: 'var(--font-math-mono)',
                    fontVariantNumeric: 'tabular-nums',
                    color: INK_64,
                  }}
                >
                  {statText}
                </span>
                {secondaryText && (
                  <span
                    className="text-xs"
                    style={{
                      fontFamily: 'var(--font-math-mono)',
                      fontVariantNumeric: 'tabular-nums',
                      color: INK_40,
                    }}
                  >
                    {secondaryText}
                  </span>
                )}
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
