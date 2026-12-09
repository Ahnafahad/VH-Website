/**
 * Last Word -> main LexiCore SRS link (spec §3.4).
 *
 * Each Last Word decision targets a headword (`bestWord`). Headwords are mapped
 * case-insensitively to `vocab_words.id`; for every decision we emit the same
 * SRS + mastery + srs-event update a flashcard rating would, and record wrong
 * near-synonym picks in `vocab_confusion_pairs`.
 *
 * Behind LEXICORE_LASTWORD_LINK. Unmapped words are skipped silently.
 */

import { and, eq, inArray, sql } from 'drizzle-orm';
import { vocabWords, vocabUserWordRecords, vocabSrsEvents, vocabConfusionPairs } from '@/lib/db/schema';
import { nextSrsState, nextSrsStateWithSteps, learningStepsEnabled, type SrsRating } from '@/lib/vocab/srs/engine';
import { flashcardDelta } from '@/lib/vocab/mastery-score';
import type { DecisionRecord } from './core/types';

export function lastWordLinkEnabled(): boolean {
  const v = process.env.LEXICORE_LASTWORD_LINK;
  return v === '1' || v === 'true';
}

export interface VocabUpdate {
  wordId: number;
  rating: SrsRating;
  /** Wrong pick that is also a pool word: (target, picked). */
  confusion: { wordAId: number; wordBId: number } | null;
}

const key = (w: string) => w.trim().toLowerCase();

/** Case-insensitive headword map; on duplicate headwords the lowest id wins. */
export function buildHeadwordMap(rows: { id: number; word: string }[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of [...rows].sort((a, b) => a.id - b.id)) if (!m.has(key(r.word))) m.set(key(r.word), r.id);
  return m;
}

export function ratingForCorrectness(c: DecisionRecord['correctness']): SrsRating {
  return c === 'best' ? 'got_it' : c === 'defensible' ? 'unsure' : 'missed_it';
}

/** Pure: decisions -> ordered vocab updates. */
export function deriveVocabUpdates(
  records: Pick<DecisionRecord, 'scenarioId' | 'bestWord' | 'selectedWord' | 'correctness'>[],
  headwords: Map<string, number>,
  skipScenarioIds: ReadonlySet<string> = new Set(),
): VocabUpdate[] {
  const out: VocabUpdate[] = [];
  for (const r of records) {
    if (skipScenarioIds.has(r.scenarioId)) continue;
    const wordId = headwords.get(key(r.bestWord));
    if (wordId === undefined) continue;
    const pickedId = headwords.get(key(r.selectedWord));
    out.push({
      wordId,
      rating: ratingForCorrectness(r.correctness),
      confusion: r.correctness !== 'best' && pickedId !== undefined && pickedId !== wordId
        ? { wordAId: wordId, wordBId: pickedId } : null,
    });
  }
  return out;
}

// Drizzle transaction/db handle (typed loosely: both expose select/insert/update).
type Tx = Pick<typeof import('@/lib/db').db, 'select' | 'insert'>;

export async function applyVocabLink(
  tx: Tx,
  userId: number,
  records: DecisionRecord[],
  skipScenarioIds: ReadonlySet<string> = new Set(),
  now: Date = new Date(),
): Promise<number> {
  if (!lastWordLinkEnabled() || records.length === 0) return 0;
  const names = [...new Set(records.flatMap((r) => [key(r.bestWord), key(r.selectedWord)]))];
  const rows = await tx.select({ id: vocabWords.id, word: vocabWords.word }).from(vocabWords)
    .where(inArray(sql`LOWER(${vocabWords.word})`, names));
  const updates = deriveVocabUpdates(records, buildHeadwordMap(rows), skipScenarioIds);
  const useSteps = learningStepsEnabled();

  for (const u of updates) {
    const [rec] = await tx.select().from(vocabUserWordRecords)
      .where(and(eq(vocabUserWordRecords.userId, userId), eq(vocabUserWordRecords.wordId, u.wordId))).limit(1);
    const score = rec?.masteryScore ?? 0;
    const delta = flashcardDelta(u.rating, score);
    const cur = {
      intervalDays: rec?.srsIntervalDays ?? 1, easeFactor: rec?.srsEaseFactor ?? 2.5,
      repetitions: rec?.srsRepetitions ?? 0, nextReviewDate: rec?.srsNextReviewDate ?? now,
    };
    const stepped = useSteps ? nextSrsStateWithSteps({ ...cur, learningStep: rec?.srsLearningStep ?? null }, u.rating, undefined, now) : null;
    const next = stepped ?? nextSrsState(cur, u.rating);
    const newScore = score + delta.scoreDelta;

    await tx.insert(vocabUserWordRecords).values({
      userId, wordId: u.wordId, masteryScore: newScore, masteryLevel: delta.newLevel,
      srsIntervalDays: next.intervalDays, srsEaseFactor: next.easeFactor, srsRepetitions: next.repetitions,
      srsNextReviewDate: next.nextReviewDate, inSrsPool: true, exposureCount: 1,
      lastInteractionAt: now, lastSeenAt: now,
      ...(stepped ? { srsLearningStep: stepped.learningStep } : {}),
    }).onConflictDoUpdate({
      target: [vocabUserWordRecords.userId, vocabUserWordRecords.wordId],
      set: {
        masteryScore: newScore, masteryLevel: delta.newLevel,
        srsIntervalDays: next.intervalDays, srsEaseFactor: next.easeFactor, srsRepetitions: next.repetitions,
        srsNextReviewDate: next.nextReviewDate, inSrsPool: true,
        exposureCount: sql`exposure_count + 1`, lastInteractionAt: now, lastSeenAt: now, updatedAt: now,
        ...(stepped ? { srsLearningStep: stepped.learningStep } : {}),
      },
    });
    await tx.insert(vocabSrsEvents).values({
      userId, wordId: u.wordId, eventType: 'last_word', rating: u.rating,
      masteryBefore: score, masteryAfter: newScore,
      intervalBefore: rec?.srsIntervalDays ?? 0, intervalAfter: next.intervalDays,
      repetitionsBefore: rec?.srsRepetitions ?? 0, repetitionsAfter: next.repetitions,
      nextReviewBefore: rec?.srsNextReviewDate ?? null, nextReviewAfter: next.nextReviewDate,
      createdAt: now,
    });
    if (u.confusion) {
      await tx.insert(vocabConfusionPairs).values({ userId, ...u.confusion, count: 1, updatedAt: now })
        .onConflictDoUpdate({
          target: [vocabConfusionPairs.userId, vocabConfusionPairs.wordAId, vocabConfusionPairs.wordBId],
          set: { count: sql`count + 1`, updatedAt: now },
        });
    }
  }
  return updates.length;
}
