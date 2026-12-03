'use client';

/**
 * Opens the LexiCore Wrap by itself when a learner enters LexiCore during the
 * wrap window (until 5 Dec 2026, 6 pm Dhaka). Once watched or closed it won't
 * pop up again on that device — a "Your Wrap" chip stays to replay it until
 * the window ends. `?wrap=1` forces it open (staff can add `&userId=`).
 */

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import type { LexiWrap as LexiWrapData } from '@/lib/vocab/wrap';
import { isLexiWrapLive } from '@/lib/vocab/wrap';
import LexiWrap from './LexiWrap';

const SEEN_KEY = 'lexicore-wrap-2026-seen';

function seen(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}
function markSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
}

export default function LexiWrapGate() {
  const pathname = usePathname();
  const params = useSearchParams();
  const forced = params.get('wrap') === '1';
  const asUser = params.get('userId');
  const [wrap, setWrap] = useState<LexiWrapData | null>(null);
  const [open, setOpen] = useState(false);

  const blocked = pathname.startsWith('/vocab/onboarding');

  useEffect(() => {
    if (blocked || (!forced && !isLexiWrapLive())) return;
    let alive = true;
    fetch(`/api/vocab/wrap${asUser ? `?userId=${encodeURIComponent(asUser)}` : ''}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(body => {
        if (!alive || !body?.wrap) return;
        setWrap(body.wrap as LexiWrapData);
        if (forced || (body.live && !seen())) setOpen(true);
      })
      .catch(() => { /* the wrap is a bonus — never block LexiCore */ });
    return () => { alive = false; };
  }, [blocked, forced, asUser]);

  const close = useCallback(() => { markSeen(); setOpen(false); }, []);

  if (!wrap || blocked) return null;
  return (
    <>
      {open && <LexiWrap wrap={wrap} onClose={close} />}
      <AnimatePresence>
        {!open && isLexiWrapLive() && (
          <motion.button
            type="button" onClick={() => setOpen(true)}
            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
            className="fixed right-4 z-[60] flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[13px] font-semibold shadow-lg md:bottom-6"
            style={{ bottom: 'calc(80px + env(safe-area-inset-bottom))', background: '#F4A828', color: '#0F0F0F', fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lexicore-logo.png" alt="" className="h-4 w-auto" />
            Your Wrap
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
