/**
 * Browser-side offline store (Dexie over IndexedDB, which also works inside Capacitor webviews).
 * Client only: import from 'use client' modules, never from server code.
 */
import Dexie, { type Table } from 'dexie';
import type { BundleWord, SyncResult } from './core';

export interface StoredBundle { examId: number; version: string; words: BundleWord[]; savedAt: number }
export interface OutboxEvent {
  eventId: string; kind: 'flashcard_rating' | 'review_rating'; wordId: number;
  rating: 'got_it' | 'unsure' | 'missed_it'; clientTimestamp: number;
}

class OfflineDb extends Dexie {
  bundles!: Table<StoredBundle, number>;
  outbox!: Table<OutboxEvent, string>;
  constructor() {
    super('lexicore-offline');
    this.version(1).stores({ bundles: 'examId', outbox: 'eventId, clientTimestamp' });
  }
}

let _db: OfflineDb | null = null;
const odb = () => (_db ??= new OfflineDb());

/** Downloads (or refreshes, if the server has a newer version) an exam bundle. Returns true if data changed. */
export async function downloadBundle(examId: number): Promise<boolean> {
  const have = await odb().bundles.get(examId);
  const res = await fetch(`/api/vocab/exams/${examId}/bundle${have ? `?version=${have.version}` : ''}`);
  if (!res.ok) throw new Error(`bundle download failed (${res.status})`);
  const j = await res.json();
  if (j.upToDate) return false;
  await odb().bundles.put({ examId, version: j.version, words: j.words, savedAt: Date.now() });
  return true;
}

export const getBundle = (examId: number) => odb().bundles.get(examId);

/** Queue a rating locally (works offline). Each event has a UUID so the server can dedupe replays. */
export async function enqueueRating(e: Omit<OutboxEvent, 'eventId' | 'clientTimestamp'>): Promise<void> {
  await odb().outbox.add({ ...e, eventId: crypto.randomUUID(), clientTimestamp: Date.now() });
}

/** Flush the outbox in batches of 200. Applied, duplicate AND rejected events leave the queue (rejections are final). */
export async function flushOutbox(): Promise<{ sent: number; latencyMs: number }> {
  const started = Date.now();
  let sent = 0;
  for (;;) {
    const batch = await odb().outbox.orderBy('clientTimestamp').limit(200).toArray();
    if (batch.length === 0) break;
    const res = await fetch('/api/vocab/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ events: batch }),
    });
    if (!res.ok) break;                         // keep the queue; retry on the next online event
    const { results } = (await res.json()) as { results: SyncResult[] };
    await odb().outbox.bulkDelete(results.map((r) => r.eventId));
    sent += results.length;
  }
  return { sent, latencyMs: Date.now() - started };
}

export const outboxCount = () => odb().outbox.count();

/** Summary of a stored bundle for the UI (null = nothing downloaded). */
export async function bundleInfo(examId: number): Promise<{ version: string; words: number; savedAt: number } | null> {
  const b = await odb().bundles.get(examId);
  return b ? { version: b.version, words: b.words.length, savedAt: b.savedAt } : null;
}

export async function clearBundle(examId: number): Promise<void> {
  await odb().bundles.delete(examId);
}
