'use client';

import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { SURFACE, BORDER, MUTED, SLATE, INK_SOFT, R_PILL, FONT_HEADING, T_SM } from '../lms-shared';
import type { ClassSessionInfo } from './detail-types';
import { statusBadge } from './detail-ui';

export function DetailHeader({ classSession }: { classSession: ClassSessionInfo }) {
  return (
      <div style={{
        background: SURFACE, borderBottom: `1px solid ${BORDER}`,
        padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <Link
          href="/admin/classes"
          className="cdc-back"
          aria-label="Back to classes"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 44, height: 44, borderRadius: R_PILL, flexShrink: 0,
          }}
        >
          <ArrowLeft size={16} strokeWidth={2} style={{ color: INK_SOFT }} aria-hidden />
        </Link>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h1 style={{
            margin: 0, fontFamily: FONT_HEADING, fontSize: 15, fontWeight: 700, color: SLATE,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {classSession.title}
          </h1>
          <p style={{ margin: 0, fontSize: T_SM, color: MUTED, textTransform: 'capitalize' }}>
            {classSession.subject} · {classSession.product}
            {classSession.batch ? ` · Batch ${classSession.batch}` : ''}
          </p>
        </div>
        {statusBadge(classSession.status)}
      </div>
  );
}
