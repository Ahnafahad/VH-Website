import { describe, expect, it } from 'vitest';
import { mockPhase, solutionsOpen } from '../state';

const closes = new Date('2026-11-10T10:00:00Z');
const win = (over: Record<string, unknown> = {}) => ({ status: 'scheduled', opensAt: new Date('2026-11-10T06:00:00Z'), closesAt: closes, ...over }) as Parameters<typeof mockPhase>[1][number];
const windows = [win(), win({ closesAt: new Date('2026-11-10T08:00:00Z') })];
const submitted = { status: 'submitted' };
const unpublished = { resultsPublishedAt: null };

describe('mockPhase', () => {
  it('is official once published, whatever the attempt', () => {
    expect(mockPhase({ resultsPublishedAt: new Date() }, windows, null)).toBe('official');
  });

  it('stays locked after the windows close until 8pm Dhaka (14:00Z) on the exam day', () => {
    expect(mockPhase(unpublished, windows, submitted, new Date(closes.getTime() + 1))).toBe('locked');
    expect(mockPhase(unpublished, windows, submitted, new Date('2026-11-10T13:59:59Z'))).toBe('locked');
    expect(mockPhase(unpublished, windows, submitted, new Date('2026-11-10T14:00:00Z'))).toBe('provisional');
  });

  it('is locked while a window is still open, even past 8pm', () => {
    expect(mockPhase(unpublished, windows, submitted, new Date(closes.getTime() - 1))).toBe('locked');
  });

  it('counts a window staff closed early (still 8pm)', () => {
    const early = [win({ status: 'closed' }), win({ status: 'closed' })];
    expect(mockPhase(unpublished, early, submitted, new Date('2026-11-10T07:00:00Z'))).toBe('locked');
    expect(mockPhase(unpublished, early, submitted, new Date('2026-11-10T14:00:00Z'))).toBe('provisional');
  });

  it('turns an elective (FBS) mock official at 8pm Dhaka with nobody publishing', () => {
    const electives = { resultsPublishedAt: null, electiveCount: 2 };
    expect(mockPhase(electives, windows, submitted, new Date(closes.getTime() + 1))).toBe('locked');
    expect(mockPhase(electives, windows, submitted, new Date('2026-11-10T13:59:59Z'))).toBe('locked');
    expect(mockPhase(electives, windows, submitted, new Date('2026-11-10T14:00:00Z'))).toBe('official');
    expect(mockPhase(electives, windows, null, new Date('2026-11-10T14:00:00Z'))).toBe('locked');
  });

  it('is locked without a submitted attempt or without windows', () => {
    const later = new Date(closes.getTime() + 60 * 60_000);
    expect(mockPhase(unpublished, windows, null, later)).toBe('locked');
    expect(mockPhase(unpublished, windows, { status: 'in_progress' }, later)).toBe('locked');
    expect(mockPhase(unpublished, [], submitted, later)).toBe('locked');
  });
});

describe('solutionsOpen', () => {
  it('opens on publish, whatever the windows', () => {
    expect(solutionsOpen({ resultsPublishedAt: new Date() }, [])).toBe(true);
  });
  it('needs closed windows and 8pm Dhaka, with no attempt required', () => {
    expect(solutionsOpen(unpublished, [], new Date('2026-11-10T15:00:00Z'))).toBe(false);
    expect(solutionsOpen(unpublished, windows, new Date(closes.getTime() - 1))).toBe(false);
    expect(solutionsOpen(unpublished, windows, new Date('2026-11-10T13:59:59Z'))).toBe(false);
    expect(solutionsOpen(unpublished, windows, new Date('2026-11-10T14:00:00Z'))).toBe(true);
  });
  it('elective mocks wait for 8pm too', () => {
    const t = { resultsPublishedAt: null, electiveCount: 2 };
    expect(solutionsOpen(t, windows, new Date(closes.getTime() + 1))).toBe(false);
    expect(solutionsOpen(t, windows, new Date('2026-11-10T14:00:00Z'))).toBe(true);
  });
});
