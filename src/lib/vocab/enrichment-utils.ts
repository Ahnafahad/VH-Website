/** Pure helpers/types for word enrichment (no DB import, unit-testable). */

export interface WordSense {
  order: number;
  partOfSpeech: string;
  definition: string;
  shortDefinition: string | null;
  exampleSentence: string;
}

export interface WordEnrichment {
  ipaUk: string | null;
  ipaUs: string | null;
  audioUkUrl: string | null;
  audioUsUrl: string | null;
  cefrLevel: string | null;
  register: string | null;
  wordFamily: Record<string, string>;
  collocations: string[];
  /** Secondary senses (order >= 2). Primary sense is the word's own definition. */
  senses: WordSense[];
  /** lang code -> short gloss */
  translations: Record<string, string>;
}

export function parseJsonArray(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export function parseJsonRecord(json: string | null | undefined): Record<string, string> {
  if (!json) return {};
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: Record<string, string> = {};
    for (const [k, val] of Object.entries(v)) if (typeof val === 'string') out[k] = val;
    return out;
  } catch { return {}; }
}

/** True when the enrichment carries nothing worth rendering. */
export function isEmptyEnrichment(e: WordEnrichment): boolean {
  return !e.ipaUk && !e.ipaUs && !e.audioUkUrl && !e.audioUsUrl && !e.cefrLevel && !e.register
    && e.collocations.length === 0 && e.senses.length === 0
    && Object.keys(e.wordFamily).length === 0 && Object.keys(e.translations).length === 0;
}

