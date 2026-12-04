import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Your BTH Wrap',
  robots: { index: false, follow: false },
};

export default function WrapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
