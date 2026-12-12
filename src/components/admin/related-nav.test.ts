import { describe, expect, it } from 'vitest';
import { RELATED_PAGES, canOpen, relatedFor, rolesFor } from './related-nav';
import { NAV_GROUPS } from './admin-nav';

const hrefs = (links: { href: string }[]) => links.map(l => l.href);

describe('relatedFor', () => {
  it('gives each page its next stops, primary first', () => {
    const links = relatedFor('/admin/classes', 'admin');
    expect(links[0]).toMatchObject({ href: '/admin/students', primary: true });
    expect(hrefs(links)).toEqual(expect.arrayContaining(['/admin/tests', '/admin/bookings']));
  });
  it('matches item pages by pattern (rendered inline by the page, not the layout), not deeper pages', () => {
    expect(relatedFor('/admin/classes/12', 'admin')).toEqual([]);
    expect(hrefs(relatedFor('/admin/classes/12', 'admin', [], 'inline'))).toContain('/admin/materials');
    expect(relatedFor('/admin/tests/4/attempts/9', 'admin', [], 'inline')).toEqual([]);
  });
  it('filters in-page deep links the same way', () => {
    expect(canOpen({ href: '/admin/mocks/7' }, 'instructor')).toBe(true);
    expect(canOpen({ href: '/admin/mocks/7' }, 'instructor', ['/admin/mocks'])).toBe(false);
    expect(canOpen({ href: '/admin/mocks#mock-7' }, 'instructor', ['/admin/mocks'])).toBe(false);
    expect(canOpen({ href: '/admin/mocks/reports', roles: ['super_admin', 'admin'] }, 'instructor')).toBe(false);
    expect(canOpen({ href: '/mocks/iba-mock-1/results' }, 'instructor')).toBe(true);
  });
  it('drops links the role cannot open', () => {
    expect(hrefs(relatedFor('/admin/mocks', 'admin'))).toContain('/admin/mocks/reports');
    expect(hrefs(relatedFor('/admin/mocks', 'instructor'))).not.toContain('/admin/mocks/reports');
    expect(hrefs(relatedFor('/admin/students', 'instructor'))).not.toContain('/admin/users');
  });
  it('drops pages hidden from this instructor', () => {
    expect(hrefs(relatedFor('/admin/materials', 'instructor', ['/admin/homework']))).not.toContain('/admin/homework');
  });
  it('returns nothing for pages without links', () => {
    expect(relatedFor('/admin/today', 'admin')).toEqual([]);
    expect(relatedFor('/admin/printdesk', 'admin')).toEqual([]);
  });
});

describe('RELATED_PAGES', () => {
  it('keeps every page to 1-4 links with at most one primary, none to itself', () => {
    for (const p of RELATED_PAGES) {
      expect(p.links.length, p.path).toBeGreaterThan(0);
      expect(p.links.length, p.path).toBeLessThanOrEqual(4);
      expect(p.links.filter(l => l.primary).length, p.path).toBeLessThanOrEqual(1);
      expect(hrefs([...p.links]), p.path).not.toContain(p.path);
    }
  });
  it('only links to routes the nav knows (or that name their roles)', () => {
    const navHrefs = NAV_GROUPS.flatMap(g => g.items).map(i => i.href);
    for (const p of RELATED_PAGES) for (const l of p.links) {
      const known = navHrefs.some(h => l.href === h || l.href.startsWith(h + '/')) || !!l.roles;
      expect(known, `${p.path} -> ${l.href}`).toBe(true);
      expect(rolesFor(l).length).toBeGreaterThan(0);
    }
  });
});
