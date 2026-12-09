import { describe, it, expect } from 'vitest';
import { parseJsonArray, parseJsonRecord, isEmptyEnrichment } from '../enrichment-utils';

describe('word-enrichment helpers', () => {
  it('parses arrays safely', () => {
    expect(parseJsonArray('["a","b"]')).toEqual(['a', 'b']);
    expect(parseJsonArray('{"a":1}')).toEqual([]);
    expect(parseJsonArray('not json')).toEqual([]);
    expect(parseJsonArray(null)).toEqual([]);
    expect(parseJsonArray('["a",1]')).toEqual(['a']);
  });
  it('parses records safely', () => {
    expect(parseJsonRecord('{"noun":"analysis","n":1}')).toEqual({ noun: 'analysis' });
    expect(parseJsonRecord('[1]')).toEqual({});
    expect(parseJsonRecord('x')).toEqual({});
  });
  it('detects empty enrichment', () => {
    const empty = { ipaUk: null, ipaUs: null, audioUkUrl: null, audioUsUrl: null, cefrLevel: null, register: null,
      wordFamily: {}, collocations: [], senses: [], translations: {} };
    expect(isEmptyEnrichment(empty)).toBe(true);
    expect(isEmptyEnrichment({ ...empty, collocations: ['x'] })).toBe(false);
  });
});
