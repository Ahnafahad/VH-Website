/**
 * Access control layer — backed by Turso (libSQL).
 * Single source of truth: users + user_access tables.
 * 60-second per-email cache to reduce DB round-trips.
 */
import { db } from '@/lib/db';
import { users, userAccess } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import type { UserWithProducts, UserProduct } from '@/lib/db/schema';
import { isStaffRole, isSuperAdminRole } from '@/lib/auth/roles';

// ─── Cache ────────────────────────────────────────────────────────────────────

interface CacheEntry {
  user: UserWithProducts | null;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60_000;

export function clearAccessControlCache(email?: string) {
  if (email) {
    cache.delete(email.toLowerCase());
  } else {
    cache.clear();
  }
}

// ─── Core lookup ─────────────────────────────────────────────────────────────

export async function getCachedUser(email: string): Promise<UserWithProducts | null> {
  const key = email.toLowerCase();
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) return cached.user;

  const user = await fetchUserWithProducts(key);
  cache.set(key, { user, expiresAt: now + CACHE_TTL_MS });
  return user;
}

async function fetchUserWithProducts(email: string): Promise<UserWithProducts | null> {
  const row = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), eq(users.status, 'active')))
    .get();

  if (!row) return null;

  const access = await db
    .select({ product: userAccess.product })
    .from(userAccess)
    .where(and(eq(userAccess.userId, row.id), eq(userAccess.active, true)));

  return withProducts(row, access.map(a => a.product));
}

/** `mock` (Mock Access) is split out of the LMS product list into its own flag. */
function withProducts(row: typeof users.$inferSelect, products: string[]): UserWithProducts {
  return {
    ...row,
    products: products.filter(p => p !== 'mock' && p !== 'fbs_mocks') as UserProduct[],
    mockAccess: products.includes('mock'),
    fbsMocks: products.includes('fbs_mocks'),
  };
}

// ─── Access checks ────────────────────────────────────────────────────────────

export async function isEmailAuthorized(email: string): Promise<boolean> {
  const user = await getCachedUser(email.toLowerCase());
  return user !== null;
}

export async function isAdminEmail(email: string): Promise<boolean> {
  const user = await getCachedUser(email.toLowerCase());
  // NB: staff-level, not admin-level — instructors pass. Name predates the role.
  return isStaffRole(user?.role);
}

export async function isSuperAdminEmail(email: string): Promise<boolean> {
  const user = await getCachedUser(email.toLowerCase());
  return isSuperAdminRole(user?.role);
}

export async function getUserByEmail(email: string): Promise<UserWithProducts | null> {
  return getCachedUser(email.toLowerCase());
}

export async function getUserById(id: number): Promise<UserWithProducts | null> {
  const row = await db.select().from(users).where(eq(users.id, id)).get();
  if (!row) return null;
  const access = await db
    .select({ product: userAccess.product })
    .from(userAccess)
    .where(and(eq(userAccess.userId, row.id), eq(userAccess.active, true)));
  return withProducts(row, access.map(a => a.product));
}

// ─── Product/access helpers ───────────────────────────────────────────────────

/** Derive legacy accessTypes + mockAccess from the products array */
export function computeAccessFromProducts(user: UserWithProducts) {
  const isAdmin = isStaffRole(user.role);
  const p = user.products;
  return {
    accessTypes: {
      IBA: isAdmin || p.includes('iba'),
      FBS: isAdmin || p.includes('fbs'),
    },
    mockAccess: {
      duIba:       isAdmin || p.includes('iba'),
      bupIba:      isAdmin || p.includes('iba'),
      duFbs:       isAdmin || p.includes('fbs'),
      bupFbs:      isAdmin || p.includes('fbs'),
      fbsDetailed: isAdmin || p.includes('fbs_detailed'),
      mocks:       isAdmin || !!user.mockAccess || !!user.fbsMocks,
    },
  };
}

export async function hasProduct(email: string, product: UserProduct): Promise<boolean> {
  const user = await getCachedUser(email.toLowerCase());
  if (!user) return false;
  if (isStaffRole(user.role)) return true;
  return user.products.includes(product);
}

// ─── Admin product-grant helpers ──────────────────────────────────────────────

/** Either the shared client or a transaction handle (both expose insert/select/update). */
export type DbExecutor = Pick<typeof db, 'insert' | 'select' | 'update'>;

export async function grantProduct(userId: number, product: UserProduct, grantedBy?: number, exec: DbExecutor = db) {
  await exec
    .insert(userAccess)
    .values({ userId, product, active: true, grantedBy })
    .onConflictDoUpdate({
      target: [userAccess.userId, userAccess.product],
      set: { active: true, grantedBy },
    });
  clearAccessControlCache();
}

export async function revokeProduct(userId: number, product: UserProduct) {
  await db
    .update(userAccess)
    .set({ active: false })
    .where(and(eq(userAccess.userId, userId), eq(userAccess.product, product)));
  clearAccessControlCache();
}
