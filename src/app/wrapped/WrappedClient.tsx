'use client';

/**
 * Client side of /wrapped — fetches and plays the central BTH Wrap. The
 * IBA-only gate (404 for everyone else) lives in page.tsx.
 */

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import type { Wrap } from '@/lib/wrap/types';
import BthWrap from '@/components/wrap/bth/BthWrap';
import { BTH, Peaks } from '@/components/wrap/bth/art';

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; wrap: Wrap }
  | { kind: 'signin' }
  | { kind: 'none'; message: string };

const serif = { fontFamily: 'var(--font-heading), Georgia, serif' } as const;

function WrapPage() {
  const params = useSearchParams();
  const userId = params.get('userId');
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [open, setOpen] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch(`/api/wrap${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`, { cache: 'no-store' })
      .then(async res => {
        const body = await res.json().catch(() => ({}));
        if (!alive) return;
        if (res.ok && body.wrap) setState({ kind: 'ready', wrap: body.wrap as Wrap });
        else if (res.status === 401) setState({ kind: 'signin' });
        else if (body?.code === 'NO_WRAP' || res.status === 403) setState({ kind: 'none', message: 'The BTH Wrap is made for our IBA students. If that’s you, make sure you’re signed in with the email we have on file.' });
        else setState({ kind: 'none', message: 'We couldn’t put your wrap together just now. Please try again in a minute.' });
      })
      .catch(() => alive && setState({ kind: 'none', message: 'You seem to be offline. Reconnect and try again.' }));
    return () => { alive = false; };
  }, [userId]);

  if (state.kind === 'ready' && open) return <BthWrap wrap={state.wrap} onClose={() => setOpen(false)} />;

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center" style={{ background: BTH.red, color: BTH.cream }}>
      <Peaks className="pointer-events-none absolute inset-0 h-full w-full" ink={BTH.deep} accent={BTH.sun} sun={state.kind === 'loading' ? 0.3 : 0.7} />
      <div className="relative max-w-sm">
        {state.kind === 'loading' && (
          <>
            <motion.p className="text-[clamp(30px,9vw,40px)] font-extrabold" style={serif} animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }}>
              Putting your year together…
            </motion.p>
            <p className="mt-3 opacity-80">This takes a few seconds.</p>
          </>
        )}
        {state.kind === 'ready' && (
          <>
            <h1 className="text-[clamp(34px,10vw,44px)] font-extrabold leading-tight" style={serif}>That was your year, {state.wrap.firstName}.</h1>
            <p className="mt-3 text-[17px] opacity-90">Now go and do your best. That&apos;s enough.</p>
            <div className="mt-8 flex flex-col gap-3">
              <button type="button" onClick={() => setOpen(true)} className="min-h-[52px] rounded-full text-[16px] font-semibold" style={{ background: BTH.cream, color: BTH.red }}>Watch again</button>
              <Link href="/dashboard" className="min-h-[44px] pt-3 text-[15px] font-medium underline-offset-4 hover:underline">Back to dashboard</Link>
            </div>
          </>
        )}
        {state.kind === 'signin' && (
          <>
            <h1 className="text-[clamp(32px,9vw,42px)] font-extrabold leading-tight" style={serif}>Your wrap is waiting.</h1>
            <p className="mt-3 text-[17px] opacity-90">Sign in to see it.</p>
            <a href="/auth/signin?callbackUrl=%2Fwrapped" className="mt-8 inline-flex min-h-[52px] items-center rounded-full px-8 text-[16px] font-semibold" style={{ background: BTH.cream, color: BTH.red }}>Sign in</a>
          </>
        )}
        {state.kind === 'none' && (
          <>
            <h1 className="text-[clamp(30px,9vw,40px)] font-extrabold leading-tight" style={serif}>No wrap here yet</h1>
            <p className="mt-3 text-[17px] opacity-90">{state.message}</p>
            <Link href="/" className="mt-8 inline-flex min-h-[52px] items-center rounded-full px-8 text-[16px] font-semibold" style={{ background: BTH.cream, color: BTH.red }}>Go home</Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function WrappedClient() {
  return <Suspense><WrapPage /></Suspense>;
}
