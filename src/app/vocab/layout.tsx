import type { Metadata, Viewport } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { Suspense } from 'react';
import LexiMotionConfig from '@/components/vocab/LexiMotionConfig';
import LexiWrapGate from '@/components/vocab/wrap/LexiWrapGate';

export const metadata: Metadata = {
  title: 'LexiCore — VH Vocabulary',
  description: 'Master 1,000+ words through smart flashcards, AI-powered quizzes, and daily practice.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'LexiCore',
  },
  icons: {
    apple: '/icons/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F0F0F',
  viewportFit: 'cover',
};

export default async function VocabRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  // No login before value: anonymous visitors get the real onboarding, not a wall.
  if (!session) redirect('/lexicore');

  return (
    <LexiMotionConfig>
      {children}
      <Suspense fallback={null}><LexiWrapGate /></Suspense>
    </LexiMotionConfig>
  );
}
