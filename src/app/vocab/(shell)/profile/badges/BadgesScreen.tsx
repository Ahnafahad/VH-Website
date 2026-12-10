'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LexiBadge } from '@/components/vocab/LexiAsset';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, useLxReducedMotion } from '@/lib/vocab/motion';
import type { ProfileData, BadgeRow } from '../profile-data';
import { SANS, pageFrame, SubHeader, BadgeSheet } from '../me-ui';

export default function BadgesScreen({ data }: { data: ProfileData }) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();
  const [selected, setSelected] = useState<BadgeRow | null>(null);

  // Earned first (newest first), then the locked ones closest to done.
  const sorted = useMemo(() => {
    const earned = data.badges.filter(b => b.earned).sort((a, b) => (b.earnedAt ?? '').localeCompare(a.earnedAt ?? ''));
    const locked = data.badges.filter(b => !b.earned).sort((a, b) => b.progress - a.progress);
    return { earned, locked };
  }, [data.badges]);

  const renderGrid = (list: BadgeRow[]) => (
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, margin: 0, padding: 0, listStyle: 'none' }}>
      {list.map(b => (
        <li key={b.id}>
          <button
            type="button" className="lx-press lx-press-lg"
            onClick={() => { fb.play('tap'); setSelected(b); }}
            aria-label={`${b.name}${b.earned ? '' : ', not earned yet'}`}
            style={{
              width: '100%', minHeight: 44, padding: '10px 4px 12px', background: 'transparent', border: 'none', cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            }}
          >
            <LexiBadge badgeId={b.id} locked={!b.earned} size={72} alt="" />
            <span style={{
              fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), lineHeight: 1.3, textAlign: 'center',
              color: b.earned ? 'var(--color-lx-text-secondary)' : 'var(--color-lx-text-muted)',
              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: '100%',
            }}>
              {b.name}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );

  const heading = (text: string) => (
    <h2 style={{
      margin: '8px 4px 4px', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600,
      letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--color-lx-text-muted)',
    }}>
      {text}
    </h2>
  );

  return (
    <div className={pageFrame}>
      <SubHeader title="Badges" />
      <motion.div {...riseIn(reduced)}>
        {sorted.earned.length > 0 && (<>{heading(`Earned · ${sorted.earned.length}`)}{renderGrid(sorted.earned)}</>)}
        {sorted.locked.length > 0 && (
          <div style={{ marginTop: sorted.earned.length > 0 ? 24 : 0 }}>
            {heading(`To earn · ${sorted.locked.length}`)}
            {renderGrid(sorted.locked)}
          </div>
        )}
      </motion.div>
      <BadgeSheet badge={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
