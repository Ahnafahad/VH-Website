import { notFound } from 'next/navigation';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminMobileHeader from '@/components/admin/AdminMobileHeader';
import AdminMotionConfig from '@/components/admin/AdminMotionConfig';
import { AdminProductProvider } from '@/components/admin/AdminProductContext';
import { AdminNavScopeProvider } from '@/components/admin/AdminNavScope';
import TodayQueue from '@/components/admin/TodayQueue';
import TodayClient from '@/components/admin/lms/TodayClient';
import type { BatchOption, TodaySession } from '@/components/admin/lms/TodayClient';

// Dev-only fixture preview of the admin shell (no DB, no login). 404s outside development, like /dev/lms-preview.
// Pass ?role=instructor|admin|super_admin (default admin). Nav badges come from /api/admin/nav-badges:
// intercept that request in the screenshot script.
export const dynamic = 'force-dynamic';

const MIN = 60_000;

function fixtures(now: number): TodaySession[] {
  const base = { product: 'iba', batch: '2026-27', description: null, meetLink: null, recallBotId: null, recording: null, offlineShowcase: [] };
  return [
    { ...base, id: 1, title: 'Vocabulary: Latin roots', subject: 'English', scheduledAt: now - 20 * MIN, durationMinutes: 90, status: 'scheduled',
      homework: [{ id: 11, title: 'Roots worksheet 4', dueAt: now + 26 * 60 * MIN }], attendanceCount: 0, materialsCount: 2, pendingReviewCount: 3 },
    { ...base, id: 2, title: 'Quadratic equations, set B', subject: 'Math', scheduledAt: now + 3 * 60 * MIN, durationMinutes: 75, status: 'scheduled',
      homework: [], attendanceCount: 0, materialsCount: 1, pendingReviewCount: 0 },
    { ...base, id: 3, title: 'Reading comprehension drill', subject: 'English', scheduledAt: now - 5 * 60 * MIN, durationMinutes: 60, status: 'completed',
      homework: [], attendanceCount: 28, materialsCount: 3, pendingReviewCount: 0 },
  ];
}

const BATCHES: BatchOption[] = [
  { id: 1, name: '2026-27', product: 'iba', status: 'active' },
  { id: 2, name: '2027-28', product: 'iba', status: 'active' },
];

export default async function AdminPreviewPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const { role: r } = await searchParams;
  const role = r === 'instructor' || r === 'super_admin' ? r : 'admin';
  const now = Date.now();
  return (
    <AdminMotionConfig>
      <AdminProductProvider>
        <div style={{ display: 'flex', minHeight: '100dvh', background: '#FFFFFF', colorScheme: 'light' }}>
          <AdminSidebar adminName="Admin One" adminEmail="admin1@example.com" role={role} />
          <AdminMobileHeader adminName="Admin One" adminEmail="admin1@example.com" role={role} />
          <style>{`
            #admin-main { margin-left: 0; padding-top: 56px; padding-bottom: calc(56px + env(safe-area-inset-bottom)); }
            @media (min-width: 768px) { #admin-main { margin-left: 240px; padding-top: 0; padding-bottom: 0; } }
          `}</style>
          <main id="admin-main" style={{ flex: 1, minHeight: '100dvh', background: '#FFFFFF' }}>
            <div style={{ padding: 24, maxWidth: '100%' }}>
              <AdminNavScopeProvider value={{ role, hidden: [] }}>
                <TodayQueue role={role} />
                <TodayClient initial={{ sessions: fixtures(now), assignmentsDue48h: 2 }} batches={BATCHES} adminName="Admin One" />
              </AdminNavScopeProvider>
            </div>
          </main>
        </div>
      </AdminProductProvider>
    </AdminMotionConfig>
  );
}
