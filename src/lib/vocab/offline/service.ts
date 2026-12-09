/**
 * Offline bundle assembly and idempotent sync replay (spec §5.1). Server stays authoritative:
 * replay updates scheduling and attempt stats only; no points or badges are awarded for offline events.
 */
import { and, eq, inArray } from 'drizzle-orm';
import { db, vocabWords, vocabUserWordRecords, vocabUserProgress, vocabSyncEvents } from '@/lib/db';
import { getExamWordIds } from '@/lib/vocab/exams/service';
import { nextSrsState, initialSrsState } from '@/lib/vocab/srs/engine';
import { maxIntervalForDeadline } from '@/lib/vocab/srs/deadline-cap';
import { nextAttemptStats } from '@/lib/vocab/attempt-stats';
import { flashcardDelta } from '@/lib/vocab/mastery-score';
import { canAccessWord } from '@/lib/vocab/access-check';
import { bundleVersion, parseJsonArray, preflight, type BundleWord, type SyncEvent, type SyncResult } from './core';

export async function buildBundle(examId: number): Promise<{ version: string; examId: number; words: BundleWord[] }> {
  const ids = await getExamWordIds(examId);
  const words: BundleWord[] = [];
  for (let i = 0; i < ids.length; i += 500) {
    const rows = await db.select().from(vocabWords)
      .where(and(inArray(vocabWords.id, ids.slice(i, i + 500)), eq(vocabWords.reviewStatus, 'published')));
    for (const r of rows) {
      words.push({
        id: r.id, word: r.word, definition: r.definition, partOfSpeech: r.partOfSpeech, exampleSentence: r.exampleSentence,
        synonyms: parseJsonArray(r.synonyms), antonyms: parseJsonArray(r.antonyms),
        ipaUk: r.ipaUk ?? null, ipaUs: r.ipaUs ?? null, collocations: parseJsonArray(r.collocations),
      });
    }
  }
  words.sort((a, b) => a.id - b.id);
  return { version: bundleVersion(words), examId, words };
}

async function applyRating(userId: number, e: SyncEvent, now: Date): Promise<{ ok: boolean; detail?: string }> {
  const rating = e.rating!;
  const at = new Date(e.clientTimestamp);
  if (!(await canAccessWord(userId, e.wordId))) return { ok: false, detail: 'locked' };
  const [existing] = await db.select().from(vocabUserWordRecords)
    .where(and(eq(vocabUserWordRecords.userId, userId), eq(vocabUserWordRecords.wordId, e.wordId))).limit(1);
  const [progress] = await db.select({ deadline: vocabUserProgress.deadline }).from(vocabUserProgress)
    .where(eq(vocabUserProgress.userId, userId)).limit(1);
  const cap = maxIntervalForDeadline(progress?.deadline ?? null, now);

  if (existing?.lastInteractionAt && existing.lastInteractionAt.getTime() > at.getTime()) {
    return { ok: false, detail: 'superseded' };   // a newer online interaction already happened
  }
  const prev = existing
    ? { intervalDays: existing.srsIntervalDays ?? 1, easeFactor: existing.srsEaseFactor ?? 2.5, repetitions: existing.srsRepetitions ?? 0, nextReviewDate: existing.srsNextReviewDate ?? at }
    : initialSrsState();
  const srs = existing ? nextSrsState(prev, rating, cap) : prev;
  const stats = nextAttemptStats(existing ?? null, rating);
  const delta = flashcardDelta(rating, existing?.masteryScore ?? 0);
  const fields = {
    masteryScore: (existing?.masteryScore ?? 0) + delta.scoreDelta, masteryLevel: delta.newLevel,
    srsIntervalDays: srs.intervalDays, srsEaseFactor: srs.easeFactor, srsRepetitions: srs.repetitions, srsNextReviewDate: srs.nextReviewDate,
    inSrsPool: true, totalAttempts: stats.totalAttempts, correctAttempts: stats.correctAttempts,
    accuracyRate: stats.accuracyRate, consecutiveCorrect: stats.consecutiveCorrect, consecutiveWrong: stats.consecutiveWrong,
    lastInteractionAt: at, lastSeenAt: at, updatedAt: now,
  };
  if (existing) {
    await db.update(vocabUserWordRecords).set(fields)
      .where(and(eq(vocabUserWordRecords.userId, userId), eq(vocabUserWordRecords.wordId, e.wordId)));
  } else {
    await db.insert(vocabUserWordRecords).values({
      ...fields, userId, wordId: e.wordId, exposureCount: 1, exposurePoints: 0, longGapCorrect: false,
      timesAsDistractor: 0, createdAt: now,
    });
  }
  return { ok: true };
}

/** Replays events oldest-first. Replays of a known eventId return 'duplicate' without side effects. */
export async function applySyncBatch(userId: number, events: SyncEvent[], now: Date = new Date()): Promise<SyncResult[]> {
  const out: SyncResult[] = [];
  const ordered = [...events].sort((a, b) => a.clientTimestamp - b.clientTimestamp);
  for (const e of ordered) {
    const reject = preflight(e, now.getTime());
    // Claim the event id first: the unique key is the idempotency lock.
    const claim = await db.insert(vocabSyncEvents).values({
      eventId: e.eventId, userId, kind: e.kind, payload: JSON.stringify({ wordId: e.wordId, rating: e.rating }),
      clientTimestamp: new Date(e.clientTimestamp), result: reject ? 'rejected' : 'applied', resultDetail: reject,
    }).onConflictDoNothing().returning({ id: vocabSyncEvents.id });
    if (claim.length === 0) { out.push({ eventId: e.eventId, result: 'duplicate' }); continue; }
    if (reject) { out.push({ eventId: e.eventId, result: 'rejected', detail: reject }); continue; }
    try {
      const r = await applyRating(userId, e, now);
      if (!r.ok) {
        await db.update(vocabSyncEvents).set({ result: 'rejected', resultDetail: r.detail }).where(eq(vocabSyncEvents.eventId, e.eventId));
        out.push({ eventId: e.eventId, result: 'rejected', detail: r.detail });
      } else out.push({ eventId: e.eventId, result: 'applied' });
    } catch (err) {
      // Release the claim so the client's retry can apply it.
      await db.delete(vocabSyncEvents).where(eq(vocabSyncEvents.eventId, e.eventId));
      throw err;
    }
  }
  return out;
}
