import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/db', async () => (await import('@/lib/__tests__/test-db')).mockDbModule());
vi.mock('../core', async (orig) => {
  const actual = await orig<typeof import('../core')>();
  return { ...actual, redeemBlock: vi.fn(actual.redeemBlock) };
});

import { db, cohorts, cohortMemberships } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { redeemBlock } from '../core';
import { createCohort, redeemInvite, CohortError, canViewCohort } from '../service';

describe('cohort seat limit (M4)', () => {
  it('never admits more students than seatLimit', async () => {
    const { id, inviteCode } = await createCohort({ orgName: 'Org', name: 'C1', examId: null, seatLimit: 3, expiresAt: null, createdBy: 1 });
    const results: string[] = [];
    for (const u of [1, 2, 3, 4, 5, 6, 7]) {
      results.push(await redeemInvite(100 + u, inviteCode).then(() => 'ok', (e: CohortError) => e.code));
    }
    expect(results.filter((r) => r === 'ok')).toHaveLength(3);
    expect(new Set(results.filter((r) => r !== 'ok'))).toEqual(new Set(['FULL']));
    const members = await db.select().from(cohortMemberships).where(eq(cohortMemberships.cohortId, id));
    expect(members).toHaveLength(3);
  });

  it('the SQL guard holds even when the count read was stale (simulated race)', async () => {
    const { id, inviteCode } = await createCohort({ orgName: 'Org', name: 'C1b', examId: null, seatLimit: 1, expiresAt: null, createdBy: 1 });
    await redeemInvite(150, inviteCode);
    // A racing request whose pre-check saw an empty cohort: redeemBlock says "fine", the INSERT must still refuse.
    vi.mocked(redeemBlock).mockReturnValueOnce(null);
    await expect(redeemInvite(151, inviteCode)).rejects.toMatchObject({ code: 'FULL' });
    const members = await db.select().from(cohortMemberships).where(eq(cohortMemberships.cohortId, id));
    expect(members).toHaveLength(1);
  });

  it('a full cohort refuses a new student but is idempotent for a member', async () => {
    const { inviteCode } = await createCohort({ orgName: 'Org', name: 'C2', examId: null, seatLimit: 1, expiresAt: null, createdBy: 1 });
    await redeemInvite(200, inviteCode);
    await expect(redeemInvite(201, inviteCode)).rejects.toMatchObject({ code: 'FULL' });
    await expect(redeemInvite(200, inviteCode)).resolves.toBeTruthy();
  });

  it('stores only a keyed hash and accepts the code in any case or format', async () => {
    const { id, inviteCode } = await createCohort({ orgName: 'Org', name: 'C3', examId: null, seatLimit: 2, expiresAt: null, createdBy: 1 });
    const [row] = await db.select().from(cohorts).where(eq(cohorts.id, id));
    expect(row.inviteCodeHash).not.toContain(inviteCode.replace(/-/g, ''));
    await expect(redeemInvite(300, inviteCode.toLowerCase().replace(/-/g, ' '))).resolves.toBeTruthy();
    await expect(redeemInvite(301, 'WRONG-CODE-XXXX')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('canViewCohort (M3)', () => {
  it('admins see all; instructors only as a teacher member', async () => {
    const { id } = await createCohort({ orgName: 'Org', name: 'C4', examId: null, seatLimit: 2, expiresAt: null, createdBy: 1 });
    expect(await canViewCohort({ id: 9, role: 'admin' }, id)).toBe(true);
    expect(await canViewCohort({ id: 9, role: 'instructor' }, id)).toBe(false);
    await db.insert(cohortMemberships).values({ cohortId: id, userId: 9, role: 'teacher' });
    expect(await canViewCohort({ id: 9, role: 'instructor' }, id)).toBe(true);
  });
});
