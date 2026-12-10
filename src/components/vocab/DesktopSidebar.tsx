'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { LexiIcon } from '@/components/vocab/LexiAsset';
import { NAV_TABS, activeTabId } from '@/components/vocab/nav-tabs';
import { lxFs } from '@/lib/vocab/ui';

export default function DesktopSidebar() {
  const pathname     = usePathname();
  const { navigate } = useSafeNavigate();
  const active       = activeTabId(pathname);

  return (
    <aside
      className="hidden md:flex"
      style={{
        position:      'fixed',
        top:           0,
        left:          0,
        bottom:        0,
        width:         220,
        zIndex:        40,
        flexDirection: 'column',
        background:    'var(--color-lx-base)',
        borderRight:   '1px solid var(--color-lx-border)',
      }}
    >
      {/* Wordmark */}
      <div style={{ padding: '24px 20px 20px', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/lexicore-logo.png" alt="" width={34} height={34} style={{ width: 34, height: 34, objectFit: 'contain', flexShrink: 0 }} />
        <span
          className="lx-word"
          style={{
            fontFamily:    "var(--font-lexi-word), Georgia, serif",
            fontSize:      lxFs('1.5rem'),
            fontWeight:    700,
            fontStyle:     'italic',
            color:         'var(--color-lx-text-primary)',
            letterSpacing: '-0.01em',
            lineHeight:    1.1,
          }}
        >
          LexiCore
        </span>
      </div>

      {/* Four destinations, same as the mobile bar */}
      <nav aria-label="Main navigation" style={{ flex: 1, padding: '4px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV_TABS.map(tab => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              className="lx-side-item lx-press"
              // navigate() = router.push + watchdog: hard-navigates if the soft navigation stalls.
              onClick={() => navigate(tab.href)}
              aria-current={isActive ? 'page' : undefined}
              data-active={isActive || undefined}
            >
              <LexiIcon path={tab.icon} size={22} color="currentColor" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Back to main site */}
      <Link
        href="/"
        className="lx-side-item"
        style={{ margin: '0 12px 16px', width: 'auto', fontSize: lxFs('0.75rem'), textDecoration: 'none' }}
      >
        <svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 1L3 6l5 5" />
        </svg>
        VH Website
      </Link>
    </aside>
  );
}
