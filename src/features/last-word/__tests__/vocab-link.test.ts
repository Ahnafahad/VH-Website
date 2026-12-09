import { describe, it, expect } from 'vitest';
import { buildHeadwordMap, deriveVocabUpdates, ratingForCorrectness } from '../vocab-link';

const headwords = buildHeadwordMap([
  { id: 5, word: 'Placate' }, { id: 2, word: 'placate' }, { id: 9, word: 'appease' }, { id: 11, word: 'Mollify' },
]);

describe('last-word vocab link', () => {
  it('maps headwords case-insensitively, lowest id wins', () => {
    expect(headwords.get('placate')).toBe(2);
    expect(headwords.get('mollify')).toBe(11);
  });
  it('maps correctness to SRS ratings', () => {
    expect(ratingForCorrectness('best')).toBe('got_it');
    expect(ratingForCorrectness('defensible')).toBe('unsure');
    expect(ratingForCorrectness('incorrect')).toBe('missed_it');
  });
  it('emits an update per decision and a confusion pair for wrong picks that are pool words', () => {
    const u = deriveVocabUpdates([
      { scenarioId: 's1', bestWord: 'Placate', selectedWord: 'Appease', correctness: 'incorrect' },
      { scenarioId: 's2', bestWord: 'mollify', selectedWord: 'mollify', correctness: 'best' },
      { scenarioId: 's3', bestWord: 'unknownword', selectedWord: 'mollify', correctness: 'incorrect' },
    ], headwords);
    expect(u).toEqual([
      { wordId: 2, rating: 'missed_it', confusion: { wordAId: 2, wordBId: 9 } },
      { wordId: 11, rating: 'got_it', confusion: null },
    ]);
  });
  it('skips tutorial scenarios (guided exposure, not evidence)', () => {
    const u = deriveVocabUpdates([{ scenarioId: 'tut', bestWord: 'placate', selectedWord: 'placate', correctness: 'best' }], headwords, new Set(['tut']));
    expect(u).toEqual([]);
  });
});
