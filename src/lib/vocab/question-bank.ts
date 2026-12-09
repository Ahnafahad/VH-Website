/**
 * Runtime assembly from `vocab_question_bank` (spec §4.1).
 *
 * Bank rows hold the reviewed stem + explanation + correct payload. The
 * user-specific distractors are injected here at request time (personalised by
 * the user's confusion pairs through distractor-selector), so a published row
 * never goes stale for a learner. The live LLM stays as a rare fallback for
 * words with zero published bank items.
 *
 * Pure helpers (parse/assemble/pick) are DB-free and unit tested; `loadPublishedBank`
 * is the only DB access. Gated by LEXICORE_QUESTION_BANK.
 */

import { randomUUID } from 'crypto';
import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import { db, vocabQuestionBank } from '@/lib/db';
import { isMissingSchemaError } from './exams/flag';
import { buildExamQuestion, isExamQuestionType, type ExamCorrectPayload, type ExamQuestionType } from './exam-questions';
import type { GeneratedQuestion, QuizQuestionInput } from './quiz-generator';

export function questionBankEnabled(): boolean {
  const v = process.env.LEXICORE_QUESTION_BANK;
  return v === '1' || v === 'true';
}

export interface BankRow {
  id: number;
  wordId: number;
  examId: number | null;
  questionType: string;
  difficultyTier: string;
  stem: string;
  correctPayload: string;
  explanation: string;
  fallbackDistractors: string;
}

export interface ParsedBankRow {
  id: number;
  wordId: number;
  questionType: string;
  difficultyTier: string;
  /** Free-text stem: classic types use `questionText`; exam types use `text`. */
  questionText?: string;
  text?: string;
  typed?: boolean;
  blankDistractors?: string[][];
  correct: ExamCorrectPayload;
  explanation: string;
  fallbackDistractors: string[];
}

const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function parseBankRow(row: BankRow): ParsedBankRow | null {
  try {
    const stem = JSON.parse(row.stem) as Record<string, unknown>;
    const correct = JSON.parse(row.correctPayload) as ExamCorrectPayload;
    if (!stem || typeof stem !== 'object' || !correct || typeof correct !== 'object') return null;
    if (!row.explanation?.trim()) return null;
    return {
      id: row.id, wordId: row.wordId, questionType: row.questionType, difficultyTier: row.difficultyTier,
      questionText: typeof stem.questionText === 'string' ? stem.questionText : undefined,
      text: typeof stem.text === 'string' ? stem.text : undefined,
      typed: stem.typed === true,
      blankDistractors: Array.isArray(stem.blankDistractors) ? (stem.blankDistractors as unknown[]).map(strArr) : undefined,
      correct,
      explanation: row.explanation,
      fallbackDistractors: strArr(JSON.parse(row.fallbackDistractors || '[]')),
    };
  } catch { return null; }
}

/** Prefer the requested difficulty tier; otherwise any published row for that word+type. */
export function pickBankRow(rows: ParsedBankRow[], wordId: number, type: string, difficulty: string, rng: () => number = Math.random): ParsedBankRow | null {
  const mine = rows.filter((r) => r.wordId === wordId && r.questionType === type);
  if (mine.length === 0) return null;
  const same = mine.filter((r) => r.difficultyTier === difficulty);
  const pool = same.length ? same : mine;
  return pool[Math.floor(rng() * pool.length)];
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
const BANK_CLASSIC_TYPES = new Set(['fill_blank', 'analogy', 'type_word', 'type_cloze']);

/** Classic types: banked stem + the user's personalised distractor selection. */
export function assembleClassicFromBank(input: QuizQuestionInput, row: ParsedBankRow): GeneratedQuestion | null {
  if (!BANK_CLASSIC_TYPES.has(input.type) || !row.questionText?.trim()) return null;
  const { correct, selection } = input;
  const typed = input.type === 'type_word' || input.type === 'type_cloze';
  return {
    id: randomUUID(),
    type: input.type,
    questionText: row.questionText,
    options: typed ? [] : selection.allOptions.map((w, i) => ({ letter: LETTERS[i], wordId: w.id, word: w.word })),
    correctLetter: selection.correctLetter,
    correctWordId: correct.id,
    explanation: row.explanation,
    ...(typed ? {
      inputMode: 'typed' as const,
      correctWord: correct.word,
      typedHint: { firstLetter: correct.word.charAt(0).toUpperCase(), length: correct.word.length },
    } : {}),
  };
}

/**
 * Exam-type question from a bank row. Distractors: the user's confusion words
 * first (hardest), then the row's static fallbacks.
 */
export function assembleExamFromBank(row: ParsedBankRow, personalDistractors: string[], rng: () => number = Math.random): GeneratedQuestion | null {
  if (!isExamQuestionType(row.questionType) || !row.text) return null;
  const merged = [...personalDistractors, ...row.fallbackDistractors];
  return buildExamQuestion({
    type: row.questionType as ExamQuestionType,
    wordId: row.wordId,
    text: row.text,
    correct: row.correct,
    distractors: merged,
    blankDistractors: row.blankDistractors?.map((b) => [...b, ...merged]),
    typed: row.typed,
    explanation: row.explanation,
  }, rng);
}

/** Telemetry label for a session's mix (spec §7 `quiz_source`). */
export function sessionQuestionSource(bank: number, live: number): 'bank' | 'live_llm' | 'mixed' {
  if (live === 0 && bank > 0) return 'bank';
  if (bank === 0) return 'live_llm';
  return 'mixed';
}

/** Published rows for the given words usable by the exam (exam-specific or exam-agnostic). */
export async function loadPublishedBank(wordIds: number[], examId: number | null): Promise<ParsedBankRow[]> {
  if (!questionBankEnabled() || wordIds.length === 0) return [];
  try {
    const rows = await db.select().from(vocabQuestionBank).where(and(
      inArray(vocabQuestionBank.wordId, wordIds),
      eq(vocabQuestionBank.status, 'published'),
      examId === null ? isNull(vocabQuestionBank.examId) : or(isNull(vocabQuestionBank.examId), eq(vocabQuestionBank.examId, examId)),
    ));
    return rows.map(parseBankRow).filter((r): r is ParsedBankRow => r !== null);
  } catch (e) {
    if (!isMissingSchemaError(e)) console.error('[question-bank]', e);
    return [];
  }
}
