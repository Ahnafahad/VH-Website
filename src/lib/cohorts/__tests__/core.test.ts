import { describe, it, expect } from 'vitest';
import { generateInviteCode, normalizeInviteCode, hashInviteCode } from '../core';
import { canTransition, contrastStatusFor } from '@/lib/content-review/core';

describe('cohort invite codes', () => {
  it('generates XXXX-XXXX and normalises to the same hash', () => {
    const c = generateInviteCode();
    expect(c).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(hashInviteCode(normalizeInviteCode(c.toLowerCase()))).toBe(hashInviteCode(normalizeInviteCode(c)));
  });
});

describe('content review transitions', () => {
  it('enforces draft -> approved -> published', () => {
    expect(canTransition('draft', 'approved')).toBe(true);
    expect(canTransition('draft', 'published')).toBe(false);
    expect(canTransition('approved', 'published')).toBe(true);
    expect(canTransition('rejected', 'published')).toBe(false);
    expect(contrastStatusFor('published')).toBe('approved');
  });
});
