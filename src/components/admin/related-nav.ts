// "Go to" links for every staff page: the two to four pages a person most often wants next from here.
// One list, like admin-nav.ts, so the links stay consistent and testable. Pure data + pure functions.
//
// The rules behind it (see docs/admin-wayfinding.md):
//  - Contextual over global: link what fits *this* page's task, not the sidebar again.
//  - Information scent: the label names the destination and the job ("Mark written scripts"),
//    with a live count when one exists. At most one primary link (the usual next step).
//  - 2-4 links. More dilutes scent; none is fine when a page has no natural next stop.
//  - Permission-aware: a link is shown only to roles that can open it, and never to an
//    instructor for a page the super admin has hidden from them.
//  - Lateral jumps only. Hierarchy (Tests > Mock 1) is the breadcrumb's job, on the page itself.
//  - Pages about one item (a mock, an essay series) build deep links to that item themselves.

import { NAV_GROUPS, isActive, type AdminRole, type BadgeKey } from './admin-nav';

export interface RelatedLinkDef {
  href:     string;
  label:    string;
  primary?: boolean;
  /** Live count shown after the label, e.g. "12 waiting". */
  badge?:   BadgeKey;
  /** Only when the destination is narrower than its nav item (e.g. admin-only Mock reports). */
  roles?:   readonly AdminRole[];
}

interface PageLinks {
  /** Exact path, or a pattern with `*` for one dynamic segment (e.g. /admin/classes/*). */
  path:  string;
  links: readonly RelatedLinkDef[];
  /** Item pages: the page renders <PageRelatedLinks inline /> under its own breadcrumb/title,
   *  so hierarchy reads top-down. The layout skips these. */
  inline?: boolean;
}

const ADMINS: readonly AdminRole[] = ['super_admin', 'admin'];

export const BADGE_HINT: Record<BadgeKey, string> = {
  homework: 'to review', enrolments: 'pending', essays: 'to mark', errors: 'new', bookings: 'pending',
};

// Today, the overview, the marking workspace, PrintDesk, Word Bank, the Feed and the super-admin
// area are left out on purpose: Today and the overview are hubs already, the marking workspace is a
// focus mode, and the others are out of scope for now.
export const RELATED_PAGES: readonly PageLinks[] = [
  // ── Run ──
  { path: '/admin/classes', links: [
    { href: '/admin/students', label: 'Student progress', primary: true },
    { href: '/admin/tests', label: 'Tests & marks' },
    { href: '/admin/bookings', label: 'Bookings', badge: 'bookings' },
    { href: '/admin/materials', label: 'Materials' },
  ] },
  { inline: true, path: '/admin/classes/*', links: [
    { href: '/admin/materials', label: 'Materials', primary: true },
    { href: '/admin/homework', label: 'Homework', badge: 'homework' },
    { href: '/admin/tests', label: 'Tests & marks' },
    { href: '/admin/students', label: 'Student progress' },
  ] },
  { path: '/admin/bookings', links: [
    { href: '/admin/classes', label: 'Classes', primary: true },
    { href: '/admin/today', label: 'Today' },
    { href: '/admin/students', label: 'Student progress' },
  ] },

  // ── Content ──
  { path: '/admin/materials', links: [
    { href: '/admin/homework', label: 'Homework', primary: true, badge: 'homework' },
    { href: '/admin/classes', label: 'Classes' },
    { href: '/admin/tests', label: 'Tests & marks' },
  ] },
  { path: '/admin/homework', links: [
    { href: '/admin/materials', label: 'Materials', primary: true },
    { href: '/admin/classes', label: 'Classes' },
    { href: '/admin/students', label: 'Student progress' },
  ] },
  { path: '/admin/tests', links: [
    { href: '/admin/mocks', label: 'Mocks: results & publishing', primary: true },
    { href: '/admin/essays', label: 'Mark written scripts', badge: 'essays' },
    { href: '/admin/analytics', label: 'Statistics' },
  ] },
  { inline: true, path: '/admin/tests/*', links: [
    { href: '/admin/tests', label: 'All tests', primary: true },
    { href: '/admin/mocks', label: 'Mocks' },
    { href: '/admin/students', label: 'Student progress' },
  ] },
  { path: '/admin/mocks', links: [
    { href: '/admin/essays', label: 'Mark written scripts', primary: true, badge: 'essays' },
    { href: '/admin/tests', label: 'Tests & marks' },
    { href: '/admin/mocks/reports', label: 'Mock reports', roles: ADMINS },
    { href: '/admin/registrations', label: 'Enrolments', badge: 'enrolments' },
  ] },
  { path: '/admin/mocks/reports', links: [
    { href: '/admin/mocks', label: 'Mocks: results & publishing', primary: true },
    { href: '/admin/tests', label: 'Tests & marks' },
  ] },
  { path: '/admin/essays', links: [
    { href: '/admin/mocks', label: 'Mocks: combined results', primary: true },
    { href: '/admin/essays/analytics', label: 'Essay analytics' },
    { href: '/admin/tests', label: 'Tests & marks' },
  ] },
  { path: '/admin/essays/analytics', links: [
    { href: '/admin/essays', label: 'Essay series & marking', primary: true, badge: 'essays' },
    { href: '/admin/mocks', label: 'Mocks: combined results' },
    { href: '/admin/students', label: 'Student progress' },
  ] },

  // ── Students ──
  { path: '/admin/students', links: [
    { href: '/admin/tests', label: 'Tests & marks', primary: true },
    { href: '/admin/mocks', label: 'Mock results' },
    { href: '/admin/analytics', label: 'Statistics' },
    { href: '/admin/users', label: 'Users' },
  ] },
  { inline: true, path: '/admin/students/*', links: [
    { href: '/admin/students', label: 'All students', primary: true },
    { href: '/admin/tests', label: 'Tests & marks' },
    { href: '/admin/essays', label: 'Essay marking' },
    { href: '/admin/users', label: 'Users' },
  ] },
  { path: '/admin/users', links: [
    { href: '/admin/students', label: 'Student progress', primary: true },
    { href: '/admin/registrations', label: 'Enrolments', badge: 'enrolments' },
    { href: '/admin/avatars', label: 'Avatars' },
  ] },
  { path: '/admin/registrations', links: [
    { href: '/admin/users', label: 'Users', primary: true },
    { href: '/admin/students', label: 'Student progress' },
    { href: '/admin/mocks', label: 'Mock registrations' },
  ] },
  { path: '/admin/lexicore-claims', links: [
    { href: '/admin/users', label: 'Users', primary: true },
    { href: '/admin/leaderboard', label: 'Leaderboard' },
  ] },
  { path: '/admin/leaderboard', links: [
    { href: '/admin/students', label: 'Student progress', primary: true },
    { href: '/admin/analytics', label: 'Statistics' },
    { href: '/admin/lexicore-claims', label: 'LexiCore claims' },
  ] },
  { path: '/admin/avatars', links: [
    { href: '/admin/users', label: 'Users', primary: true },
    { href: '/admin/students', label: 'Student progress' },
  ] },

  // ── Insights ──
  { path: '/admin/analytics', links: [
    { href: '/admin/students', label: 'Student progress', primary: true },
    { href: '/admin/tests', label: 'Tests & marks' },
    { href: '/admin/practice', label: 'Practice & diagnosis' },
  ] },
  ...['/admin/practice', '/admin/marathon', '/admin/sprint', '/admin/redline', '/admin/diagnosis-fbs', '/admin/reading-speed-test'].map(path => ({
    path,
    links: [
      { href: '/admin/students', label: 'Student progress', primary: true },
      { href: '/admin/analytics', label: 'Statistics' },
      ...(path === '/admin/practice' ? [] : [{ href: '/admin/practice', label: 'Practice & diagnosis' }]),
    ],
  })),

  // ── Admin ──
  { path: '/admin/operational', links: [
    { href: '/admin/classes', label: 'Classes', primary: true },
    { href: '/admin/today', label: 'Today' },
  ] },
  { path: '/admin/announcements', links: [
    { href: '/admin/announcements-feed', label: 'Feed', primary: true },
    { href: '/admin/users', label: 'Users' },
  ] },
  { path: '/admin/errors', links: [
    { href: '/admin/operational', label: 'Operational', primary: true },
  ] },
  { path: '/admin/settings/google', links: [
    { href: '/admin/classes', label: 'Classes', primary: true },
    { href: '/admin/today', label: 'Today' },
  ] },
];

function matches(pattern: string, pathname: string): boolean {
  const a = pattern.split('/');
  const b = pathname.replace(/\/+$/, '').split('/');
  return a.length === b.length && a.every((seg, i) => seg === '*' || seg === b[i]);
}

/** Roles that may open `href`: the link's own list, else the nav item that owns that route. */
export function rolesFor(link: Pick<RelatedLinkDef, 'href' | 'roles'>): readonly AdminRole[] {
  if (link.roles) return link.roles;
  const owner = NAV_GROUPS.flatMap(g => g.items).find(i => isActive(i, link.href));
  return owner?.roles ?? ADMINS; // unknown destination: admins only, never widen by default
}

/**
 * The links for `pathname`, minus any the role can't open or the instructor has hidden
 * (`hidden` = route prefixes, as hiddenPrefixes() returns them). Empty when the page has none.
 */
export function relatedFor(
  pathname: string, role: AdminRole, hidden: readonly string[] = [], placement: 'layout' | 'inline' = 'layout',
): RelatedLinkDef[] {
  const page = RELATED_PAGES.find(p => matches(p.path, pathname) && !!p.inline === (placement === 'inline'));
  if (!page) return [];
  return page.links.filter(l => l.href !== pathname && canOpen(l, role, hidden));
}

/** Whether a link may be shown: the role can open it and it isn't under a page hidden from this instructor.
 *  Links outside /admin (e.g. the student view of a mock) only need staff, which every admin page already is. */
export function canOpen(link: Pick<RelatedLinkDef, 'href' | 'roles'>, role: AdminRole, hidden: readonly string[] = []): boolean {
  const path = link.href.split(/[?#]/)[0];
  if (hidden.some(p => path === p || path.startsWith(p + '/'))) return false;
  if (!path.startsWith('/admin')) return true;
  return rolesFor({ ...link, href: path }).includes(role);
}
