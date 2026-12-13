'use client';

import { Edit2 } from 'lucide-react';
import { formatDhaka } from '@/lib/lms/time';

import { MUTED, SLATE, INFO, T_XS, T_SM, T_BASE } from '../lms-shared';
import type { ClassSessionInfo } from './detail-types';
import { cardStyle, sectionLabel } from './detail-ui';

export function ClassInfoSection({ classSession, onEdit }: { classSession: ClassSessionInfo; onEdit: () => void }) {
  const scheduledDate = new Date(classSession.scheduledAt);
  return (
        <section style={{ ...cardStyle, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 style={sectionLabel}>Class Info</h2>
            <button
              onClick={() => onEdit()}
              className="cdc-link"
              style={{
                display: 'flex', alignItems: 'center', gap: 4, fontSize: T_SM, fontWeight: 600,
                color: INFO, background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0',
              }}
            >
              <Edit2 size={12} strokeWidth={2} aria-hidden />
              Edit
            </button>
          </div>
          <dl style={{
            display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 16, rowGap: 8, fontSize: T_BASE, margin: 0,
          }}>
            <dt style={{ color: MUTED, margin: 0 }}>Scheduled</dt>
            <dd style={{ fontWeight: 500, color: SLATE, margin: 0 }}>
              {formatDhaka(scheduledDate, 'datetime')}
            </dd>
            <dt style={{ color: MUTED, margin: 0 }}>Duration</dt>
            <dd style={{ fontWeight: 500, color: SLATE, margin: 0 }}>{classSession.durationMinutes} min</dd>
            <dt style={{ color: MUTED, margin: 0 }}>Instructor</dt>
            <dd style={{ fontWeight: 500, color: SLATE, margin: 0 }}>{classSession.instructorName ?? 'Not set'}</dd>
            {classSession.topic && (
              <>
                <dt style={{ color: MUTED, margin: 0 }}>Topic</dt>
                <dd style={{ fontWeight: 500, color: SLATE, margin: 0 }}>{classSession.topic}</dd>
              </>
            )}
            {classSession.displayClassNumber != null && (
              <>
                <dt style={{ color: MUTED, margin: 0 }}>Class #</dt>
                <dd style={{ fontWeight: 500, color: SLATE, margin: 0 }}>{classSession.displayClassNumber}</dd>
              </>
            )}
            {classSession.meetLink && (
              <>
                <dt style={{ color: MUTED, margin: 0 }}>Meet link</dt>
                <dd style={{ margin: 0, minWidth: 0 }}>
                  <a
                    href={classSession.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cdc-link"
                    style={{
                      color: INFO, textDecoration: 'underline', fontSize: T_SM,
                      display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}
                  >
                    {classSession.meetLink}
                  </a>
                </dd>
              </>
            )}
            {classSession.recallBotId && (
              <>
                <dt style={{ color: MUTED, margin: 0 }}>Bot ID</dt>
                <dd style={{
                  fontSize: T_XS, color: MUTED, fontFamily: 'monospace', margin: 0,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {classSession.recallBotId}
                </dd>
              </>
            )}
          </dl>
        </section>
  );
}
