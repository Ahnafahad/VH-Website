import { describe, it, expect } from 'vitest';
import { classifyTimestamp, preflight, bundleVersion, offlineEnabled, syncBatchSchema, parseJsonArray, type BundleWord } from '../core';

const id = '123e4567-e89b-42d3-a456-426614174000';
const NOW = 1_800_000_000_000;
const w = (i: number): BundleWord => ({ id: i, word: 'w' + i, definition: 'd', partOfSpeech: 'n', exampleSentence: 'e', synonyms: [], antonyms: [], ipaUk: null, ipaUs: null, collocations: [] });

describe('offline core', () => {
  it('flag defaults off', () => {
    expect(offlineEnabled({})).toBe(false);
    expect(offlineEnabled({ LEXICORE_OFFLINE: '1' })).toBe(true);
  });
  it('timestamp window', () => {
    expect(classifyTimestamp(NOW - 1000, NOW)).toBe('ok');
    expect(classifyTimestamp(NOW - 8 * 86_400_000, NOW)).toBe('too_old');
    expect(classifyTimestamp(NOW + 10 * 60_000, NOW)).toBe('future');
  });
  it('preflight rejects server-authoritative kinds and bad input', () => {
    const base = { eventId: id, wordId: 1, rating: 'got_it' as const, clientTimestamp: NOW - 1 };
    expect(preflight({ ...base, kind: 'flashcard_rating' }, NOW)).toBeNull();
    expect(preflight({ ...base, kind: 'quiz_answer' }, NOW)).toBe('kind_requires_online');
    expect(preflight({ ...base, kind: 'review_rating', rating: undefined }, NOW)).toBe('missing_rating');
    expect(preflight({ ...base, kind: 'review_rating', clientTimestamp: NOW - 9 * 86_400_000 }, NOW)).toBe('too_old');
  });
  it('bundle version is order independent and content sensitive', () => {
    expect(bundleVersion([w(1), w(2)])).toBe(bundleVersion([w(2), w(1)]));
    expect(bundleVersion([w(1), w(2)])).not.toBe(bundleVersion([w(1), { ...w(2), definition: 'changed' }]));
  });
  it('schema caps batch size and requires uuid', () => {
    const ev = { eventId: id, kind: 'flashcard_rating', wordId: 1, rating: 'got_it', clientTimestamp: 1 };
    expect(syncBatchSchema.safeParse({ events: [ev] }).success).toBe(true);
    expect(syncBatchSchema.safeParse({ events: [{ ...ev, eventId: 'x' }] }).success).toBe(false);
    expect(syncBatchSchema.safeParse({ events: Array(201).fill(ev) }).success).toBe(false);
    expect(parseJsonArray('["a",1]')).toEqual(['a']);
  });
});
