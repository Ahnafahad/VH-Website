/**
 * Per-exam percentage milestones (spec §3.4): 25 / 50 / 75 / 100 % of an exam's
 * word set reviewed. Added ALONGSIDE the existing badges ("Halfway There",
 * "The 800 Club" ...), which are untouched.
 *
 * Badge id: `exam_<slug with _>_<pct>`, e.g. `exam_gre_50`, `exam_bd_admissions_100`.
 */

import type { BadgeDefinition } from './definitions';

export const EXAM_MILESTONES = [25, 50, 75, 100] as const;

const EXAM_NAMES: Record<string, string> = {
  'bd-admissions': 'Admissions',
  sat: 'SAT',
  gre: 'GRE',
  'ielts-academic': 'IELTS',
  toefl: 'TOEFL',
};

export const examBadgeId = (slug: string, pct: number) => `exam_${slug.replace(/-/g, '_')}_${pct}`;

const CATEGORY: Record<number, BadgeDefinition['category']> = {
  25: 'short_term', 50: 'mid_term', 75: 'long_term', 100: 'long_term',
};

export const EXAM_BADGE_DEFS: readonly BadgeDefinition[] = Object.entries(EXAM_NAMES).flatMap(([slug, name]) =>
  EXAM_MILESTONES.map((pct) => ({
    id: examBadgeId(slug, pct),
    name: pct === 100 ? `${name} Complete` : `${name} ${pct}%`,
    description: pct === 100
      ? `Review every word in the ${name} word list at least once.`
      : `Review ${pct}% of the ${name} word list.`,
    category: CATEGORY[pct],
  })),
);

/** Milestones reached for covered/total words (total 0 -> none). */
export function milestonesReached(covered: number, total: number): number[] {
  if (total <= 0) return [];
  return EXAM_MILESTONES.filter((pct) => covered * 100 >= total * pct);
}
