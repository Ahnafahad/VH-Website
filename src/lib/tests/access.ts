/**
 * Access control for the online tests module.
 *
 * Current policy: allowedProducts NULL → every logged-in (authorized) user can
 * take the test. Later, set tests.allowedProducts to a JSON array of products
 * (e.g. ["iba"]) to restrict per course — no code change needed here.
 */

import type { Test, UserWithProducts } from '@/lib/db/schema';
import { isStaffRole, isUltimateTesterEmail } from '@/lib/auth/roles';
import { MOCK_TRIAL, inMockTrialAccess } from '@/lib/mocks/trial';

export function isTestStaff(user: Pick<UserWithProducts, 'role'>): boolean {
  return isStaffRole(user.role);
}

/** Who may take a published mock for practice: Mock Access holders (not Mock 4 trial walk-ins), plus staff/QA. */
export function canPractiseMocks(user: Pick<UserWithProducts, 'role' | 'email' | 'mockAccess'>): boolean {
  return !!user.mockAccess || isTestStaff(user) || isUltimateTesterEmail(user.email);
}

export function canActivateTestWindow(user: Pick<UserWithProducts, 'role'>): boolean {
  return isStaffRole(user.role);
}

/** Product-only half of the access rule — usable where there's a product
 * (e.g. a leaderboard batch) but no specific user. */
export function isTestAllowedForProducts(test: Pick<Test, 'allowedProducts'>, products: string[]): boolean {
  if (!test.allowedProducts) return true;
  try {
    const required = JSON.parse(test.allowedProducts) as string[];
    if (!Array.isArray(required) || required.length === 0) return true;
    return required.some(p => products.includes(p));
  } catch {
    return true; // malformed config should never lock students out silently
  }
}

export function canAccessTest(user: Pick<UserWithProducts, 'role' | 'email' | 'batch' | 'products' | 'mockAccess' | 'fbsMocks'>, test: Test): boolean {
  if (isTestStaff(user) || isUltimateTesterEmail(user.email)) return true;
  if (test.status !== 'published') return false;
  // FBS Mocks holders sit FBS tests and mocks like FBS students (class materials never read this)
  const products = user.fbsMocks ? [...user.products, 'fbs'] : user.products;
  if (test.isMock) {
    if (test.id === MOCK_TRIAL.testId && inMockTrialAccess()) return true;
    // A mock with a batch set is limited to that batch. One that names products (the FBS Pre-Mock) follows
    // them; the rest are for Mock Access holders.
    if (test.mockBatch && user.batch !== test.mockBatch) return false;
    return test.allowedProducts ? isTestAllowedForProducts(test, products) : !!user.mockAccess;
  }
  return isTestAllowedForProducts(test, products);
}
