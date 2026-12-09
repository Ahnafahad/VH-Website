'use client';

/**
 * Mount-only: flushes the offline rating outbox whenever the device comes back online, when the app becomes
 * visible, and when the service worker reports a background sync. Renders nothing. No-op unless the offline flag is on.
 */
import { useEffect } from 'react';
import { OUTBOX_CHANGED, SW_FLUSH_MESSAGE, offlineUiEnabled } from '@/lib/vocab/offline/ui';

export default function OfflineSync() {
  useEffect(() => {
    if (!offlineUiEnabled()) return;
    let running = false;
    const flush = async () => {
      if (running || !navigator.onLine) return;
      running = true;
      try {
        const { outboxCount, flushOutbox } = await import('@/lib/vocab/offline/client-store');
        if ((await outboxCount()) > 0) {
          await flushOutbox();
          window.dispatchEvent(new Event(OUTBOX_CHANGED));
        }
      } catch { /* keep the queue; retry on the next trigger */ } finally { running = false; }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void flush(); };
    const onMessage = (e: MessageEvent) => { if (e.data?.type === SW_FLUSH_MESSAGE) void flush(); };
    window.addEventListener('online', flush);
    document.addEventListener('visibilitychange', onVisible);
    navigator.serviceWorker?.addEventListener('message', onMessage);
    void flush();
    return () => {
      window.removeEventListener('online', flush);
      document.removeEventListener('visibilitychange', onVisible);
      navigator.serviceWorker?.removeEventListener('message', onMessage);
    };
  }, []);
  return null;
}
