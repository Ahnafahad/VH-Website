import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/db', () => ({ db: {}, vocabQuestionBank: {}, vocabErrorLogs: {} }));

import { parseBankRow, pickBankRow, assembleClassicFromBank, assembleExamFromBank, sessionQuestionSource, type BankRow } from '../question-bank';
import { registerFixture } from './question-bank.fixture';

const row = (over: Partial<BankRow> = {}): BankRow => ({
  id: 1, wordId: 7, examId: null, questionType: 'fill_blank', difficultyTier: 'easy',
  stem: JSON.stringify({ questionText: 'He was ___ about the outcome.' }),
  correctPayload: JSON.stringify({ answer: 'sanguine' }),
  explanation: 'Sanguine means optimistic.', fallbackDistractors: JSON.stringify(['bleak', 'wary', 'indifferent', 'morose']),
  ...over,
});

describe('question bank assembly', () => {
  it('rejects rows with bad JSON or no explanation', () => {
    expect(parseBankRow(row({ stem: 'nope' }))).toBeNull();
    expect(parseBankRow(row({ explanation: ' ' }))).toBeNull();
  });
  it('picks the requested tier, else falls back to any tier', () => {
    const rows = [parseBankRow(row({ id: 1, difficultyTier: 'easy' }))!, parseBankRow(row({ id: 2, difficultyTier: 'hard' }))!];
    expect(pickBankRow(rows, 7, 'fill_blank', 'hard', () => 0)!.id).toBe(2);
    expect(pickBankRow(rows, 7, 'fill_blank', 'medium', () => 0)).not.toBeNull();
    expect(pickBankRow(rows, 8, 'fill_blank', 'easy')).toBeNull();
  });
  it('classic: uses the banked stem with the user-specific distractor options', () => {
    const { input } = registerFixture();
    const q = assembleClassicFromBank(input, parseBankRow(row())!)!;
    expect(q.questionText).toBe('He was ___ about the outcome.');
    expect(q.options.map((o) => o.wordId)).toEqual(input.selection.allOptions.map((w) => w.id));
    expect(q.explanation).toBe('Sanguine means optimistic.');
  });
  it('exam type: personalised distractors come first, static fallbacks fill the rest', () => {
    const parsed = parseBankRow(row({
      questionType: 'sat_words_in_context',
      stem: JSON.stringify({ text: 'The data ___ the claim.' }),
      correctPayload: JSON.stringify({ answer: 'bolster' }),
      fallbackDistractors: JSON.stringify(['weaken', 'ignore', 'dismiss']),
    }))!;
    const q = assembleExamFromBank(parsed, ['undermine'], () => 0.5)!;
    expect(q.exam!.choices).toHaveLength(4);
    expect(q.exam!.choices).toContain('undermine');
    expect(q.exam!.choices).toContain('bolster');
  });
  it('labels session source', () => {
    expect(sessionQuestionSource(5, 0)).toBe('bank');
    expect(sessionQuestionSource(0, 5)).toBe('live_llm');
    expect(sessionQuestionSource(3, 2)).toBe('mixed');
  });
});
