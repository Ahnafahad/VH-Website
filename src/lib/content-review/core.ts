/**
 * Unified editorial review queue (spec §6.3). Pure state machine:
 * draft -> approved -> published; rejected is reachable from any state and can be
 * reopened to draft. No DB import.
 */

export type ReviewKind = 'sense' | 'translation' | 'contrast' | 'question' | 'word';
export type ReviewStatus = 'draft' | 'approved' | 'published' | 'rejected';

export const REVIEW_KINDS: readonly ReviewKind[] = ['sense', 'translation', 'contrast', 'question', 'word'];

const NEXT: Record<ReviewStatus, ReviewStatus[]> = {
  draft: ['approved', 'rejected'],
  approved: ['published', 'rejected', 'draft'],
  published: ['rejected', 'draft'],
  rejected: ['draft'],
};

export function canTransition(from: ReviewStatus, to: ReviewStatus): boolean {
  return NEXT[from]?.includes(to) ?? false;
}

/** Legacy contrasts only know draft/approved: map the shared vocabulary onto it. */
export function contrastStatusFor(to: ReviewStatus): 'draft' | 'approved' {
  return to === 'approved' || to === 'published' ? 'approved' : 'draft';
}

export interface QueueItem {
  kind: ReviewKind;
  id: number;
  status: ReviewStatus;
  title: string;
  detail: string;
}

/** Staff may view and set draft/approved/rejected; only the admin tier may publish (security review M5). */
export function canSetStatus(role: string | null | undefined, to: ReviewStatus): boolean {
  if (to !== 'published') return true;
  return role === 'admin' || role === 'super_admin';
}
