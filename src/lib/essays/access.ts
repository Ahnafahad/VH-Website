/**
 * Access control for Essays.
 *
 * - Grading, series management and every script are staff-only
 *   (admin | super_admin | instructor).
 * - Force-unlocking another grader's script and the per-grader comparison are
 *   admin-only (no instructors).
 * - A student sees a series when it is active and matches their product +
 *   batch (the shared LMS scope rule), and only ever their own submissions.
 */

import type { EssaySeries, UserWithProducts } from '@/lib/db/schema';
import { isAdminRole, isStaffRole } from '@/lib/auth/roles';
import { canAccessLmsContent } from '@/lib/lms/access';
import { MOCK_TRIAL, inMockTrialAccess } from '@/lib/mocks/trial';

export function isEssayStaff(user: Pick<UserWithProducts, 'role'>): boolean {
  return isStaffRole(user.role);
}

export function isEssayAdmin(user: Pick<UserWithProducts, 'role'>): boolean {
  return isAdminRole(user.role);
}

export function canSeeSeries(user: UserWithProducts, series: Pick<EssaySeries, 'id' | 'product' | 'batch' | 'status'>): boolean {
  if (isEssayStaff(user)) return true;
  if (series.status !== 'active') return false;
  // prompts stay hidden from trial walk-ins until the trial opens
  if (series.id === MOCK_TRIAL.essaySeriesId && inMockTrialAccess() && new Date() >= MOCK_TRIAL.startsAt) return true;
  if (series.product === 'mock') return !!user.mockAccess; // a mock's essays follow Mock Access
  if (series.product === 'fbs' && user.fbsMocks) return series.batch === null || user.batch === series.batch;
  // FBS Detailed students sit the FBS mocks too (tests allow ['fbs','fbs_detailed']); their essays must follow
  if (series.product === 'fbs' && user.products.includes('fbs_detailed')) return series.batch === null || user.batch === series.batch;
  return canAccessLmsContent(user, { product: series.product, batch: series.batch });
}
