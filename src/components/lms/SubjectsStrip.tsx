'use client';

import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { BookOpen, Calculator, Waypoints, Receipt, TrendingUp, Briefcase } from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import type { DashboardSubjectSummary } from '@/lib/lms/dashboard-data';
import { SUBJECT_LABELS } from '@/lib/lms/subject-constants';
import { ACCENT, INK, INK_64, RULE_16, SUBJECT_ACCOUNTING, SUBJECT_ANALYTICAL, SUBJECT_BUSINESS, SUBJECT_ECONOMICS, SUBJECT_ENGLISH, SUBJECT_MATH, SURFACE } from '@/components/lms/tokens';

interface Props {
  subjects: DashboardSubjectSummary[];
}

const SUBJECT_META: Record<
  DashboardSubjectSummary['subject'],
  { icon: React.ComponentType<LucideProps>; accent: string }
> = {
  english:    { icon: BookOpen,    accent: SUBJECT_ENGLISH },
  math:       { icon: Calculator, accent: SUBJECT_MATH },
  analytical: { icon: Waypoints,  accent: SUBJECT_ANALYTICAL },
  accounting:        { icon: Receipt,    accent: SUBJECT_ACCOUNTING },
  economics:         { icon: TrendingUp, accent: SUBJECT_ECONOMICS },
  business_studies:  { icon: Briefcase,  accent: SUBJECT_BUSINESS },
};

export default function SubjectsStrip({ subjects }: Props) {
  const prefersReduced = useReducedMotion();

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <span className="font-heading italic text-sm flex-shrink-0" style={{ color: ACCENT }}>
          your subjects
        </span>
        <div className="flex-1 h-px" style={{ backgroundColor: RULE_16 }} />
      </div>

      <div
        className="grid grid-cols-1 sm:grid-cols-3 rounded-lg overflow-hidden"
        style={{ border: `1px solid ${RULE_16}` }}
      >
        {subjects.map((s, i) => {
          const { icon: Icon, accent } = SUBJECT_META[s.subject];
          const label = SUBJECT_LABELS[s.subject];
          const stat = s.pendingHomeworkCount > 0
            ? `${s.pendingHomeworkCount} homework due`
            : s.lectureSheetCount > 0
              ? `${s.lectureSheetCount} lecture sheet${s.lectureSheetCount === 1 ? '' : 's'}`
              : 'Open →';

          return (
            <motion.div
              key={s.subject}
              whileTap={prefersReduced ? {} : { scale: 0.99 }}
              transition={{ type: 'spring' as const, stiffness: 400, damping: 28 }}
              style={{
                borderRight: i < subjects.length - 1 ? `1px solid ${RULE_16}` : undefined,
              }}
            >
              <Link
                href={`/dashboard/subjects/${s.subject}`}
                className="flex flex-col gap-2 p-5 h-full transition-colors group"
                style={{ minHeight: '44px' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = SURFACE; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = ''; }}
              >
                <Icon className="w-5 h-5 flex-shrink-0" style={{ color: accent }} strokeWidth={1.5} />
                <span
                  className="font-heading text-lg leading-tight"
                  style={{ color: INK, letterSpacing: '-0.01em' }}
                >
                  {label}
                </span>
                <span
                  className="text-sm"
                  style={{
                    fontFamily: 'var(--font-math-mono)',
                    fontVariantNumeric: 'tabular-nums',
                    color: INK_64,
                  }}
                >
                  {stat}
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
