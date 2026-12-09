'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { LexiIcon } from '@/components/vocab/LexiAsset';

const TABS = [
  { id: 'home',        href: '/vocab/home',        icon: 'navigation/home.svg',        label: 'Home' },
  { id: 'study',       href: '/vocab/study',       icon: 'navigation/study.svg',       label: 'Study' },
  { id: 'practice',    href: '/vocab/practice',    icon: 'navigation/practice.svg',    label: 'Practice' },
  { id: 'leaderboard', href: '/vocab/leaderboard', icon: 'navigation/leaderboard.svg', label: 'Board' },
  { id: 'games',       href: '/vocab/games',       icon: 'navigation/games.svg',       label: 'Games' },
] as const;

export default function BottomNav() {
  const pathname  = usePathname();
  const fb        = useVocabFeedback();
  const { watch } = useSafeNavigate();

  // /vocab/review is the due-review flow reached from Home (Due) and the recommended card; it lives under Study.
  const active = pathname.startsWith('/vocab/review') ? 'study' : TABS.find(t => pathname.startsWith(t.href))?.id ?? 'home';

  const activeIndex = TABS.findIndex(t => t.id === active);

  // Quiz (incl. its generating state) and flashcard sessions are focused flows with their own exit.
  const studyTheme = pathname.match(/^\/vocab\/study\/([^/]+)$/)?.[1];
  if (pathname.endsWith('/quiz') || (studyTheme && studyTheme !== 'review')) return null;

  // Word Charge is a fullscreen, timed game. Its wrong/help/pause overlays live
  // inside the page's PageTransition stacking context, so a fixed nav (even at a
  // lower z-index) still paints over their controls — tapping "Continue" hit the
  // nav instead. The game has its own pause→exit and back-to-games controls, so
  // drop the nav here entirely.
  if (pathname.startsWith('/vocab/games/word-charge') || pathname.startsWith('/vocab/games/last-word')) return null;

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-[430px] md:hidden"
      style={{
        background:    'var(--color-lx-surface)',
        borderTop:     '1px solid var(--color-lx-border)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="relative flex h-16 items-end pb-1">
        {/* 2px active indicator: one element, slides by tab index on a CSS transform transition */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-[2px]"
          style={{
            width: `${100 / TABS.length}%`,
            transform: `translateX(${activeIndex * 100}%)`,
            transition: 'transform var(--lx-dur-quick) var(--lx-ease-out)',
          }}
        >
          <span className="absolute left-1/2 top-0 h-[2px] w-8 -translate-x-1/2 rounded-b-full" style={{ background: 'var(--color-lx-indicator)' }} />
        </span>
        {TABS.map(tab => {
          const isActive = active === tab.id;

          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch={true}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              // min-w-[44px] min-h-[52px] satisfies the ≥44px tap-target requirement
              className="lx-press relative flex flex-1 flex-col items-center justify-end gap-1 min-w-[44px] min-h-[52px] pb-1"
              onClick={() => {
                fb.play('tap');
                // Watchdog: if the soft navigation stalls (hung RSC fetch),
                // fall back to a hard navigation after a few seconds.
                watch(tab.href);
              }}
            >
              {/* Icon */}
              <div className="relative z-10 flex items-center justify-center">
                <LexiIcon
                  path={tab.icon}
                  size={22}
                  color={isActive ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-muted)'}
                  style={{
                    filter: 'none',
                    transition: 'background-color var(--lx-dur-quick) var(--lx-ease-out)',
                  }}
                />
              </div>

              {/* Label */}
              <span
                className="relative z-10 font-medium tracking-wide"
                style={{
                  fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                  fontSize: 'calc(var(--lx-fs-micro) * var(--lx-text-scale, 1))',
                  color: isActive ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-secondary)',
                  letterSpacing: '0.04em',
                }}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
