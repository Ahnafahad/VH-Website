import { describe, expect, it } from 'vitest';
import { parseEssays, validateEssays, validateItemMarks } from '../prompts';

describe('short-answer parts (items)', () => {
  it('accepts exactly one 0 / 0.5 / 1 per question', () => {
    expect(validateItemMarks([0, 0.5, 1], 3)).toEqual({ marks: [0, 0.5, 1] });
    expect(validateItemMarks([0, 1], 3)).toHaveProperty('error');
    expect(validateItemMarks([0, 0.75, 1], 3)).toHaveProperty('error');
    expect(validateItemMarks('1,1,1', 3)).toHaveProperty('error');
  });
  it('keeps items through parse and the admin editor', () => {
    const row = { essays: JSON.stringify([{ prompt: 'Essay', max: 10 }, { prompt: 'EC', max: 2, items: ['a', 'b'] }]), essayCount: 2, prompt: '', totalMarks: 12 };
    const essays = parseEssays(row);
    expect(essays[0].items).toBeUndefined();
    expect(essays[1].items).toEqual(['a', 'b']);
    expect(validateEssays(essays)).toEqual({ essays });
  });
});
