import { describe, it, expect } from 'vitest';
import {
  gradeExamAnswer, buildExamQuestion, buildCollocationCloze, toClientExamQuestion, parseExamAnswer, isExamQuestionType,
} from '../exam-questions';

const rng = () => 0.5;

describe('gradeExamAnswer', () => {
  it('collocation_cloze: choice mode is exact, typed mode tolerates 1 typo at len >= 6', () => {
    expect(gradeExamAnswer('collocation_cloze', 'choice', { answer: 'mitigate' }, { answer: 'mitigat' }).isCorrect).toBe(false);
    expect(gradeExamAnswer('collocation_cloze', 'typed', { answer: 'mitigate' }, { answer: 'mitigat' }).isCorrect).toBe(true);
    expect(gradeExamAnswer('collocation_cloze', 'typed', { answer: 'stark' }, { answer: 'starc' }).isCorrect).toBe(false);
  });
  it('word_form: zero typo tolerance, case-insensitive', () => {
    const c = { answer: 'significantly', root: 'significant' };
    expect(gradeExamAnswer('word_form', 'typed', c, { answer: ' Significantly ' }).isCorrect).toBe(true);
    expect(gradeExamAnswer('word_form', 'typed', c, { answer: 'significantley' }).isCorrect).toBe(false);
  });
  it('gre_text_completion: all blanks must match, reports per-blank', () => {
    const c = { blanks: ['ephemeral', 'pragmatic'] };
    const g = gradeExamAnswer('gre_text_completion', 'multi_blank', c, { blanks: ['ephemeral', 'idealistic'] });
    expect(g.isCorrect).toBe(false);
    expect(g.blankResults).toEqual([true, false]);
    expect(g.wrongPicks).toEqual(['idealistic']);
    expect(gradeExamAnswer('gre_text_completion', 'multi_blank', c, { blanks: ['Ephemeral', 'pragmatic'] }).isCorrect).toBe(true);
    expect(gradeExamAnswer('gre_text_completion', 'multi_blank', c, { blanks: ['ephemeral'] }).isCorrect).toBe(false);
  });
  it('gre_sentence_equiv: exactly 2, order-free, no duplicates', () => {
    const c = { answers: ['alacrity', 'eagerness'] };
    expect(gradeExamAnswer('gre_sentence_equiv', 'pick_n', c, { answers: ['eagerness', 'alacrity'] }).isCorrect).toBe(true);
    expect(gradeExamAnswer('gre_sentence_equiv', 'pick_n', c, { answers: ['alacrity', 'alacrity'] }).isCorrect).toBe(false);
    const wrong = gradeExamAnswer('gre_sentence_equiv', 'pick_n', c, { answers: ['alacrity', 'apathy'] });
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.wrongPicks).toEqual(['apathy']);
    expect(gradeExamAnswer('gre_sentence_equiv', 'pick_n', c, { answers: ['alacrity'] }).isCorrect).toBe(false);
  });
  it('sat_words_in_context: exact match', () => {
    expect(gradeExamAnswer('sat_words_in_context', 'choice', { answer: 'bolster' }, { answer: 'Bolster' }).isCorrect).toBe(true);
    expect(gradeExamAnswer('sat_words_in_context', 'choice', { answer: 'bolster' }, { answer: 'weaken' }).isCorrect).toBe(false);
  });
});

describe('buildExamQuestion', () => {
  it('builds a choice question with the answer among 4 unique choices and hides the payload from the client', () => {
    const q = buildExamQuestion({
      type: 'sat_words_in_context', wordId: 7, text: 'The data ___ the claim.',
      correct: { answer: 'bolster' }, distractors: ['weaken', 'Bolster', 'ignore', 'dismiss', 'refute'], explanation: 'x',
    }, rng)!;
    expect(q.exam!.choices).toHaveLength(4);
    expect(new Set(q.exam!.choices!.map((c) => c.toLowerCase())).size).toBe(4);
    expect(q.exam!.choices).toContain('bolster');
    const client = toClientExamQuestion(q) as Record<string, unknown>;
    expect(JSON.stringify(client)).not.toContain('examPayload');
    expect(client.correctLetter).toBeUndefined();
  });
  it('rejects items with too few distractors or no blank', () => {
    expect(buildExamQuestion({ type: 'sat_words_in_context', wordId: 1, text: 'No blank', correct: { answer: 'a' }, distractors: ['b', 'c', 'd'], explanation: '' })).toBeNull();
    expect(buildExamQuestion({ type: 'sat_words_in_context', wordId: 1, text: 'A ___', correct: { answer: 'a' }, distractors: ['b', 'c'], explanation: '' })).toBeNull();
  });
  it('gre_text_completion needs one blank marker per answer and 2 distractors each', () => {
    const base = { type: 'gre_text_completion' as const, wordId: 1, explanation: '', correct: { blanks: ['a', 'b'] }, blankDistractors: [['x', 'y'], ['z', 'w']] };
    expect(buildExamQuestion({ ...base, text: 'One ___ and two ___.' }, rng)!.exam!.blanks).toHaveLength(2);
    expect(buildExamQuestion({ ...base, text: 'Only ___.' }, rng)).toBeNull();
  });
  it('gre_sentence_equiv gives 6 choices and pickCount 2', () => {
    const q = buildExamQuestion({ type: 'gre_sentence_equiv', wordId: 1, text: 'He ___ .', correct: { answers: ['a1', 'a2'] }, distractors: ['d1', 'd2', 'd3', 'd4'], explanation: '' }, rng)!;
    expect(q.exam!.choices).toHaveLength(6);
    expect(q.exam!.pickCount).toBe(2);
  });
  it('word_form is typed and shows the root', () => {
    const q = buildExamQuestion({ type: 'word_form', wordId: 1, text: 'It grew ___.', correct: { answer: 'significantly', root: 'significant' }, explanation: '' })!;
    expect(q.inputMode).toBe('typed');
    expect(q.exam!.root).toBe('significant');
  });
});

describe('buildCollocationCloze', () => {
  it('blanks the headword inside a collocation', () => {
    const q = buildCollocationCloze({ id: 3, word: 'mitigate', definition: 'to lessen' }, ['mitigate the impact', 'stark contrast'], ['alleviate', 'worsen', 'ignore'], rng)!;
    expect(q.exam!.text).toBe('___ the impact');
    expect(q.examPayload).toEqual({ answer: 'mitigate' });
  });
  it('returns null when no collocation contains the word', () => {
    expect(buildCollocationCloze({ id: 3, word: 'mitigate', definition: 'x' }, ['stark contrast'], ['a', 'b', 'c'])).toBeNull();
  });
});

describe('parseExamAnswer / isExamQuestionType', () => {
  it('validates shape', () => {
    expect(parseExamAnswer({ answer: 'x' })).toEqual({ answer: 'x' });
    expect(parseExamAnswer({ blanks: [1] })).toBeNull();
    expect(parseExamAnswer('x')).toBeNull();
    expect(isExamQuestionType('word_form')).toBe(true);
    expect(isExamQuestionType('fill_blank')).toBe(false);
  });
});
