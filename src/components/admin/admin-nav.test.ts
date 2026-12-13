import { describe, it, expect } from 'vitest';
import {
  NAV_GROUPS, OVERVIEW_ITEM, BOTTOM_TABS, navForRole, groupForPath, isActive, filterItems, isTabActive, SUPER_ITEMS, overviewFor,
} from './admin-nav';

const hrefs = (role: Parameters<typeof navForRole>[0]) => navForRole(role).flatMap(g => g.items.map(i => i.href));

describe('navForRole', () => {
  it('instructors never see admin-only pages', () => {
    const h = hrefs('instructor');
    for (const blocked of ['/admin/operational', '/admin/users', '/admin/registrations', '/admin/errors', '/admin/announcements', '/admin/leaderboard', '/admin/words']) {
      expect(h).not.toContain(blocked);
    }
    expect(h).toEqual(expect.arrayContaining(['/admin/today', '/admin/homework', '/admin/tests', '/admin/essays', '/admin/settings/google']));
    expect(OVERVIEW_ITEM.roles).not.toContain('instructor');
  });

  it('operational stays admin + super_admin only', () => {
    expect(hrefs('admin')).toContain('/admin/operational');
    expect(hrefs('super_admin')).toContain('/admin/operational');
    expect(hrefs('instructor')).not.toContain('/admin/operational');
  });

  it('drops groups left empty and removed items stay removed', () => {
    const all = NAV_GROUPS.flatMap(g => g.items.map(i => i.href));
    expect(all).not.toContain('/admin/vocab');
    expect(all).not.toContain('/admin/last-word');
    expect(navForRole('instructor').map(g => g.id)).toEqual(['pinned', 'teach', 'assess', 'students', 'insights', 'system']);
    expect(navForRole('instructor', [{ id: 'system', label: 'System', items: NAV_GROUPS[5].items.filter(i => i.href === '/admin/operational') }])).toEqual([]);
  });

  it('has unique hrefs and Enrolments label on /admin/registrations', () => {
    const all = NAV_GROUPS.flatMap(g => g.items);
    expect(new Set(all.map(i => i.href)).size).toBe(all.length);
    expect(all.find(i => i.href === '/admin/registrations')?.label).toBe('Enrolments');
  });
});

describe('active matching', () => {
  const groups = navForRole('admin');
  it('matches nested routes and also[] prefixes, but /admin only exactly', () => {
    expect(groupForPath(groups, '/admin/tests/12')?.id).toBe('assess');
    expect(groupForPath(groups, '/admin/marathon')?.id).toBe('assess');
    expect(groupForPath(groups, '/admin/students/5')?.id).toBe('students');
    expect(isActive(OVERVIEW_ITEM, '/admin')).toBe(true);
    expect(isActive(OVERVIEW_ITEM, '/admin/today')).toBe(false);
    expect(groupForPath(groups, '/admin')).toBeUndefined();
  });

  it('bottom tabs light up by group', () => {
    const assess = BOTTOM_TABS.find(t => t.label === 'Assess')!;
    expect(assess.href).toBe('/admin/essays');
    expect(assess.badge).toBe('essays');
    expect(isTabActive(assess, groups, '/admin/essays')).toBe(true);
    expect(isTabActive(assess, groups, '/admin/practice')).toBe(true);
    expect(isTabActive(assess, groups, '/admin/today')).toBe(false);
    expect(isTabActive(BOTTOM_TABS[0], groups, '/admin/today')).toBe(true);
  });
});

describe('filterItems', () => {
  it('matches labels case-insensitively and ignores empty queries', () => {
    const groups = navForRole('instructor');
    expect(filterItems(groups, '')).toEqual([]);
    expect(filterItems(groups, 'HOME').map(i => i.href)).toEqual(['/admin/homework']);
    expect(filterItems(groups, 'operational')).toEqual([]);
  });
});

describe('super admin area', () => {
  const superOnly = (h: string) => h === '/admin/super' || h.startsWith('/admin/super/');
  it('only super_admin sees super pages; they sit in Pinned and System', () => {
    expect(hrefs('super_admin')).toEqual(expect.arrayContaining(['/admin/super', ...SUPER_ITEMS.map(i => i.href)]));
    const sys = navForRole('super_admin').find(g => g.id === 'system')!;
    expect(SUPER_ITEMS.every(i => sys.items.some(s => s.href === i.href))).toBe(true);
    expect(sys.items.slice(0, 3).map(i => i.href)).toEqual(['/admin/settings/google', '/admin/operational', '/admin/errors']);
    for (const role of ['admin', 'instructor'] as const) expect(hrefs(role).some(superOnly)).toBe(false);
  });
  it('tucked is only an optional flag; Today is pinned for everyone', () => {
    expect(navForRole('instructor')[0].items.map(i => i.href)).toEqual(['/admin/today']);
    expect(NAV_GROUPS.flatMap(g => g.items).filter(i => i.tier).every(i => i.tier === 'tucked')).toBe(true);
    expect(NAV_GROUPS.flatMap(g => g.items).find(i => i.href === '/admin/words')?.tier).toBe('tucked');
  });
  it('super admin Overview is the classic overview and still highlights on /admin', () => {
    expect(overviewFor('super_admin').href).toBe('/admin?classic=1');
    expect(overviewFor('admin')).toBe(OVERVIEW_ITEM);
    expect(isActive(overviewFor('super_admin'), '/admin')).toBe(true);
    expect(isActive(overviewFor('super_admin'), '/admin/super')).toBe(false);
  });
  it('Command Center highlights only on its own route, other super pages on theirs', () => {
    const item = (h: string) => NAV_GROUPS.flatMap(g => g.items).find(i => i.href === h)!;
    expect(isActive(item('/admin/super'), '/admin/super')).toBe(true);
    expect(isActive(item('/admin/super'), '/admin/super/staff')).toBe(false);
    expect(isActive(item('/admin/super/staff'), '/admin/super/staff')).toBe(true);
  });
  it('has unique hrefs across all groups', () => {
    const all = NAV_GROUPS.flatMap(g => g.items.map(i => i.href));
    expect(new Set(all).size).toBe(all.length);
  });
});
