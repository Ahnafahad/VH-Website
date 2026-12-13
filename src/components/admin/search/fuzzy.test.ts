import { describe, it, expect } from 'vitest';
import { navForRole } from '../admin-nav';
import { buildPageEntries, type PageEntry } from './synonyms';
import { rank, score, normalize } from './fuzzy';

const entries: PageEntry[] = buildPageEntries(navForRole('admin'));
const records = [{ label: 'Rafiul Islam', sub: 'S-1042', keywords: [] as string[] }];
const search = (q: string) => rank(q, entries, e => e);

describe('fuzzy search', () => {
  it('normalizes', () => expect(normalize('  Café-Bar!  Tests & marks ')).toBe('cafe bar tests marks'));
  it('handles typos: atendance -> Today', () => expect(search('atendance').find(r => r.item.kind === 'page')?.item.label).toBe('Today'));
  it('synonym hw -> Homework', () => expect(search('hw')[0].item.label).toBe('Homework'));
  it('synonym marks -> Tests & marks', () => expect(search('marks')[0].item.label).toBe('Tests & marks'));
  it('synonym pdf -> Materials', () => expect(search('pdf')[0].item.label).toBe('Materials'));
  it('initials tm -> Tests & marks', () => expect(search('tm').some(r => r.item.label === 'Tests & marks')).toBe(true));
  it('romanized hajira -> Today', () => expect(search('hajira')[0].item.label).toBe('Today'));
  it('upload pdf -> Upload material', () => expect(search('upload pdf')[0].item.label).toBe('Upload material'));
  it('typo in a record name', () => expect(score('rafiul islm', records[0])).not.toBeNull());
  it('wrong name does not match record', () => expect(score('karim hossain', records[0])).toBeNull());
  it('nonsense returns nothing', () => expect(search('zzqx')).toEqual([]));
  it('relaxed mode still suggests something', () => expect(rank('homwrk pge', entries, e => e, { relaxed: true })[0].item.label).toBe('Homework'));
  it('instructors do not get admin-only actions', () => {
    const ins = buildPageEntries(navForRole('instructor'));
    expect(ins.some(e => e.label === 'New announcement')).toBe(false);
    expect(ins.some(e => e.label === 'Take attendance')).toBe(true);
  });
});
