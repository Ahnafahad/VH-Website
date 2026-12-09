/** Pure Exam Mode unlock math (spec §3.4). No DB import so it is unit-testable. */

export interface ProgressTheme { wordIds: number[] }
export interface ProgressUnit { tier: string; themes: ProgressTheme[] }

/** Share of an exam's core themes (all words reviewed) required to unlock Exam Mode. */
export const EXAM_MODE_UNLOCK_RATIO = 0.7;

/**
 * How many of the exam's CORE themes are fully reviewed. A theme with no words
 * counts toward neither side.
 */
export function examCoreProgress(tree: ProgressUnit[], reviewed: ReadonlySet<number>) {
  let total = 0, completed = 0;
  for (const u of tree) {
    if (u.tier !== 'core') continue;
    for (const t of u.themes) {
      if (t.wordIds.length === 0) continue;
      total++;
      if (t.wordIds.every((id) => reviewed.has(id))) completed++;
    }
  }
  const ratio = total === 0 ? 0 : completed / total;
  return { total, completed, ratio, unlocked: total > 0 && ratio >= EXAM_MODE_UNLOCK_RATIO };
}
