'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import type { DashboardAssignment } from '@/lib/lms/dashboard-data';
import { formatDhaka } from '@/lib/lms/time';
import { ACCENT, DANGER, INK, INK_40, INK_64, OK, RULE_16 } from '@/components/lms/tokens';

interface Props {
  assignments: DashboardAssignment[];
}

function getDueUrgency(dueAt: number): 'overdue' | 'urgent' | 'normal' {
  const msLeft = dueAt - Date.now();
  if (msLeft < 0) return 'overdue';
  if (msLeft < 48 * 3600_000) return 'urgent';
  return 'normal';
}

function UrgencyLabel({ dueAt }: { dueAt: number }) {
  const urgency = getDueUrgency(dueAt);

  if (urgency === 'overdue') {
    return (
      <span className="flex items-center gap-1 text-xs" style={{ color: DANGER }}>
        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.5} />
        overdue
      </span>
    );
  }
  if (urgency === 'urgent') {
    return (
      <span
        className="text-xs"
        style={{ color: ACCENT, fontFamily: 'var(--font-math-mono)', fontVariantNumeric: 'tabular-nums' }}
      >
        due {formatDhaka(new Date(dueAt), 'datetime')} · due soon
      </span>
    );
  }
  return (
    <span
      className="text-xs"
      style={{
        color: INK_64,
        fontFamily: 'var(--font-math-mono)',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      due {formatDhaka(new Date(dueAt), 'datetime')}
    </span>
  );
}

function StatusLabel({ status }: { status: string }) {
  if (status === 'submitted') {
    return <span className="text-xs lowercase" style={{ color: ACCENT }}>submitted</span>;
  }
  if (status === 'reviewed') {
    return <span className="text-xs lowercase" style={{ color: OK }}>reviewed</span>;
  }
  return <span className="text-xs lowercase" style={{ color: INK_40 }}>pending</span>;
}

// Long backlogs fold after this many rows; the rest sit behind one button (nothing is removed).
const INITIAL_ROWS = 8;

export default function HomeworkTile({ assignments }: Props) {
  const [showAll, setShowAll] = useState(false);
  const folded = assignments.length > INITIAL_ROWS + 2 && !showAll;
  const rows = folded ? assignments.slice(0, INITIAL_ROWS) : assignments;
  return (
    <div id="homework">
      {/* Section marker */}
      <div className="flex items-center gap-3 mb-5">
        <span
          className="font-heading italic text-sm flex-shrink-0"
          style={{ color: ACCENT }}
        >
          homework
        </span>
        <div className="flex-1 h-px" style={{ backgroundColor: RULE_16 }} />
      </div>

      {assignments.length === 0 ? (
        <div className="flex flex-col items-start gap-2 py-4">
          <CheckCircle2
            className="w-6 h-6"
            style={{ color: INK_40 }}
            strokeWidth={1.25}
          />
          <p className="text-base" style={{ color: INK_64 }}>
            All clear — nothing due.
          </p>
        </div>
      ) : (
        <div className="flex flex-col">
          {rows.map((a) => {
            const subStatus =
              a.mySubmission === 'pending' ? 'pending' : a.mySubmission.status;

            return (
              <Link
                key={a.id}
                href={`/dashboard/assignments/${a.id}`}
                className="flex items-center gap-3 py-3 min-h-[44px] transition-opacity hover:opacity-80"
                style={{ borderBottom: `1px solid ${RULE_16}` }}
              >
                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm truncate mb-1"
                    style={{ color: INK }}
                    title={a.title}
                  >
                    {a.title}
                  </p>
                  <UrgencyLabel dueAt={a.dueAt} />
                </div>
                <StatusLabel status={subStatus} />
              </Link>
            );
          })}
          {folded && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="self-start min-h-[44px] mt-1 text-sm"
              style={{ color: ACCENT }}
            >
              Show all {assignments.length} homework →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
