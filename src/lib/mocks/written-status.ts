/**
 * One student's written-part (essay series) state for the staff results page. Pure, no DB.
 * A series stores one submission per essay, so "marked" means every essay this student sits is graded.
 */

export type WrittenStatus = 'marked' | 'pending' | 'incomplete' | 'none';

/**
 * @param expected 1-based essay indexes this student writes (all of them, or their elective picks)
 * @param subs     this student's submissions in the series
 */
export function writtenStatus(expected: number[], subs: { essayIndex: number; status: string }[]): WrittenStatus {
  const mine = subs.filter(s => expected.includes(s.essayIndex));
  if (mine.length === 0) return 'none';
  if (mine.some(s => s.status === 'submitted')) return 'pending';
  const graded = new Set(mine.filter(s => s.status === 'graded').map(s => s.essayIndex));
  return expected.every(i => graded.has(i)) ? 'marked' : 'incomplete';
}
