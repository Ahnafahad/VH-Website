/**
 * Offline mode, pure parts (spec §5.1). No DB / browser imports.
 * Flag: LEXICORE_OFFLINE=1.
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';

export function offlineEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEXICORE_OFFLINE === '1' || env.LEXICORE_OFFLINE === 'true';
}

export const MAX_SYNC_EVENTS = 200;
export const MAX_EVENT_AGE_MS = 7 * 86_400_000;
export const MAX_FUTURE_SKEW_MS = 5 * 60_000;

/** Only scheduling-type events replay offline; quiz answers and Last Word chains are server-authoritative (points). */
export const SYNCABLE_KINDS = ['flashcard_rating', 'review_rating'] as const;
export const ALL_KINDS = ['flashcard_rating', 'review_rating', 'quiz_answer', 'last_word_chain'] as const;

export const syncEventSchema = z.object({
  eventId: z.string().uuid(),
  kind: z.enum(ALL_KINDS),
  wordId: z.number().int().positive(),
  rating: z.enum(['got_it', 'unsure', 'missed_it']).optional(),
  clientTimestamp: z.number().int().positive(),   // epoch ms
});
export const syncBatchSchema = z.object({ events: z.array(syncEventSchema).min(1).max(MAX_SYNC_EVENTS) });
export type SyncEvent = z.infer<typeof syncEventSchema>;

export type TimestampVerdict = 'ok' | 'too_old' | 'future';
export function classifyTimestamp(clientMs: number, nowMs: number): TimestampVerdict {
  if (clientMs > nowMs + MAX_FUTURE_SKEW_MS) return 'future';
  if (nowMs - clientMs > MAX_EVENT_AGE_MS) return 'too_old';
  return 'ok';
}

export type SyncOutcome = 'applied' | 'rejected' | 'duplicate';
export interface SyncResult { eventId: string; result: SyncOutcome; detail?: string }

/** Pre-DB validation of one event; returns a rejection detail or null when it may be applied. */
export function preflight(e: SyncEvent, nowMs: number): string | null {
  if (!(SYNCABLE_KINDS as readonly string[]).includes(e.kind)) return 'kind_requires_online';
  if (!e.rating) return 'missing_rating';
  const v = classifyTimestamp(e.clientTimestamp, nowMs);
  return v === 'ok' ? null : v;
}

export interface BundleWord {
  id: number; word: string; definition: string; partOfSpeech: string; exampleSentence: string;
  synonyms: string[]; antonyms: string[]; ipaUk: string | null; ipaUs: string | null; collocations: string[];
}

export function parseJsonArray(v: string | null | undefined): string[] {
  if (!v) return [];
  try { const a = JSON.parse(v); return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
}

/** Stable content hash: same words => same version, regardless of row order. */
export function bundleVersion(words: BundleWord[]): string {
  const sorted = [...words].sort((a, b) => a.id - b.id);
  return createHash('sha1').update(JSON.stringify(sorted)).digest('hex').slice(0, 16);
}
