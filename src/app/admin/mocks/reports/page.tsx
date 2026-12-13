import MockReportsClient from '@/components/admin/lms/MockReportsClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mock Reports | Admin' };

// Staff (admins and instructors) only: enforced by app/admin/layout.tsx, which also applies an instructor's
// hidden pages, and by requireStaff() on /api/admin/mocks/reports.
export default function MockReportsPage() {
  return <MockReportsClient />;
}
