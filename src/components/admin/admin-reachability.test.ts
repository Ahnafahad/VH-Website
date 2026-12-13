import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { NAV_GROUPS, OVERVIEW_ITEM, navForRole, overviewFor, isActive, type AdminRole } from './admin-nav';

const ROLES: readonly AdminRole[] = ['super_admin', 'admin', 'instructor'];
const ADMIN_DIR = path.resolve(__dirname, '../../app/admin');

// (href, role) pairs the nav exposed BEFORE the 2026 IA regroup (navForRole + Overview). Every one must survive.
const OLD_PAIRS: ReadonlyArray<readonly [string, AdminRole]> = [
  ['/admin/super', 'super_admin'],
  ['/admin/super/staff', 'super_admin'],
  ['/admin/super/students', 'super_admin'],
  ['/admin/super/tests', 'super_admin'],
  ['/admin/super/switches', 'super_admin'],
  ['/admin/super/broadcast', 'super_admin'],
  ['/admin/super/finance', 'super_admin'],
  ['/admin/super/lexicore', 'super_admin'],
  ['/admin/super/ops', 'super_admin'],
  ['/admin/super/integrity', 'super_admin'],
  ['/admin/super/sql', 'super_admin'],
  ['/admin/super/audit', 'super_admin'],
  ['/admin/super/security', 'super_admin'],
  ['/admin/super/permissions', 'super_admin'],
  ['/admin/super/approvals', 'super_admin'],
  ['/admin/today', 'super_admin'],
  ['/admin/classes', 'super_admin'],
  ['/admin/bookings', 'super_admin'],
  ['/admin/materials', 'super_admin'],
  ['/admin/homework', 'super_admin'],
  ['/admin/tests', 'super_admin'],
  ['/admin/mocks', 'super_admin'],
  ['/admin/essays', 'super_admin'],
  ['/admin/printdesk', 'super_admin'],
  ['/admin/announcements-feed', 'super_admin'],
  ['/admin/words', 'super_admin'],
  ['/admin/students', 'super_admin'],
  ['/admin/users', 'super_admin'],
  ['/admin/registrations', 'super_admin'],
  ['/admin/lexicore-claims', 'super_admin'],
  ['/admin/leaderboard', 'super_admin'],
  ['/admin/avatars', 'super_admin'],
  ['/admin/analytics', 'super_admin'],
  ['/admin/practice', 'super_admin'],
  ['/admin/operational', 'super_admin'],
  ['/admin/announcements', 'super_admin'],
  ['/admin/errors', 'super_admin'],
  ['/admin/settings/google', 'super_admin'],
  ['/admin?classic=1', 'super_admin'],
  ['/admin/today', 'admin'],
  ['/admin/classes', 'admin'],
  ['/admin/bookings', 'admin'],
  ['/admin/materials', 'admin'],
  ['/admin/homework', 'admin'],
  ['/admin/tests', 'admin'],
  ['/admin/mocks', 'admin'],
  ['/admin/essays', 'admin'],
  ['/admin/printdesk', 'admin'],
  ['/admin/announcements-feed', 'admin'],
  ['/admin/words', 'admin'],
  ['/admin/students', 'admin'],
  ['/admin/users', 'admin'],
  ['/admin/registrations', 'admin'],
  ['/admin/lexicore-claims', 'admin'],
  ['/admin/leaderboard', 'admin'],
  ['/admin/avatars', 'admin'],
  ['/admin/analytics', 'admin'],
  ['/admin/practice', 'admin'],
  ['/admin/operational', 'admin'],
  ['/admin/announcements', 'admin'],
  ['/admin/errors', 'admin'],
  ['/admin/settings/google', 'admin'],
  ['/admin', 'admin'],
  ['/admin/today', 'instructor'],
  ['/admin/classes', 'instructor'],
  ['/admin/bookings', 'instructor'],
  ['/admin/materials', 'instructor'],
  ['/admin/homework', 'instructor'],
  ['/admin/tests', 'instructor'],
  ['/admin/mocks', 'instructor'],
  ['/admin/essays', 'instructor'],
  ['/admin/printdesk', 'instructor'],
  ['/admin/announcements-feed', 'instructor'],
  ['/admin/students', 'instructor'],
  ['/admin/analytics', 'instructor'],
  ['/admin/practice', 'instructor'],
  ['/admin/settings/google', 'instructor'],
];

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name === 'page.tsx' ? [p] : [];
  });
}

/** page.tsx path -> route, or null for dynamic routes. Route groups "(x)" are dropped. */
function toRoute(file: string): string | null {
  const segs = path.relative(path.resolve(__dirname, '../../app'), path.dirname(file)).split(path.sep)
    .filter(s => !(s.startsWith('(') && s.endsWith(')')));
  if (segs.some(s => s.startsWith('['))) return null;
  return '/' + segs.join('/');
}

// Static admin pages that are deliberately not a nav item. Each reason names a page that links to it
// (verified by grep for an href / Link / router push to the route in src).
const ALLOWLIST: Record<string, string> = {
  // Grep of src finds no href/Link to either route, so the reason is the honest one: not linked anywhere.
  '/admin/enrolments': 'redirect alias to /admin/registrations (the Enrolments nav item); nothing links to the alias',
};

const navItems = () => [
  ...ROLES.flatMap(r => navForRole(r).flatMap(g => g.items)),
  ...ROLES.filter(r => OVERVIEW_ITEM.roles.includes(r)).map(overviewFor),
];

describe('admin nav reachability', () => {
  const routes = walk(ADMIN_DIR).map(toRoute).filter((r): r is string => !!r).sort();

  it('finds the admin pages', () => {
    expect(routes.length).toBeGreaterThan(30);
    expect(routes).toContain('/admin/today');
  });

  it('every static admin page is in the nav, under an item prefix, or allowlisted', () => {
    const items = navItems();
    const orphans = routes.filter(r => !items.some(i => isActive(i, r) || i.href.split('?')[0] === r) && !(r in ALLOWLIST));
    expect(orphans).toEqual([]);
  });

  it('allowlist has no stale entries', () => {
    const items = navItems();
    for (const r of Object.keys(ALLOWLIST)) {
      expect(routes, `${r} no longer exists`).toContain(r);
      expect(items.some(i => isActive(i, r)), `${r} is now in the nav`).toBe(false);
    }
  });

  it('no (href, role) pair from before the regroup was lost, and nothing widened', () => {
    const now = new Set<string>();
    for (const r of ROLES) {
      for (const g of navForRole(r)) for (const i of g.items) now.add(`${i.href}|${r}`);
      if (OVERVIEW_ITEM.roles.includes(r)) now.add(`${overviewFor(r).href}|${r}`);
    }
    const old = new Set(OLD_PAIRS.map(([h, r]) => `${h}|${r}`));
    for (const p of old) expect(now.has(p), `lost ${p}`).toBe(true);
    // Deliberate additions: pages that had no in-app link before (staff-gated API, so ALL roles).
    const added = new Set(['instructor', 'admin', 'super_admin'].map(r => `/admin/reading-speed-test|${r}`));
    for (const p of now) expect(old.has(p) || added.has(p), `new visibility ${p}`).toBe(true);
  });

  it('every nav group id is one of the known ids', () => {
    expect(NAV_GROUPS.map(g => g.id)).toEqual(['pinned', 'teach', 'assess', 'students', 'insights', 'system']);
  });
});
