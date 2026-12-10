'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { LexiIcon } from '@/components/vocab/LexiAsset';
import { NAV_TABS, activeTabId } from '@/components/vocab/nav-tabs';

export default function BottomNav() {
  const pathname  = usePathname();
  const fb        = useVocabFeedback();
  const { watch } = useSafeNavigate();

  const active      = activeTabId(pathname);
  const activeIndex = NAV_TABS.findIndex(t => t.id === active);

  // Quiz (incl. its generating state) and flashcard sessions are focused flows with their own exit.
  const studyTheme = pathname.match(/^\/vocab\/study\/([^/]+)$/)?.[1];
  if (pathname.endsWith('/quiz') || (studyTheme && studyTheme !== 'review')) return null;

  // Word Charge / Last Word are fullscreen timed games. Their overlays live inside the
  // page's PageTransition stacking context, so a fixed nav would paint over their controls.
  // They have their own pause/exit, so the nav is dropped entirely.
  if (pathname.startsWith('/vocab/games/word-charge') || pathname.startsWith('/vocab/games/last-word')) return null;

  return (
    <nav aria-label="Main navigation" className="lx-nav md:hidden">
      <div className="lx-nav-row">
        {/* One quiet indicator: a short bar that slides by tab index (transform only). */}
        <span
          aria-hidden="true"
          className="lx-nav-indicator"
          style={{
            width: `${100 / NAV_TABS.length}%`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        >
          <span />
        </span>

        {NAV_TABS.map(tab => {
          const isActive = active === tab.id;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch={true}
              aria-current={isActive ? 'page' : undefined}
              data-active={isActive || undefined}
              className="lx-tab lx-press"
              onClick={() => {
                fb.play('tap');
                // Watchdog: hard-navigate if the soft navigation stalls on a hung RSC fetch.
                watch(tab.href);
              }}
            >
              <LexiIcon path={tab.icon} size={24} color="currentColor" />
              <span className="lx-tab-label">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
