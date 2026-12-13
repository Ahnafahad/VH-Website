'use client';

import { BookMarked } from 'lucide-react';
import { formatDhaka } from '@/lib/lms/time';

import { EmptyState, SURFACE_ALT, MUTED, SLATE, R_MD, T_SM } from '../lms-shared';
import type { HomeworkRow } from './detail-types';
import { cardStyle, sectionLabel } from './detail-ui';

export function HomeworkSection({ homework }: { homework: HomeworkRow[] }) {
  return (
        <section style={{ ...cardStyle, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <BookMarked size={15} strokeWidth={1.5} style={{ color: MUTED }} aria-hidden />
            <h2 style={sectionLabel}>Homework ({homework.length})</h2>
          </div>
          {homework.length === 0 ? (
            <EmptyState icon={BookMarked} message="No assignment linked to this class." />
          ) : (
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: 0, padding: 0, listStyle: 'none' }}>
              {homework.map((h) => (
                <li key={h.id} style={{
                  display: 'flex', alignItems: 'center', gap: 8, fontSize: T_SM,
                  background: SURFACE_ALT, borderRadius: R_MD, padding: '8px 12px',
                }}>
                  <BookMarked size={14} strokeWidth={1.5} style={{ color: MUTED, flexShrink: 0 }} aria-hidden />
                  <span style={{ flex: 1, fontWeight: 500, color: SLATE, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {h.title}
                  </span>
                  <span style={{ color: MUTED, flexShrink: 0, whiteSpace: 'nowrap' }}>
                    Due {formatDhaka(new Date(h.dueAt), 'date')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
  );
}
