'use client';

/**
 * Offline download + sync status (spec 5.1): download or refresh the exam bundle, see what is stored, see how many
 * ratings are waiting to sync, and sync now. Paid-plan feature (the bundle route answers 402 otherwise).
 */
import { useCallback, useEffect, useState } from 'react';
import { lxFs } from '@/lib/vocab/ui';
import { OUTBOX_CHANGED } from '@/lib/vocab/offline/ui';

type Phase = 'idle' | 'downloading' | 'syncing';
const UI_FONT = { fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' } as const;
const BTN = 'min-h-11 rounded-xl px-4 text-sm font-semibold disabled:opacity-50';

export default function OfflineManager({ examId, examName, onChanged }: { examId: number; examName: string; onChanged?: () => void }) {
  const [info, setInfo] = useState<{ words: number; savedAt: number } | null>(null);
  const [pending, setPending] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [msg, setMsg] = useState<{ ok: boolean; text: string; upgrade?: boolean } | null>(null);

  const refresh = useCallback(async () => {
    const { bundleInfo, outboxCount } = await import('@/lib/vocab/offline/client-store');
    setInfo(await bundleInfo(examId));
    setPending(await outboxCount());
  }, [examId]);

  useEffect(() => {
    void refresh();
    window.addEventListener(OUTBOX_CHANGED, refresh);
    return () => window.removeEventListener(OUTBOX_CHANGED, refresh);
  }, [refresh]);

  async function download() {
    setPhase('downloading'); setMsg(null);
    try {
      const { downloadBundle } = await import('@/lib/vocab/offline/client-store');
      const changed = await downloadBundle(examId);
      // Warm the offline study page so it can open without a connection (the service worker keeps it).
      await fetch('/vocab/offline').catch(() => undefined);
      setMsg({ ok: true, text: changed ? 'Downloaded. You can study offline now.' : 'Already up to date.' });
      await refresh();
      onChanged?.();
    } catch (e) {
      const status = /\((\d{3})\)/.exec(e instanceof Error ? e.message : '')?.[1];
      if (status === '402') setMsg({ ok: false, text: 'Offline study is part of the paid plan.', upgrade: true });
      else setMsg({ ok: false, text: navigator.onLine ? 'Download failed. Try again.' : 'You are offline. Connect to download.' });
    } finally {
      setPhase('idle');
    }
  }

  async function syncNow() {
    setPhase('syncing'); setMsg(null);
    try {
      const { flushOutbox } = await import('@/lib/vocab/offline/client-store');
      const { sent } = await flushOutbox();
      setMsg({ ok: true, text: sent > 0 ? `Synced ${sent} rating${sent === 1 ? '' : 's'}.` : 'Nothing to sync.' });
      await refresh();
    } catch {
      setMsg({ ok: false, text: 'Could not sync. We will retry when you are back online.' });
    } finally {
      setPhase('idle');
    }
  }

  return (
    <section aria-labelledby="lx-offline-h" className="flex flex-col gap-3 rounded-2xl border border-lx-border bg-lx-surface p-4" style={UI_FONT}>
      <h2 id="lx-offline-h" className="m-0 text-lx-text-primary" style={{ fontSize: lxFs('1rem'), fontWeight: 600 }}>Offline study: {examName}</h2>
      <p className="m-0 text-lx-text-secondary" style={{ fontSize: lxFs('0.875rem'), lineHeight: 1.45 }}>
        {info
          ? `${info.words} words saved ${new Date(info.savedAt).toLocaleDateString()}. Ratings made offline sync when you reconnect.`
          : 'Download this exam’s words to study without a connection. Ratings you make offline sync later.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void download()} disabled={phase !== 'idle'} className={`${BTN} bg-lx-text-primary text-lx-base`}>
          {phase === 'downloading' ? 'Downloading…' : info ? 'Check for updates' : 'Download for offline'}
        </button>
        {pending > 0 && (
          <button type="button" onClick={() => void syncNow()} disabled={phase !== 'idle'} className={`${BTN} border border-lx-border text-lx-text-primary`}>
            {phase === 'syncing' ? 'Syncing…' : `Sync ${pending} waiting`}
          </button>
        )}
      </div>
      <p role="status" aria-live="polite" className={`m-0 min-h-5 text-sm ${msg ? (msg.ok ? 'text-lx-success' : 'text-lx-danger') : 'sr-only'}`}>
        {msg?.text ?? ''}{msg?.upgrade && <> <a href="/lexicore/upgrade" className="underline">See plans</a></>}
      </p>
    </section>
  );
}
