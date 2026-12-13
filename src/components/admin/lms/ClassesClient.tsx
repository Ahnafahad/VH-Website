'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { TabBar, PageHeader, BORDER, BG, R_MD, INK_SOFT, T_SM } from './lms-shared';

import type { Props } from './classes/types';
import { SessionsTab } from './classes/SessionsTab';
import { SchedulesTab } from './classes/SchedulesTab';

// Types and SessionModal live under ./classes/; re-exported so the existing paths keep working.
export type { ClassSession, ClassSchedule, TeachingUser } from './classes/types';
export { SessionModal } from './classes/SessionModal';

// ─── Main component ───────────────────────────────────────────────────────────

export default function ClassesClient({ initialSessions, initialSchedules, teachingUsers }: Props) {
  const [tab, setTab] = useState<'sessions' | 'schedules'>('sessions');

  return (
    <>
      <PageHeader
        title="Classes"
        subtitle="Manage class sessions and recurring schedule rules"
        action={
          <Link
            href="/admin/today"
            className="lms-cc-bordered lms-cc-focus"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              padding: '8px 14px', borderRadius: R_MD, background: BG,
              border: `1px solid ${BORDER}`, color: INK_SOFT,
              fontSize: T_SM, fontWeight: 500, textDecoration: 'none',
            }}>
            Open Today <ChevronRight size={12} aria-hidden />
          </Link>
        }
      />
      <TabBar
        tabs={[{ id: 'sessions', label: 'Sessions' }, { id: 'schedules', label: 'Weekly Schedule' }]}
        active={tab}
        onChange={(id) => setTab(id as 'sessions' | 'schedules')}
      />
      <AnimatePresence mode="wait">
        {tab === 'sessions'
          ? <SessionsTab key="sessions" sessions={initialSessions} teachingUsers={teachingUsers} />
          : <SchedulesTab key="schedules" schedules={initialSchedules} />
        }
      </AnimatePresence>
    </>
  );
}
