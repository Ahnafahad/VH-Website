/**
 * Review queue data access. Each source table keeps its own status column; this
 * module lists non-published rows and applies validated transitions.
 *
 * Not covered here (file-based, not DB-backed): Last Word sets (src/features/last-word/content,
 * reviewed in the repo) and Word Hunt rounds (no status column; seeded from scripts).
 */

import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import {
  db, vocabWordSenses, vocabWordTranslations, vocabWordContrasts, vocabQuestionBank, vocabWords,
} from '@/lib/db';
import { isMissingSchemaError } from '@/lib/vocab/exams/flag';
import { canTransition, contrastStatusFor, type QueueItem, type ReviewKind, type ReviewStatus } from './core';

const PER_KIND = 50;
const s = (v: unknown) => String(v ?? '');

async function safe<T>(fn: () => Promise<T[]>): Promise<T[]> {
  try { return await fn(); } catch (e) { if (isMissingSchemaError(e)) return []; throw e; }
}

export async function listQueue(kinds?: ReviewKind[], status: ReviewStatus[] = ['draft', 'approved']): Promise<QueueItem[]> {
  const want = (k: ReviewKind) => !kinds || kinds.includes(k);
  const out: QueueItem[] = [];

  if (want('sense')) {
    const rows = await safe(() => db.select({ id: vocabWordSenses.id, st: vocabWordSenses.reviewStatus, word: vocabWords.word, def: vocabWordSenses.definition, pos: vocabWordSenses.partOfSpeech })
      .from(vocabWordSenses).innerJoin(vocabWords, eq(vocabWords.id, vocabWordSenses.wordId))
      .where(inArray(vocabWordSenses.reviewStatus, status)).orderBy(desc(vocabWordSenses.id)).limit(PER_KIND));
    out.push(...rows.map((r) => ({ kind: 'sense' as const, id: r.id, status: r.st as ReviewStatus, title: `${r.word} (${r.pos})`, detail: r.def })));
  }
  if (want('translation')) {
    const rows = await safe(() => db.select({ id: vocabWordTranslations.id, st: vocabWordTranslations.reviewStatus, word: vocabWords.word, lang: vocabWordTranslations.langCode, gloss: vocabWordTranslations.shortGloss })
      .from(vocabWordTranslations).innerJoin(vocabWords, eq(vocabWords.id, vocabWordTranslations.wordId))
      .where(inArray(vocabWordTranslations.reviewStatus, status)).orderBy(desc(vocabWordTranslations.id)).limit(PER_KIND));
    out.push(...rows.map((r) => ({ kind: 'translation' as const, id: r.id, status: r.st as ReviewStatus, title: `${r.word} [${r.lang}]`, detail: r.gloss })));
  }
  if (want('contrast')) {
    const legacy = status.filter((x) => x === 'draft' || x === 'approved');
    const rows = legacy.length ? await safe(() => db.select({ id: vocabWordContrasts.id, st: vocabWordContrasts.status, word: vocabWords.word, other: vocabWordContrasts.contrastWord, gloss: vocabWordContrasts.contrastGloss })
      .from(vocabWordContrasts).innerJoin(vocabWords, eq(vocabWords.id, vocabWordContrasts.wordId))
      .where(inArray(vocabWordContrasts.status, legacy)).orderBy(desc(vocabWordContrasts.id)).limit(PER_KIND)) : [];
    out.push(...rows.map((r) => ({ kind: 'contrast' as const, id: r.id, status: r.st as ReviewStatus, title: `${r.word} vs ${r.other}`, detail: r.gloss })));
  }
  if (want('question')) {
    const rows = await safe(() => db.select({ id: vocabQuestionBank.id, st: vocabQuestionBank.status, word: vocabWords.word, type: vocabQuestionBank.questionType, stem: vocabQuestionBank.stem, score: vocabQuestionBank.criticScore })
      .from(vocabQuestionBank).innerJoin(vocabWords, eq(vocabWords.id, vocabQuestionBank.wordId))
      .where(inArray(vocabQuestionBank.status, status)).orderBy(desc(vocabQuestionBank.id)).limit(PER_KIND));
    out.push(...rows.map((r) => ({ kind: 'question' as const, id: r.id, status: r.st as ReviewStatus, title: `${r.word}: ${r.type}${r.score != null ? ` (critic ${r.score.toFixed(2)})` : ''}`, detail: s(r.stem).slice(0, 220) })));
  }
  if (want('word')) {
    const rows = await safe(() => db.select({ id: vocabWords.id, st: vocabWords.reviewStatus, word: vocabWords.word, def: vocabWords.definition })
      .from(vocabWords).where(and(inArray(vocabWords.reviewStatus, status), ne(vocabWords.reviewStatus, 'published'))).orderBy(desc(vocabWords.id)).limit(PER_KIND));
    out.push(...rows.map((r) => ({ kind: 'word' as const, id: r.id, status: r.st as ReviewStatus, title: r.word, detail: r.def })));
  }
  return out;
}

export type TransitionResult = { ok: true } | { ok: false; reason: 'not_found' | 'illegal'; from?: ReviewStatus };

export async function transition(kind: ReviewKind, id: number, to: ReviewStatus, reviewerId: number): Promise<TransitionResult> {
  const now = new Date();
  switch (kind) {
    case 'sense': {
      const [r] = await db.select({ st: vocabWordSenses.reviewStatus }).from(vocabWordSenses).where(eq(vocabWordSenses.id, id)).limit(1);
      if (!r) return { ok: false, reason: 'not_found' };
      if (!canTransition(r.st as ReviewStatus, to)) return { ok: false, reason: 'illegal', from: r.st as ReviewStatus };
      await db.update(vocabWordSenses).set({ reviewStatus: to }).where(eq(vocabWordSenses.id, id));
      return { ok: true };
    }
    case 'translation': {
      const [r] = await db.select({ st: vocabWordTranslations.reviewStatus }).from(vocabWordTranslations).where(eq(vocabWordTranslations.id, id)).limit(1);
      if (!r) return { ok: false, reason: 'not_found' };
      if (!canTransition(r.st as ReviewStatus, to)) return { ok: false, reason: 'illegal', from: r.st as ReviewStatus };
      await db.update(vocabWordTranslations).set({ reviewStatus: to }).where(eq(vocabWordTranslations.id, id));
      return { ok: true };
    }
    case 'contrast': {
      const [r] = await db.select({ st: vocabWordContrasts.status }).from(vocabWordContrasts).where(eq(vocabWordContrasts.id, id)).limit(1);
      if (!r) return { ok: false, reason: 'not_found' };
      if (to === 'rejected') return { ok: false, reason: 'illegal', from: r.st as ReviewStatus };
      await db.update(vocabWordContrasts).set({ status: contrastStatusFor(to) }).where(eq(vocabWordContrasts.id, id));
      return { ok: true };
    }
    case 'question': {
      const [r] = await db.select({ st: vocabQuestionBank.status }).from(vocabQuestionBank).where(eq(vocabQuestionBank.id, id)).limit(1);
      if (!r) return { ok: false, reason: 'not_found' };
      if (!canTransition(r.st as ReviewStatus, to)) return { ok: false, reason: 'illegal', from: r.st as ReviewStatus };
      await db.update(vocabQuestionBank).set({ status: to, reviewedBy: reviewerId, reviewedAt: now }).where(eq(vocabQuestionBank.id, id));
      return { ok: true };
    }
    case 'word': {
      const [r] = await db.select({ st: vocabWords.reviewStatus }).from(vocabWords).where(eq(vocabWords.id, id)).limit(1);
      if (!r) return { ok: false, reason: 'not_found' };
      if (!canTransition(r.st as ReviewStatus, to)) return { ok: false, reason: 'illegal', from: r.st as ReviewStatus };
      await db.update(vocabWords).set({ reviewStatus: to, updatedAt: now }).where(eq(vocabWords.id, id));
      return { ok: true };
    }
  }
}
