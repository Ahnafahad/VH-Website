import { describe, expect, it } from 'vitest';
import { writtenStatus } from '../written-status';

describe('writtenStatus', () => {
  it('is marked only when every essay the student sits is graded', () => {
    expect(writtenStatus([1, 2], [{ essayIndex: 1, status: 'graded' }, { essayIndex: 2, status: 'graded' }])).toBe('marked');
    expect(writtenStatus([1, 2], [{ essayIndex: 1, status: 'graded' }])).toBe('incomplete');
  });
  it('treats a sent-back script as incomplete, not missing', () => {
    expect(writtenStatus([1], [{ essayIndex: 1, status: 'rejected' }])).toBe('incomplete');
  });
  it('is pending while any script waits to be marked', () => {
    expect(writtenStatus([1, 2], [{ essayIndex: 1, status: 'graded' }, { essayIndex: 2, status: 'submitted' }])).toBe('pending');
  });
  it('ignores essays outside the student’s elective picks', () => {
    expect(writtenStatus([2], [{ essayIndex: 1, status: 'submitted' }, { essayIndex: 2, status: 'graded' }])).toBe('marked');
    expect(writtenStatus([1, 2], [])).toBe('none');
  });
});
