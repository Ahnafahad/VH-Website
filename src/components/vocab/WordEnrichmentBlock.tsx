'use client';

/**
 * Enrichment on the back of a flashcard (spec 3.2): IPA, CEFR + register, an L1 gloss, and a "More" fold with
 * collocations, extra senses and the word family. Renders nothing when the word has no enrichment, so the card
 * is unchanged while the flag is off. Tokens and existing type scale only; opacity-only motion (stall-proof).
 */
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { speak } from '@/lib/vocab/speak';
import { lxFs } from '@/lib/vocab/ui';
import { isEmptyEnrichment, type WordEnrichment } from '@/lib/vocab/enrichment-utils';

const UI_FONT = { fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' } as const;

const LANG_LABEL: Record<string, string> = { bn: 'Bangla', hi: 'Hindi', ur: 'Urdu', ar: 'Arabic', es: 'Spanish', fr: 'French', zh: 'Chinese' };

/** Prefer the learner's browser language for the L1 gloss; otherwise the first one available. */
export function pickGloss(translations: Record<string, string>, browserLang: string | null): { lang: string; text: string } | null {
  const keys = Object.keys(translations);
  if (keys.length === 0) return null;
  const pref = browserLang?.toLowerCase().slice(0, 2);
  const lang = keys.find((k) => k.toLowerCase() === pref) ?? keys[0];
  return { lang, text: translations[lang] };
}

export default function WordEnrichmentBlock({ word, enrichment }: { word: string; enrichment?: WordEnrichment }) {
  const reduce = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const [browserLang, setBrowserLang] = useState<string | null>(null);
  useEffect(() => { setBrowserLang(navigator.language); }, []);

  const gloss = useMemo(() => (enrichment ? pickGloss(enrichment.translations, browserLang) : null), [enrichment, browserLang]);
  if (!enrichment || isEmptyEnrichment(enrichment)) return null;

  const ipa = enrichment.ipaUs ?? enrichment.ipaUk;
  const family = Object.entries(enrichment.wordFamily);
  const hasMore = enrichment.collocations.length > 0 || enrichment.senses.length > 0 || family.length > 0;

  return (
    <div className="flex flex-col gap-2" style={UI_FONT}>
      {(ipa || enrichment.cefrLevel || enrichment.register) && (
        <div className="flex flex-wrap items-center gap-2 text-lx-text-muted" style={{ fontSize: lxFs('0.8125rem') }}>
          {ipa && (
            <button
              type="button"
              onClick={() => speak(word)}
              aria-label={`Pronounce ${word}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-lx-text-secondary"
            >
              <Volume2 size={14} aria-hidden />
              <span>/{ipa.replace(/^\/|\/$/g, '')}/</span>
            </button>
          )}
          {enrichment.cefrLevel && (
            <span className="rounded-full border border-lx-border px-2 py-0.5 text-lx-text-secondary">{enrichment.cefrLevel}</span>
          )}
          {enrichment.register && (
            <span className="rounded-full border border-lx-border px-2 py-0.5">{enrichment.register}</span>
          )}
        </div>
      )}

      {gloss && (
        <p className="m-0 text-lx-text-primary" style={{ fontSize: lxFs('0.9375rem'), lineHeight: 1.4 }}>
          <span className="mr-2 text-lx-text-muted" style={{ fontSize: lxFs('0.75rem') }}>{LANG_LABEL[gloss.lang] ?? gloss.lang.toUpperCase()}</span>
          {gloss.text}
        </p>
      )}

      {hasMore && (
        <>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="min-h-11 self-start rounded-full px-1 text-left text-lx-text-secondary underline-offset-4 hover:underline"
            style={{ fontSize: lxFs('0.8125rem') }}
          >
            {open ? 'Less' : 'More about this word'}
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                key="more"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0.1 : 0.18 }}
                className="flex flex-col gap-3"
              >
                {enrichment.collocations.length > 0 && (
                  <div>
                    <p className="m-0 mb-1 text-lx-text-muted" style={{ fontSize: lxFs('0.75rem') }}>Often with</p>
                    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                      {enrichment.collocations.slice(0, 6).map((c) => (
                        <li key={c} className="rounded-full bg-lx-elevated px-2.5 py-1 text-lx-text-primary" style={{ fontSize: lxFs('0.8125rem') }}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {enrichment.senses.length > 0 && (
                  <div>
                    <p className="m-0 mb-1 text-lx-text-muted" style={{ fontSize: lxFs('0.75rem') }}>Other meanings</p>
                    <ol className="m-0 flex list-none flex-col gap-2 p-0">
                      {enrichment.senses.slice(0, 3).map((s) => (
                        <li key={s.order} className="text-lx-text-primary" style={{ fontSize: lxFs('0.875rem'), lineHeight: 1.45 }}>
                          <span className="mr-1.5 text-lx-text-muted">{s.partOfSpeech}</span>
                          {s.shortDefinition ?? s.definition}
                          {s.exampleSentence && <span className="mt-0.5 block italic text-lx-text-secondary">&ldquo;{s.exampleSentence}&rdquo;</span>}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                {family.length > 0 && (
                  <p className="m-0 text-lx-text-secondary" style={{ fontSize: lxFs('0.8125rem') }}>
                    {family.map(([pos, w]) => `${w} (${pos})`).join(' · ')}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
