/**
 * Word enrichment read paths (spec §3.2): senses, L1 translations, IPA,
 * collocations, word family, CEFR/register.
 *
 * Null-safe by design: returns an empty map when LEXICORE_MULTI_EXAM is off or
 * the new columns/tables have not been pushed yet, so flashcards keep working.
 * Only `approved`/`published` senses and translations are ever returned.
 */

import { inArray, and, eq, or } from 'drizzle-orm';
import { db, vocabWords, vocabWordSenses, vocabWordTranslations } from '@/lib/db';
import { multiExamEnabled, isMissingSchemaError } from './exams/flag';
import { parseJsonArray, parseJsonRecord, isEmptyEnrichment, type WordEnrichment } from './enrichment-utils';

export type { WordEnrichment, WordSense } from './enrichment-utils';

const VISIBLE = ['approved', 'published'];

export async function getWordEnrichment(wordIds: number[]): Promise<Map<number, WordEnrichment>> {
  const out = new Map<number, WordEnrichment>();
  if (!multiExamEnabled() || wordIds.length === 0) return out;
  try {
    const [rows, senses, translations] = await Promise.all([
      db.select({
        id: vocabWords.id,
        ipaUk: vocabWords.ipaUk, ipaUs: vocabWords.ipaUs,
        audioUkUrl: vocabWords.audioUkUrl, audioUsUrl: vocabWords.audioUsUrl,
        cefrLevel: vocabWords.cefrLevel, register: vocabWords.register,
        wordFamily: vocabWords.wordFamily, collocations: vocabWords.collocations,
      }).from(vocabWords).where(inArray(vocabWords.id, wordIds)),
      db.select().from(vocabWordSenses).where(and(
        inArray(vocabWordSenses.wordId, wordIds),
        or(...VISIBLE.map((s) => eq(vocabWordSenses.reviewStatus, s))),
      )),
      db.select().from(vocabWordTranslations).where(and(
        inArray(vocabWordTranslations.wordId, wordIds),
        or(...VISIBLE.map((s) => eq(vocabWordTranslations.reviewStatus, s))),
      )),
    ]);
    for (const r of rows) {
      out.set(r.id, {
        ipaUk: r.ipaUk, ipaUs: r.ipaUs, audioUkUrl: r.audioUkUrl, audioUsUrl: r.audioUsUrl,
        cefrLevel: r.cefrLevel, register: r.register,
        wordFamily: parseJsonRecord(r.wordFamily),
        collocations: parseJsonArray(r.collocations),
        senses: [], translations: {},
      });
    }
    for (const s of senses.sort((a, b) => a.senseOrder - b.senseOrder)) {
      if (s.senseOrder < 2) continue;
      out.get(s.wordId)?.senses.push({
        order: s.senseOrder, partOfSpeech: s.partOfSpeech, definition: s.definition,
        shortDefinition: s.shortDefinition, exampleSentence: s.exampleSentence,
      });
    }
    for (const t of translations) out.get(t.wordId)!.translations[t.langCode] = t.shortGloss;
    for (const [id, e] of out) if (isEmptyEnrichment(e)) out.delete(id);
  } catch (e) {
    if (!isMissingSchemaError(e)) console.error('[word-enrichment]', e);
    return new Map();
  }
  return out;
}
