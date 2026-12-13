'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useNavBadges } from './useNavBadges';
import { useAdminNavScope } from './AdminNavScope';
import { navForRole, type AdminRole, type BadgeKey } from './admin-nav';
import { BORDER, FONT_HEADING, INK_SOFT, MUTED, R_LG, RED, SURFACE, T_BASE, T_LG, T_SM, T_XS } from './lms/tokens';

const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

// Order is the order of work. A row shows only if the role's nav can open its page.
const ROWS: readonly { key: BadgeKey; href: string; label: string }[] = [
  { key: 'essays',     href: '/admin/essays',        label: 'Essays to mark' },
  { key: 'homework',   href: '/admin/homework',      label: 'Homework to review' },
  { key: 'bookings',   href: '/admin/bookings',      label: 'Bookings' },
  { key: 'enrolments', href: '/admin/registrations', label: 'Enrolments pending' },
  { key: 'errors',     href: '/admin/errors',        label: 'Errors' },
];

/** "Your queue": what is waiting on this person right now, from the same counts as the nav badges. */
export default function TodayQueue({ role }: { role: AdminRole }) {
  const badges = useNavBadges();
  const scope  = useAdminNavScope();
  const visible = new Set(navForRole(role).flatMap(g => g.items.map(i => i.href)));
  const hidden  = scope?.hidden ?? [];

  const rows = ROWS
    .filter(r => visible.has(r.href) && !hidden.some(p => r.href === p || r.href.startsWith(p + '/')))
    .map(r => ({ ...r, count: badges?.[r.key] ?? 0, stale: r.key === 'enrolments' ? badges?.enrolmentsStale ?? 0 : 0 }))
    .filter(r => r.count > 0);

  return (
    <section
      aria-labelledby="today-queue-h"
      style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: R_LG, padding: '14px 16px', marginBottom: 20 }}
    >
      <h2 id="today-queue-h" style={{ margin: '0 0 6px', fontFamily: FONT_HEADING, fontSize: T_LG, fontWeight: 600, color: INK_SOFT }}>Your queue</h2>
      {rows.length === 0 ? (
        <p role="status" aria-live="polite" style={{ margin: 0, fontSize: T_BASE, color: MUTED }}>{badges ? 'Nothing waiting' : 'Checking…'}</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {rows.map(r => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="admin-nav-row"
                style={{ display: 'flex', gap: 8, minHeight: 44, padding: '6px 8px', alignItems: 'center', textDecoration: 'none', fontSize: T_BASE, color: INK_SOFT, borderRadius: 6 }}
              >
                <span>{r.label}</span>
                {r.stale > 0 && <span style={{ fontSize: T_SM, color: MUTED }}>{r.stale} older than 14 days</span>}
                <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: T_BASE, fontWeight: 700, color: RED }}>{r.count}</span>
                <ChevronRight size={14} aria-hidden style={{ color: MUTED, flexShrink: 0 }} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
