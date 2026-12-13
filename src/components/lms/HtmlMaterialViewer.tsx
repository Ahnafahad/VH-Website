'use client';

/**
 * HtmlMaterialViewer — shows an instructor-uploaded HTML material.
 *
 * The file is untrusted, so it renders in a sandboxed iframe (no allow-same-origin →
 * opaque origin, no access to the student's session). The serving route also sends a
 * matching CSP `sandbox`, so the protection holds even if the URL is opened directly.
 */

import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, RotateCw, WifiOff } from 'lucide-react';
import { trackFeature } from '@/lib/analytics/tracker';
import { HTML_MATERIAL_SANDBOX } from '@/lib/lms/html-material';

interface Props {
  materialId: number;
  title: string;
}

export default function HtmlMaterialViewer({ materialId, title }: Props) {
  useEffect(() => {
    trackFeature('material_opened', 'lms', { materialId, type: 'html' });
  }, [materialId]);

  const [frameKey, setFrameKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [offline, setOffline] = useState(false);

  // Loading and "taking a while" states; the iframe gives no status code, so a reload button stays available.
  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    const t = window.setTimeout(() => setSlow(true), 10_000);
    return () => window.clearTimeout(t);
  }, [frameKey]);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);

  const reload = () => setFrameKey((k) => k + 1);

  return (
    <div className="flex flex-col h-dvh bg-[#F2EBE3] overflow-hidden">
      <header className="flex items-center gap-3 px-3 sm:px-5 py-3 bg-white/95 border-b border-[#E8DDD5] flex-shrink-0">
        <a
          href="/dashboard"
          className="flex min-h-11 items-center gap-1.5 px-2 -ml-2 rounded-lg text-xs font-medium text-[#A86E58] hover:text-[#5A0B0F] hover:bg-[#FAF5EF] transition-colors flex-shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Dashboard</span>
        </a>
        <div className="w-px h-5 bg-[#E8DDD5] flex-shrink-0" />
        <h1 className="font-heading text-[15px] sm:text-base font-medium tracking-[-0.01em] text-[#1A0507] truncate">
          {title}
        </h1>
        <button
          type="button"
          onClick={reload}
          className="ml-auto flex min-h-11 items-center gap-1.5 px-2 rounded-lg text-xs font-medium text-[#A86E58] hover:text-[#5A0B0F] hover:bg-[#FAF5EF] transition-colors flex-shrink-0"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden />
          <span className="hidden sm:inline">Reload</span>
          <span className="sr-only sm:hidden">Reload material</span>
        </button>
      </header>
      {offline && (
        <p role="status" className="flex items-center gap-2 bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <WifiOff className="w-3.5 h-3.5 flex-shrink-0" aria-hidden />
          You&apos;re offline. What is on screen still works, but links and images may not load. Press Reload when you&apos;re back online.
        </p>
      )}
      {!loaded && (
        <p role="status" className="flex items-center gap-2 px-4 py-3 text-xs text-[#6F4A43]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />
          {slow ? 'This is taking longer than usual. Press Reload to try again, or check your connection.' : 'Loading material…'}
        </p>
      )}
      <iframe
        key={frameKey}
        onLoad={() => setLoaded(true)}
        title={title}
        src={`/api/lms/materials/${materialId}/html`}
        sandbox={HTML_MATERIAL_SANDBOX}
        referrerPolicy="no-referrer"
        className="flex-1 w-full border-0 bg-white"
      />
    </div>
  );
}
