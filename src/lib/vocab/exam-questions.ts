/**
 * Exam-specific question types (spec §3.3). Pure module: building and grading,
 * no DB and no AI.
 *
 *   collocation_cloze     IELTS  {"answer"}             4 options, or typed (1-typo tolerance, len >= 6)
 *   word_form             IELTS  {"answer","root"}      typed, case-insensitive exact (spelling is tested)
 *   gre_text_completion   GRE    {"blanks":[..]}        1-3 blanks, every blank must match
 *   gre_sentence_equiv    GRE    {"answers":[a,b]}      pick exactly 2 of 6
 *   sat_words_in_context  SAT    {"passage","answer"}   40-80 word passage + 4 options
 *
 * The correct payload never leaves the server: `toClientExamQuestion` strips it.
 */

import { randomUUID } from 'crypto';
import { isTypedAnswerCorrect, normalizeTypedAnswer } from './typed-answer';
import type { GeneratedQuestion } from './quiz-generator';

export const EXAM_QUESTION_TYPES = [
  'collocation_cloze', 'word_form', 'gre_text_completion', 'gre_sentence_equiv', 'sat_words_in_context',
] as const;
export type ExamQuestionType = (typeof EXAM_QUESTION_TYPES)[number];

export function isExamQuestionType(t: string): t is ExamQuestionType {
  return (EXAM_QUESTION_TYPES as readonly string[]).includes(t);
}

/** What the client renders. Never contains the answer. */
export interface ExamView {
  kind: 'choice' | 'typed' | 'multi_blank' | 'pick_n';
  /** Sentence or passage; blanks are marked with ___ */
  text: string;
  choices?: string[];
  blanks?: { choices: string[] }[];
  pickCount?: number;
  /** word_form: the root word shown as a prompt. */
  root?: string;
}

/** Server-only correct payload (matches the spec table). */
export interface ExamCorrectPayload {
  answer?: string;
  root?: string;
  passage?: string;
  blanks?: string[];
  answers?: string[];
}

/** What the student submits (`answerPayload`). */
export interface ExamAnswer {
  answer?: string;
  blanks?: string[];
  answers?: string[];
}

export interface ExamGrade {
  isCorrect: boolean;
  /** gre_text_completion only: per-blank result. */
  blankResults?: boolean[];
  /** The wrong strings the student picked (feeds confusion pairs). */
  wrongPicks: string[];
}

const same = (a: string, b: string) => normalizeTypedAnswer(a) === normalizeTypedAnswer(b);

export function gradeExamAnswer(
  type: ExamQuestionType,
  kind: ExamView['kind'],
  correct: ExamCorrectPayload,
  given: ExamAnswer,
): ExamGrade {
  switch (type) {
    case 'collocation_cloze':
    case 'sat_words_in_context':
    case 'word_form': {
      const a = given.answer ?? '';
      const want = correct.answer ?? '';
      const tolerant = type === 'collocation_cloze' && kind === 'typed';
      const ok = a.trim().length > 0 && (tolerant ? isTypedAnswerCorrect(a, want) : same(a, want));
      return { isCorrect: ok, wrongPicks: ok || !a.trim() ? [] : [a.trim()] };
    }
    case 'gre_text_completion': {
      const want = correct.blanks ?? [];
      const got = given.blanks ?? [];
      const blankResults = want.map((w, i) => typeof got[i] === 'string' && same(got[i], w));
      const wrongPicks = want.flatMap((_, i) => (!blankResults[i] && got[i]?.trim() ? [got[i].trim()] : []));
      return { isCorrect: got.length === want.length && blankResults.every(Boolean), blankResults, wrongPicks };
    }
    case 'gre_sentence_equiv': {
      const want = (correct.answers ?? []).map(normalizeTypedAnswer);
      const got = (given.answers ?? []).map(normalizeTypedAnswer);
      const unique = new Set(got);
      const ok = want.length === 2 && got.length === 2 && unique.size === 2 && got.every((g) => want.includes(g));
      const wrongPicks = ok ? [] : (given.answers ?? []).filter((g) => !want.includes(normalizeTypedAnswer(g))).map((g) => g.trim());
      return { isCorrect: ok, wrongPicks };
    }
  }
}

/** Validate that an untrusted body is a well-formed ExamAnswer. */
export function parseExamAnswer(raw: unknown): ExamAnswer | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const strArr = (v: unknown) => Array.isArray(v) && v.length <= 6 && v.every((x) => typeof x === 'string' && x.length <= 80);
  const out: ExamAnswer = {};
  if (r.answer !== undefined) { if (typeof r.answer !== 'string' || r.answer.length > 80) return null; out.answer = r.answer; }
  if (r.blanks !== undefined) { if (!strArr(r.blanks)) return null; out.blanks = r.blanks as string[]; }
  if (r.answers !== undefined) { if (!strArr(r.answers)) return null; out.answers = r.answers as string[]; }
  return out;
}

// ─── Building ────────────────────────────────────────────────────────────────

export interface ExamItem {
  type: ExamQuestionType;
  wordId: number;
  /** Sentence/passage with ___ markers. */
  text: string;
  correct: ExamCorrectPayload;
  /** Single-answer types: wrong options (personalised first). Pick-2: 4 wrong options. */
  distractors?: string[];
  /** gre_text_completion: wrong options per blank. */
  blankDistractors?: string[][];
  /** Typed mode for collocation_cloze. word_form is always typed. */
  typed?: boolean;
  explanation: string;
}

function shuffled<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function uniqueCI(list: string[], exclude: string[]): string[] {
  const seen = new Set(exclude.map(normalizeTypedAnswer));
  const out: string[] = [];
  for (const s of list) {
    const k = normalizeTypedAnswer(s);
    if (!k || seen.has(k)) continue;
    seen.add(k); out.push(s);
  }
  return out;
}

/** Returns null when the item cannot form a valid question (too few distractors, no blank...). */
export function buildExamQuestion(item: ExamItem, rng: () => number = Math.random): GeneratedQuestion | null {
  const { type, correct } = item;
  if (!item.text.includes('___')) return null;
  let view: ExamView;

  switch (type) {
    case 'word_form': {
      if (!correct.answer || !correct.root) return null;
      view = { kind: 'typed', text: item.text, root: correct.root };
      break;
    }
    case 'collocation_cloze':
    case 'sat_words_in_context': {
      if (!correct.answer) return null;
      if (type === 'collocation_cloze' && item.typed) { view = { kind: 'typed', text: item.text }; break; }
      const wrong = uniqueCI(item.distractors ?? [], [correct.answer]).slice(0, 3);
      if (wrong.length < 3) return null;
      view = { kind: 'choice', text: item.text, choices: shuffled([correct.answer, ...wrong], rng) };
      break;
    }
    case 'gre_text_completion': {
      const blanks = correct.blanks ?? [];
      if (blanks.length < 1 || blanks.length > 3) return null;
      if ((item.text.match(/___/g) ?? []).length !== blanks.length) return null;
      const per: { choices: string[] }[] = [];
      for (let i = 0; i < blanks.length; i++) {
        const wrong = uniqueCI(item.blankDistractors?.[i] ?? [], [blanks[i]]).slice(0, 2);
        if (wrong.length < 2) return null;
        per.push({ choices: shuffled([blanks[i], ...wrong], rng) });
      }
      view = { kind: 'multi_blank', text: item.text, blanks: per };
      break;
    }
    case 'gre_sentence_equiv': {
      const answers = correct.answers ?? [];
      if (answers.length !== 2 || normalizeTypedAnswer(answers[0]) === normalizeTypedAnswer(answers[1])) return null;
      const wrong = uniqueCI(item.distractors ?? [], answers).slice(0, 4);
      if (wrong.length < 4) return null;
      view = { kind: 'pick_n', text: item.text, choices: shuffled([...answers, ...wrong], rng), pickCount: 2 };
      break;
    }
  }

  return {
    id: randomUUID(),
    type: type as GeneratedQuestion['type'],
    questionText: type === 'gre_sentence_equiv'
      ? 'Select the two answer choices that, when used to complete the sentence, fit the meaning equally well.'
      : type === 'word_form' ? 'Type the correct form of the word to complete the sentence.'
      : type === 'sat_words_in_context' ? 'Which choice best completes the text with the most logical and precise word?'
      : type === 'gre_text_completion' ? 'Select the best word for each blank.'
      : 'Which word completes the collocation?',
    options: [],
    correctLetter: 'A',
    correctWordId: item.wordId,
    explanation: item.explanation,
    inputMode: view.kind === 'typed' ? 'typed' : 'choice',
    optionKind: 'string',
    exam: view,
    examPayload: correct,
  };
}

/**
 * Local (no-AI) collocation cloze from a word's `collocations` list: blanks the
 * headword inside a collocation that contains it. Returns null when none do.
 */
export function buildCollocationCloze(
  word: { id: number; word: string; definition: string },
  collocations: string[],
  distractorWords: string[],
  rng: () => number = Math.random,
): GeneratedQuestion | null {
  const esc = word.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${esc}\\w*`, 'i');
  const colloc = collocations.find((c) => re.test(c) && c.trim().split(/\s+/).length >= 2);
  if (!colloc) return null;
  const answer = colloc.match(re)![0];
  return buildExamQuestion({
    type: 'collocation_cloze',
    wordId: word.id,
    text: colloc.replace(re, '___'),
    correct: { answer },
    distractors: distractorWords,
    explanation: `"${colloc}" is a common collocation. ${word.word} means ${word.definition}`,
  }, rng);
}

/** Client payload for an exam question: view only, answer withheld. */
export function toClientExamQuestion(q: GeneratedQuestion) {
  return {
    id: q.id,
    type: q.type,
    questionText: q.questionText,
    options: [],
    inputMode: q.inputMode ?? 'choice',
    optionKind: 'string' as const,
    exam: q.exam,
  };
}
