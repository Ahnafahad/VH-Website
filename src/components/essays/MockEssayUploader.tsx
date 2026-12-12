'use client';

/**
 * MockEssayUploader — the mock's "essay screen". One scan (a PDF with every essay) or loose photos go in
 * together; each page is then assigned to the essay it belongs to (a PDF is split evenly to start with,
 * so a 4-page PDF for 2 essays lands 2 + 2 and only needs a glance). Each essay is submitted through the
 * normal essays endpoints, so marking works exactly as for any essay series.
 * Every open part needs pages before Submit is enabled, and all parts go in ONE server call (one
 * transaction), so a paper is never half in. Pages are kept in IndexedDB until the submit succeeds
 * (a reload, or the camera evicting the tab on a phone, loses nothing), and a page already uploaded
 * is not uploaded again on retry.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, FileText, ImagePlus, Loader2, RotateCw, Trash2 } from 'lucide-react';
import {
  FULL_CROP, createPageSource, decodeImageFile, finalJpeg, makePreview, pdfToCanvases, type PageSource,
} from '@/lib/essays/image-prep';

export interface UploadTarget { essayIndex: number; label: string }

interface Props {
  seriesId: number;
  /** Essays that can still be submitted (open or sent back). */
  targets: UploadTarget[];
  onSubmitted: () => void;
}

type Uploaded = { key: string; width: number; height: number };
type Page = PageSource & { essay: number | null; uploaded?: Uploaded };
type Stored = Omit<Page, 'previewUrl'>;
type Busy = null | { label: string; pct?: number };
/** The exact JPEGs that will be uploaded, keyed by page id, shown on the review screen. */
type Final = { url: string; blob: Blob; width: number; height: number };

const MAX_PAGES_PER_ESSAY = 30;

async function putToR2(url: string, blob: Blob) {
  const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
}

/** Three tries with a short pause: phone networks drop single requests all the time. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= 2) throw e;
      await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
  }
}

// --- IndexedDB draft: one record per series, the pages without their preview URLs ---
function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  return new Promise(resolve => {
    if (typeof indexedDB === 'undefined') return resolve(undefined);
    const open = indexedDB.open('mock-essay-drafts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('drafts');
    open.onerror = () => resolve(undefined);
    open.onsuccess = () => {
      try {
        const req = run(open.result.transaction('drafts', mode).objectStore('drafts'));
        req.onsuccess = () => resolve(req.result as T);
        req.onerror = () => resolve(undefined);
      } catch { resolve(undefined); }
    };
  });
}
const loadDraft = (seriesId: number) => idb<Stored[]>('readonly', s => s.get(seriesId));
const saveDraft = (seriesId: number, pages: Page[]) =>
  idb('readwrite', s => s.put(pages.map(p => { const rest: Partial<Page> = { ...p }; delete rest.previewUrl; return rest; }), seriesId));
const clearDraft = (seriesId: number) => idb('readwrite', s => s.delete(seriesId));

export default function MockEssayUploader({ seriesId, targets, onSubmitted }: Props) {
  const [pages, setPages] = useState<Page[]>([]);
  const [photoTo, setPhotoTo] = useState<number>(targets[0]?.essayIndex ?? 1);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<Record<string, Final> | null>(null);
  const [checked, setChecked] = useState(false);
  const retakeId = useRef<string | null>(null);
  const retakeRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  useEffect(() => () => { pagesRef.current.forEach(p => URL.revokeObjectURL(p.previewUrl)); }, []);

  // Restore pages saved before a reload; then keep the saved copy in step with every change.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const saved = (await loadDraft(seriesId)) ?? [];
      const open = new Set(targets.map(t => t.essayIndex));
      const back: Page[] = [];
      for (const p of saved) {
        if (p.essay !== null && !open.has(p.essay)) continue; // that part is already in
        try { back.push({ ...p, previewUrl: await makePreview(p) }); } catch { /* unreadable, skip */ }
      }
      if (!alive) { back.forEach(p => URL.revokeObjectURL(p.previewUrl)); return; }
      if (back.length) setPages(prev => [...back, ...prev]);
      setRestored(true);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore once per series
  }, [seriesId]);
  useEffect(() => { if (restored) void saveDraft(seriesId, pages); }, [restored, seriesId, pages]);
  useEffect(() => {
    if (pages.length === 0) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pages.length]);

  const count = (essay: number) => pages.filter(p => p.essay === essay).length;

  const addPages = useCallback((made: PageSource[], assign: (i: number, total: number) => number | null) => {
    setPages(prev => [...prev, ...made.map((m, i) => ({ ...m, essay: assign(i, made.length) }))]);
  }, []);

  const onImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files); // the input is cleared right after this call, which empties a live FileList
    const made: PageSource[] = [];
    for (let i = 0; i < list.length; i++) {
      setBusy({ label: list.length > 1 ? `Preparing page ${i + 1} of ${list.length}…` : 'Preparing page…' });
      try { made.push(await createPageSource(await decodeImageFile(list[i]), { autoCrop: true, enhance: true })); }
      catch { setError('One of the files could not be read. Try the photo again, or use JPG/PNG.'); }
    }
    setBusy(null);
    addPages(made, () => photoTo);
  };

  const onPdf = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setError(null);
    setBusy({ label: 'Reading PDF…' });
    try {
      const canvases = await pdfToCanvases(f, (d, t) => setBusy({ label: `Reading PDF page ${d} of ${t}…` }));
      const made: PageSource[] = [];
      for (const c of canvases) made.push(await createPageSource(c, { autoCrop: false, enhance: false }));
      // split evenly across the essays still open; the student corrects any page below
      const per = Math.max(1, Math.ceil(made.length / targets.length));
      addPages(made, i => targets[Math.min(targets.length - 1, Math.floor(i / per))].essayIndex);
    } catch {
      setError('That PDF could not be opened. Is it password-protected or damaged?');
    }
    setBusy(null);
  };

  const rotate = async (i: number) => {
    const p = pages[i];
    const next = { ...p, rotation: ((p.rotation + 90) % 360) as PageSource['rotation'], crop: FULL_CROP, uploaded: undefined };
    setBusy({ label: 'Updating…' });
    try {
      const url = await makePreview(next);
      URL.revokeObjectURL(p.previewUrl);
      setPages(prev => prev.map(x => (x.id === p.id ? { ...next, previewUrl: url } : x)));
    } finally { setBusy(null); }
  };

  const remove = (i: number) => {
    URL.revokeObjectURL(pages[i].previewUrl);
    setPages(prev => prev.filter((_, j) => j !== i));
  };

  const assign = (i: number, essay: number | null) => setPages(prev => prev.map((p, j) => (j === i ? { ...p, essay } : p)));

  const ready = targets.filter(t => count(t.essayIndex) > 0);
  const missing = targets.filter(t => count(t.essayIndex) === 0);
  const tooMany = targets.find(t => count(t.essayIndex) > MAX_PAGES_PER_ESSAY);
  const unassigned = pages.filter(p => p.essay === null).length;

  const closeReview = () => {
    if (review) Object.values(review).forEach(f => URL.revokeObjectURL(f.url));
    setReview(null);
    setChecked(false);
  };

  const renderFinal = async (p: Page): Promise<Final> => {
    const f = await finalJpeg(p);
    return { ...f, url: URL.createObjectURL(f.blob) };
  };

  /** Builds the exact upload files so the student checks what instructors will see. */
  const openReview = async () => {
    setError(null);
    const todo = pages.filter(p => p.essay !== null);
    const out: Record<string, Final> = {};
    try {
      for (let i = 0; i < todo.length; i++) {
        setBusy({ label: `Preparing page ${i + 1} of ${todo.length} for review…`, pct: (i / todo.length) * 100 });
        out[todo[i].id] = await renderFinal(todo[i]);
      }
      setReview(out);
      setChecked(false);
    } catch {
      Object.values(out).forEach(f => URL.revokeObjectURL(f.url));
      setError('Could not prepare the pages for review. Try again.');
    }
    setBusy(null);
  };

  const onRetake = async (files: FileList | null) => {
    const id = retakeId.current;
    const file = files?.[0];
    if (!id || !file || !review) return;
    setBusy({ label: 'Preparing the new photo…' });
    try {
      const made = await createPageSource(await decodeImageFile(file), { autoCrop: true, enhance: true });
      const old = pagesRef.current.find(p => p.id === id)!;
      const next: Page = { ...made, essay: old.essay };
      const fin = await renderFinal(next);
      URL.revokeObjectURL(old.previewUrl);
      URL.revokeObjectURL(review[id].url);
      setPages(prev => prev.map(p => (p.id === id ? next : p)));
      setReview(r => { const copy = { ...r }; delete copy[id]; copy[next.id] = fin; return copy; });
      setChecked(false); // a new photo needs a fresh look
    } catch {
      setError('That photo could not be read. Try again.');
    }
    setBusy(null);
  };

  const submit = async () => {
    setError(null);
    const todo = pagesRef.current.filter(p => p.essay !== null);
    let done = todo.filter(p => p.uploaded).length;
    try {
      for (const p of todo) {
        if (p.uploaded) continue;
        const label = targets.find(t => t.essayIndex === p.essay)?.label ?? 'page';
        setBusy({ label: `Uploading ${label}, page ${done + 1} of ${todo.length}…`, pct: (done / todo.length) * 100 });
        // the very file the student approved on the review screen
        const { blob, width, height } = review?.[p.id] ?? await finalJpeg(p);
        const uploaded = await withRetry(async () => {
          const presign = await fetch(`/api/essays/${seriesId}/upload`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ essayIndex: p.essay, contentType: 'image/jpeg' }),
          });
          const pj = await presign.json().catch(() => ({}));
          if (!presign.ok) throw new Error(pj.error ?? 'Could not start the upload');
          await putToR2(pj.uploadUrl, blob);
          return { key: pj.key as string, width, height };
        });
        // remembered (and saved) so a retry or a reload never uploads this page again
        setPages(prev => prev.map(x => (x.id === p.id ? { ...x, uploaded } : x)));
        p.uploaded = uploaded;
        done++;
      }
      setBusy({ label: 'Submitting…', pct: 100 });
      const essays = targets.map(t => ({
        essayIndex: t.essayIndex,
        pages: todo.filter(p => p.essay === t.essayIndex).map(p => p.uploaded!),
      }));
      const res = await withRetry(() => fetch(`/api/essays/${seriesId}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ essays }),
      }));
      const body = await res.json().catch(() => ({}));
      // ALREADY_SUBMITTED after a retry means the first try landed: the whole paper is in (one transaction)
      if (!res.ok && body.code !== 'ALREADY_SUBMITTED') throw new Error(body.error ?? 'Submission failed');
      await clearDraft(seriesId);
      pagesRef.current.forEach(p => URL.revokeObjectURL(p.previewUrl));
      setPages([]);
      closeReview();
      setBusy(null);
      onSubmitted();
    } catch (e) {
      setBusy(null);
      setError(`${e instanceof Error ? e.message : 'Submission failed'}. Your pages are saved on this device: press Submit again.`);
    }
  };

  const sourceBtn = 'flex-1 min-w-[140px] flex flex-col items-center gap-2 rounded-xl border border-exam-border bg-exam-elevated px-4 py-5 text-sm font-semibold text-exam-ink hover:border-exam-gold/60 transition-colors disabled:opacity-50';
  const iconBtn = 'h-8 w-8 inline-flex items-center justify-center rounded-md bg-black/55 text-white hover:bg-black/75 disabled:opacity-30';

  return (
    <div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => { void onImages(e.target.files); e.target.value = ''; }} />
      <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={e => { void onImages(e.target.files); e.target.value = ''; }} />
      <input ref={pdfRef} type="file" accept="application/pdf" className="hidden" onChange={e => { void onPdf(e.target.files); e.target.value = ''; }} />

      <div className="flex flex-wrap gap-3">
        <button className={sourceBtn} disabled={!!busy} onClick={() => pdfRef.current?.click()}>
          <FileText className="w-6 h-6 text-exam-gold" /> Upload one PDF
          <span className="text-xs font-normal text-exam-ink-faint">all essays in one scan</span>
        </button>
        <button className={sourceBtn} disabled={!!busy} onClick={() => galleryRef.current?.click()}>
          <ImagePlus className="w-6 h-6 text-exam-gold" /> Choose images
          <span className="text-xs font-normal text-exam-ink-faint">select several at once</span>
        </button>
        <button className={sourceBtn} disabled={!!busy} onClick={() => cameraRef.current?.click()}>
          <Camera className="w-6 h-6 text-exam-gold" /> Take photo
          <span className="text-xs font-normal text-exam-ink-faint">one page at a time</span>
        </button>
      </div>

      {targets.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-exam-ink-muted">Photos go to:</span>
          {targets.map(t => (
            <button
              key={t.essayIndex}
              onClick={() => setPhotoTo(t.essayIndex)}
              aria-pressed={photoTo === t.essayIndex}
              className={`rounded-full border px-3 py-1.5 font-semibold ${photoTo === t.essayIndex ? 'border-exam-gold bg-exam-gold/15 text-exam-ink' : 'border-exam-border text-exam-ink-muted'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {busy && (
        <div className="mt-4 rounded-xl border border-exam-border bg-exam-elevated p-4">
          <div className="flex items-center gap-2 text-sm text-exam-ink"><Loader2 className="w-4 h-4 animate-spin" /> {busy.label}</div>
          {busy.pct !== undefined && (
            <div className="mt-3 h-2 rounded-full bg-exam-border overflow-hidden">
              <div className="h-full bg-exam-gold transition-[width]" style={{ width: `${busy.pct}%` }} />
            </div>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-exam-danger">{error}</p>}

      {pages.length > 0 && (
        <>
          <p className="mt-6 mb-3 text-xs text-exam-ink-faint">
            Check each page is sharp and sits under the right essay. Use the menu on a page to move it to another essay or leave it out.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {pages.map((p, i) => (
              <div key={p.id} className={`relative rounded-lg overflow-hidden border bg-white ${p.essay === null ? 'border-exam-danger/60 opacity-70' : 'border-exam-border'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.previewUrl} alt={`Page ${i + 1}`} className="w-full aspect-[3/4] object-contain bg-neutral-200" />
                <span className="absolute top-1.5 left-1.5 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold text-white">{i + 1}</span>
                <div className="absolute top-1.5 right-1.5 flex gap-1">
                  <button className={iconBtn} onClick={() => rotate(i)} disabled={!!busy} aria-label="Rotate"><RotateCw className="w-4 h-4" /></button>
                  <button className={iconBtn} onClick={() => remove(i)} disabled={!!busy} aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
                </div>
                <select
                  value={p.essay ?? ''}
                  onChange={e => assign(i, e.target.value === '' ? null : Number(e.target.value))}
                  disabled={!!busy}
                  aria-label={`Essay for page ${i + 1}`}
                  className="w-full border-t border-exam-border bg-exam-surface px-2 py-2 text-sm text-exam-ink"
                >
                  {targets.map(t => <option key={t.essayIndex} value={t.essayIndex}>{t.label}</option>)}
                  <option value="">Leave out</option>
                </select>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-exam-border bg-exam-elevated p-4 text-sm text-exam-ink-muted">
            {targets.map(t => (
              <p key={t.essayIndex}>
                <span className="text-exam-ink">{t.label}</span> · {count(t.essayIndex)} page{count(t.essayIndex) === 1 ? '' : 's'}
                {count(t.essayIndex) === 0 && <span className="text-exam-danger"> (add its pages: every part is submitted together)</span>}
              </p>
            ))}
            {unassigned > 0 && <p className="mt-1 text-exam-danger">{unassigned} page{unassigned === 1 ? ' is' : 's are'} set to “Leave out” and will not be uploaded.</p>}
            {tooMany && <p className="mt-1 text-exam-danger">{tooMany.label} can have at most {MAX_PAGES_PER_ESSAY} pages.</p>}
          </div>

          <button
            className="mt-6 w-full rounded-xl bg-exam-maroon py-4 text-base font-bold text-white hover:bg-exam-maroon-bright disabled:opacity-50"
            disabled={!!busy || missing.length > 0 || !!tooMany}
            onClick={openReview}
          >
            {missing.length > 0
              ? `Add pages for ${missing.map(t => t.label).join(', ')}`
              : `Review and submit ${ready.map(t => `${t.label} (${count(t.essayIndex)})`).join(' · ')}`}
          </button>
        </>
      )}

      {review && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-exam-base">
          <input ref={retakeRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => { void onRetake(e.target.files); e.target.value = ''; }} />
          <div className="max-w-2xl mx-auto px-4 pb-10" style={{ paddingTop: 'max(1.5rem, env(safe-area-inset-top))' }}>
            <h3 className="font-serif text-2xl font-semibold text-exam-ink">Check your pages</h3>
            <p className="mt-2 text-sm text-exam-ink-muted">
              These are the exact images your instructor will mark. Make sure every page is sharp, complete and the right way up.
              If you can&apos;t read a line easily, neither can we: retake it. Pages we can&apos;t read can&apos;t get marks.
            </p>
            <p className="mt-2 text-xs text-exam-ink-faint">
              For a good photo: daylight or a bright room, phone held flat above the page, the whole page in the frame, no shadow over the writing.
            </p>

            {targets.map(t => {
              const list = pages.filter(p => p.essay === t.essayIndex && review[p.id]);
              return (
                <section key={t.essayIndex} className="mt-8">
                  <h4 className="font-serif text-xl font-semibold text-exam-ink">{t.label} <span className="text-sm font-normal text-exam-ink-muted">· {list.length} page{list.length === 1 ? '' : 's'}</span></h4>
                  {list.map((p, n) => (
                    <figure key={p.id} className="mt-4 rounded-xl border border-exam-border bg-exam-surface overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={review[p.id].url} alt={`${t.label}, page ${n + 1}`} className="w-full h-auto bg-white" />
                      <figcaption className="flex items-center justify-between gap-3 border-t border-exam-border px-4 py-3">
                        <span className="text-sm text-exam-ink">Page {n + 1}</span>
                        <button
                          className="inline-flex items-center gap-2 rounded-lg border border-exam-border px-3 py-2 text-sm font-semibold text-exam-ink hover:border-exam-gold/60 disabled:opacity-50"
                          disabled={!!busy}
                          onClick={() => { retakeId.current = p.id; retakeRef.current?.click(); }}
                        >
                          <Camera className="w-4 h-4 text-exam-gold" /> Retake
                        </button>
                      </figcaption>
                    </figure>
                  ))}
                </section>
              );
            })}

            {busy && <p className="mt-6 flex items-center gap-2 text-sm text-exam-ink"><Loader2 className="w-4 h-4 animate-spin" /> {busy.label}</p>}
            {error && <p role="alert" className="mt-6 text-sm text-exam-danger">{error}</p>}

            <label className="mt-8 flex items-start gap-3 rounded-xl border border-exam-border bg-exam-elevated p-4 text-sm text-exam-ink">
              <input type="checkbox" className="mt-0.5 h-5 w-5 accent-exam-maroon" checked={checked} onChange={e => setChecked(e.target.checked)} />
              <span>I have checked every page above. They are readable and under the right {targets.length > 1 ? 'part' : 'essay'}. I understand <strong>submissions are final</strong>.</span>
            </label>
            <div className="mt-4 flex gap-3">
              <button className="flex-1 rounded-lg border border-exam-border py-3 text-sm text-exam-ink disabled:opacity-50" disabled={!!busy} onClick={closeReview}>Go back</button>
              <button className="flex-1 rounded-lg bg-exam-maroon py-3 text-sm font-bold text-white hover:bg-exam-maroon-bright disabled:opacity-50" disabled={!checked || !!busy} onClick={submit}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
