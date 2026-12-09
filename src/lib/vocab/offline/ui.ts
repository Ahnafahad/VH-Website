/**
 * Offline mode, browser glue (spec 5.1). Client only. Flag: NEXT_PUBLIC_LEXICORE_OFFLINE=1 (set together with the
 * server flag LEXICORE_OFFLINE). The Dexie store is imported lazily so it never lands in the default bundle.
 */
import type { OutboxEvent } from './client-store';

export const offlineUiEnabled = (): boolean => process.env.NEXT_PUBLIC_LEXICORE_OFFLINE === '1';

/** Broadcast after the outbox changes (queued or flushed) so mounted UI can refresh its counters. */
export const OUTBOX_CHANGED = 'lexicore-outbox-changed';
/** Message the service worker posts to open windows when the browser fires a background sync. */
export const SW_FLUSH_MESSAGE = 'lexicore-flush-outbox';
export const SYNC_TAG = 'lexicore-outbox';

/** Ask the browser for a background sync (Chromium/Android only; iOS falls back to the `online` event). */
export async function registerOutboxSync(): Promise<void> {
  try {
    const reg = (await navigator.serviceWorker?.ready) as (ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } }) | undefined;
    await reg?.sync?.register(SYNC_TAG);
  } catch { /* best effort */ }
}

/**
 * When the device is offline, keep a rating in the local outbox instead of losing it. Returns true if it was queued
 * (caller then treats the rating as saved). Online callers keep their own retry/unsaved handling.
 */
export async function queueIfOffline(kind: OutboxEvent['kind'], wordId: number, rating: OutboxEvent['rating']): Promise<boolean> {
  if (!offlineUiEnabled() || typeof navigator === 'undefined' || navigator.onLine) return false;
  const { enqueueRating } = await import('./client-store');
  await enqueueRating({ kind, wordId, rating });
  window.dispatchEvent(new Event(OUTBOX_CHANGED));
  void registerOutboxSync();
  return true;
}

/** Always queue (offline study session): the outbox is the single path to the server for these ratings. */
export async function queueOfflineRating(wordId: number, rating: OutboxEvent['rating']): Promise<void> {
  const { enqueueRating } = await import('./client-store');
  await enqueueRating({ kind: 'flashcard_rating', wordId, rating });
  void registerOutboxSync();
}
