'use client';

/**
 * Progress: the mastery bar (moved here from Home) and the word list.
 * One number first, then the breakdown, then the words behind it.
 */

import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Search, X as XIcon } from 'lucide-react';
import { lxFs } from '@/lib/vocab/ui';
import { T, riseIn, staggerDelay, useLxReducedMotion } from '@/lib/vocab/motion';
import type { ProfileData, WordRow } from '../profile-data';
import { SANS, SERIF, LEVEL_COLORS, pageFrame, SubHeader } from '../me-ui';

const LEVELS = ['mastered', 'strong', 'familiar', 'learning', 'new'] as const;
const FILTERS = ['all', 'new', 'learning', 'familiar', 'strong', 'mastered'] as const;

export default function ProgressScreen({ data }: { data: ProfileData }) {
  const reduced = useLxReducedMotion();
  const stats = data.levelStats;
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<(typeof FILTERS)[number]>('all');

  const words = useMemo(() => {
    const q = search.toLowerCase().trim();
    return data.words.filter(w => (level === 'all' || w.masteryLevel === level) && (!q || w.word.toLowerCase().includes(q)));
  }, [data.words, search, level]);

  const listRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: words.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 56,
    overscan: 6,
  });

  const pool = Math.max(1, stats.total);
  const started = stats.new + stats.learning + stats.familiar + stats.strong + stats.mastered;

  return (
    <div className={pageFrame}>
      <SubHeader title="Progress" />

      <motion.div {...riseIn(reduced)}>
        {/* The one number */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 14 }}>
          <span style={{ fontFamily: SERIF, fontWeight: 600, lineHeight: 1, fontSize: lxFs('var(--lx-fs-display)'), color: 'var(--color-lx-text-primary)' }}>
            {stats.mastered.toLocaleString()}
          </span>
          <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-muted)' }}>
            of {stats.total.toLocaleString()} words mastered
          </span>
        </div>

        {/* Segmented bar */}
        <div
          role="img"
          aria-label={`${started} of ${stats.total} words started, ${stats.mastered} mastered`}
          style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: 'var(--color-lx-elevated)', gap: 1 }}
        >
          {LEVELS.filter(l => l !== 'new').map((l, i) => {
            const n = stats[l];
            if (n === 0) return null;
            return (
              <motion.div
                key={l}
                initial={reduced ? false : { transform: 'scaleX(0)' }}
                animate={{ transform: 'scaleX(1)' }}
                transition={{ ...T.base, delay: staggerDelay(i) }}
                style={{ width: `${(n / pool) * 100}%`, minWidth: 3, background: LEVEL_COLORS[l], transformOrigin: 'left' }}
              />
            );
          })}
        </div>

        {/* Breakdown */}
        <ul style={{ listStyle: 'none', margin: '8px 0 32px', padding: 0 }}>
          {LEVELS.map(l => (
            <li key={l} style={{
              display: 'flex', alignItems: 'center', gap: 12, minHeight: 44,
              borderBottom: '1px solid var(--color-lx-border)',
            }}>
              <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: LEVEL_COLORS[l], flexShrink: 0 }} />
              <span style={{ flex: 1, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), textTransform: 'capitalize', color: 'var(--color-lx-text-secondary)' }}>
                {l}
              </span>
              <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--color-lx-text-primary)' }}>
                {stats[l].toLocaleString()}
              </span>
            </li>
          ))}
        </ul>

        {/* Word list */}
        <h2 style={{ margin: '0 0 10px', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: lxFs('var(--lx-fs-title)'), color: 'var(--color-lx-text-primary)' }}>
          All words
        </h2>

        <label style={{
          display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, padding: '0 14px', marginBottom: 10,
          background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)', borderRadius: 12,
        }}>
          <Search size={16} color="var(--color-lx-text-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search words" aria-label="Search words"
            style={{ flex: 1, minWidth: 0, background: 'transparent', border: 'none', outline: 'none', fontFamily: SANS, fontSize: 16, color: 'var(--color-lx-text-primary)' }}
          />
          {search && (
            <button type="button" className="lx-press" onClick={() => setSearch('')} aria-label="Clear search"
              style={{ width: 44, height: 44, margin: '0 -12px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer' }}>
              <XIcon size={16} color="var(--color-lx-text-muted)" />
            </button>
          )}
        </label>

        <div role="group" aria-label="Filter by level" style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none', margin: '0 -20px 8px', padding: '0 20px' }}>
          {FILTERS.map(f => {
            const on = level === f;
            return (
              <button
                key={f} type="button" className="lx-press" aria-pressed={on} onClick={() => setLevel(f)}
                style={{
                  flexShrink: 0, minHeight: 44, padding: '0 14px', borderRadius: 22, cursor: 'pointer', whiteSpace: 'nowrap',
                  fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), textTransform: 'capitalize', fontWeight: on ? 600 : 500,
                  background: on ? 'var(--color-lx-elevated)' : 'transparent',
                  color: on ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-muted)',
                  border: `1px solid ${on ? 'var(--color-lx-text-muted)' : 'var(--color-lx-border)'}`,
                }}
              >
                {f}
              </button>
            );
          })}
        </div>

        {words.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '32px 0', margin: 0, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-muted)' }}>
            No words match.
          </p>
        ) : (
          <div ref={listRef} style={{ height: 'min(62vh, 520px)', overflowY: 'auto', scrollbarWidth: 'thin', overscrollBehavior: 'contain' }}>
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map(v => {
                const w = words[v.index] as WordRow;
                return (
                  <div
                    key={v.key}
                    style={{
                      position: 'absolute', top: 0, left: 0, width: '100%', height: v.size, transform: `translateY(${v.start}px)`,
                      display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--color-lx-border)', padding: '0 2px',
                    }}
                  >
                    <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: LEVEL_COLORS[w.masteryLevel] ?? LEVEL_COLORS.new }} />
                    <span style={{ flex: 1, minWidth: 0, fontFamily: SERIF, fontStyle: 'italic', fontSize: lxFs('var(--lx-fs-title)'), color: 'var(--color-lx-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {w.word}
                    </span>
                    <span style={{ flexShrink: 0, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)' }}>
                      {w.partOfSpeech} · <span style={{ textTransform: 'capitalize' }}>{w.masteryLevel}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
