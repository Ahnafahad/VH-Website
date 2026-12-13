import { notFound } from 'next/navigation';
import DashboardScreen from '@/components/lms/DashboardScreen';
import { FIXTURES, type PreviewState } from './fixtures';

// Dev-only fixture preview of the student dashboard (no DB, no login).
// 404s outside development, like /dev-login.
export default async function LmsPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; hour?: string }>;
}) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const { state, hour } = await searchParams;
  const key: PreviewState = state === 'empty' || state === 'heavy' || state === 'worst' ? state : 'normal';
  const f = FIXTURES[key];
  const h = hour !== undefined && hour !== '' ? Number(hour) : NaN;
  return (
    <DashboardScreen
      data={f.data}
      userName={f.userName}
      studentId={f.studentId}
      userId={1}
      products={f.products}
      activeProduct={f.activeProduct}
      showMocks={key !== 'empty'}
      showRedline={key === 'heavy' || key === 'worst'}
      hourOverride={Number.isFinite(h) ? h : undefined}
    />
  );
}
