'use client';

import MockBanner from './MockBanner';
import Link from 'next/link';
import { Settings, Gauge, CalendarCheck } from 'lucide-react';
import { useReducedMotion, motion, Variants } from 'motion/react';
import type { DashboardData } from '@/lib/lms/dashboard-data';
import type { UserProduct } from '@/lib/db/schema';
import NextClassTile from './NextClassTile';
import HomeworkTile from './HomeworkTile';
import UpcomingTestTile from './UpcomingTestTile';
import WeekStripTile from './WeekStripTile';
import AnnouncementsTile from './AnnouncementsTile';
import LockedBanner from './LockedBanner';
import MomentumMasthead from './MomentumMasthead';
import StatBand from './StatBand';
import ResultsHub from './ResultsHub';
import ClassHistoryTile from './ClassHistoryTile';
import GamesStrip from './GamesStrip';
import SubjectsStrip from './SubjectsStrip';
import DashboardLeaderboardWidget from './DashboardLeaderboardWidget';
import { ACCENT, ACCENT_08, ACCENT_24, INK_64, PAGE_BG, RULE_16 } from '@/components/lms/tokens';

interface Props {
  data: DashboardData | { hasAccess: false };
  userName: string;
  studentId?: string | null;
  userId?: number;
  /** All LMS products the student has active access to. */
  products?: UserProduct[];
  /** Which product `data` is currently scoped to. */
  activeProduct?: UserProduct;
  /** Redline tile visibility (IBA 2026-27 with the module switched on, or staff). */
  showRedline?: boolean;
  /** Student can open Mock Exams (IBA product holders; staff always). */
  showMocks?: boolean;
  showPrintDesk?: boolean;
  /** Dev preview only: pin the masthead horizon's hour (0-24). */
  hourOverride?: number;
}

const PRODUCT_LABELS: Record<UserProduct, string> = {
  iba: 'IBA',
  fbs: 'FBS',
  fbs_detailed: 'FBS Detailed',
};

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 300, damping: 28 },
  },
};

// Instant variant for reduced-motion: content always visible, no y shift
const itemVariantsReduced: Variants = {
  hidden: { opacity: 1, y: 0 },
  visible: { opacity: 1, y: 0 },
};

function CompactLine({ id, label, text }: { id: string; label: string; text: string }) {
  return (
    <div id={id} className="flex items-center gap-3 min-h-[44px]">
      <span className="font-heading italic text-sm flex-shrink-0" style={{ color: ACCENT }}>{label}</span>
      <span className="text-sm" style={{ color: INK_64 }}>{text}</span>
      <div className="flex-1 h-px" style={{ backgroundColor: RULE_16 }} />
    </div>
  );
}

export default function DashboardScreen({ data, userName, studentId, userId, products = [], activeProduct, showRedline = false, showPrintDesk = false, showMocks = false, hourOverride }: Props) {
  const hasAccess = data.hasAccess === true;
  const d = hasAccess ? (data as DashboardData) : null;
  const prefersReduced = useReducedMotion();

  const iv = prefersReduced ? itemVariantsReduced : itemVariants;

  // Empty data shapes for locked users (so components render their empty states)
  const emptyResults: DashboardData['results'] = { latest: null, history: [] };
  const emptyClassPulse: DashboardData['classPulse'] = {
    attendanceRate: null,
    attendedCount: 0,
    completedCount: 0,
    recentClasses: [],
    resumeTarget: null,
  };
  const emptyGames: DashboardData['games'] = { vocab: null, math: null, accounting: null };
  const emptyMomentum: DashboardData['momentum'] = {
    streakDays: 0,
    homeworkDue: 0,
    testsOpenNow: 0,
    unwatchedRecordings: 0,
  };

  const results = d?.results ?? emptyResults;
  const classPulse = d?.classPulse ?? emptyClassPulse;
  const games = d?.games ?? emptyGames;
  const momentum = d?.momentum ?? emptyMomentum;

  return (
    <main className="min-h-screen" style={{ backgroundColor: PAGE_BG }}>
      <div
        className="max-w-6xl mx-auto px-4 sm:px-6 pb-24"
        style={{ paddingTop: 'max(6rem, calc(6rem + env(safe-area-inset-top)))' }}
      >
        {/* pt-24 sm:pt-28 — clears fixed floating nav */}
        <div className="pt-0 sm:pt-4" />

        {/* Mock Access holders: the next mock comes first */}
        {showMocks && <MockBanner />}

        {/* Attendance / Progress / Settings — labelled so they read without the icon */}
        <div className="flex flex-wrap justify-end items-center gap-x-1 gap-y-1 mb-2">
          {hasAccess && (
            <Link
              href="/dashboard/attendance"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-sm transition-colors hover:opacity-80"
              style={{ color: INK_64 }}
            >
              <CalendarCheck className="w-4 h-4" strokeWidth={1.5} aria-hidden />
              Attendance
            </Link>
          )}
          {hasAccess && (
            <Link
              href="/dashboard/progress"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-sm transition-colors hover:opacity-80"
              style={{ color: INK_64 }}
            >
              <Gauge className="w-4 h-4" strokeWidth={1.5} aria-hidden />
              Progress
            </Link>
          )}
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-sm transition-colors hover:opacity-80"
            style={{ color: INK_64 }}
          >
            <Settings className="w-4 h-4" strokeWidth={1.5} aria-hidden />
            Settings
          </Link>
        </div>

        {/* Product toggle — only when the student has more than one active product */}
        {hasAccess && products.length > 1 && (
          <div className="flex items-center gap-2 mb-4">
            {products.map((p) => {
              const active = p === activeProduct;
              return (
                <Link
                  key={p}
                  href={`/dashboard?product=${p}`}
                  className="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
                  style={{
                    border: `1px solid ${active ? ACCENT : ACCENT_24}`,
                    color: active ? ACCENT : INK_64,
                    backgroundColor: active ? ACCENT_08 : 'transparent',
                  }}
                >
                  {PRODUCT_LABELS[p]}
                </Link>
              );
            })}
          </div>
        )}

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* ── 1. Momentum Masthead ── */}
          <motion.div variants={iv}>
            <MomentumMasthead
              userName={userName}
              momentum={momentum}
              hasAccess={hasAccess}
              studentId={studentId}
              hourOverride={hourOverride}
            />
          </motion.div>

          {/* Locked banner */}
          {!hasAccess && (
            <motion.div variants={iv}>
              <LockedBanner />
            </motion.div>
          )}

          {/* ── 2. Next Class + Week Strip band ── */}
          {hasAccess && (
            <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-12 gap-x-12 gap-y-8 mb-10">
              {/* Next Class hero — lg:col-span-8 */}
              <div className="lg:col-span-8">
                {/* Section marker */}
                <div className="flex items-center gap-3 mb-5">
                  <span
                    className="font-heading italic text-sm flex-shrink-0"
                    style={{ color: ACCENT }}
                  >
                    next class
                  </span>
                  <div className="flex-1 h-px" style={{ backgroundColor: RULE_16 }} />
                </div>
                <NextClassTile
                  nextClass={d?.nextClass ?? null}
                  serverJoinOpen={d?.nextClass?.joinOpen ?? false}
                />
              </div>

              {/* Week strip — lg:col-span-4 */}
              <div className="lg:col-span-4">
                <WeekStripTile weekClasses={d?.weekClasses ?? []} />
              </div>
            </motion.div>
          )}

          {hasAccess && (
            <>
              {/* ── Now (cont.): anything due or live — each side only when present ── */}
              {(() => {
                const hasHomework = (d?.assignments?.length ?? 0) > 0;
                const hasUpcomingTests = (d?.upcomingTests?.length ?? 0) > 0;
                if (!hasHomework && !hasUpcomingTests) return null;
                return (
                  <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-12 gap-x-12 gap-y-10 mb-10">
                    {hasHomework && (
                      <div className={hasUpcomingTests ? 'lg:col-span-7' : 'lg:col-span-12'}>
                        <HomeworkTile assignments={d?.assignments ?? []} />
                      </div>
                    )}
                    {hasUpcomingTests && (
                      <div className={hasHomework ? 'lg:col-span-5' : 'lg:col-span-12'}>
                        <UpcomingTestTile upcomingTests={d?.upcomingTests ?? []} />
                      </div>
                    )}
                  </motion.div>
                );
              })()}

              {/* ── Tools row — launcher ── */}
              <motion.div variants={iv} className="mb-10">
                <GamesStrip games={games} products={products} showRedline={showRedline} showPrintDesk={showPrintDesk} showMocks={showMocks} />
              </motion.div>

              {/* ── Subjects ── */}
              {d && (
                <motion.div variants={iv} className="mb-10">
                  <SubjectsStrip subjects={d.subjects} />
                </motion.div>
              )}

              {/* ── Progress: stats, latest result, leaderboard, history ── */}
              <motion.div variants={iv} className="mb-10">
                <StatBand classPulse={classPulse} results={results} games={games} />
              </motion.div>

              {results.latest !== null && (
                <motion.div variants={iv} className="mb-10">
                  <ResultsHub results={results} />
                </motion.div>
              )}

              {typeof userId === 'number' && (
                <motion.div variants={iv} className="mb-10">
                  <DashboardLeaderboardWidget userId={userId} />
                </motion.div>
              )}

              {/* Quiet states collapse to one line instead of disappearing */}
              {(d?.assignments?.length ?? 0) === 0 && (
                <motion.div variants={iv} className="mb-4">
                  <CompactLine id="homework" label="homework" text="All clear — nothing due." />
                </motion.div>
              )}
              {classPulse.recentClasses.length === 0 && classPulse.resumeTarget === null ? (
                <motion.div variants={iv} className="mb-10">
                  <CompactLine id="classes" label="recent classes" text="No completed classes yet." />
                </motion.div>
              ) : (
                <motion.div variants={iv} className="mb-10">
                  <ClassHistoryTile classPulse={classPulse} />
                </motion.div>
              )}
            </>
          )}

          {/* ── 7. Announcements — only when present ── */}
          {(d?.announcements?.length ?? 0) > 0 && (
            <motion.div variants={iv}>
              <AnnouncementsTile announcements={d?.announcements ?? []} />
            </motion.div>
          )}
        </motion.div>
      </div>
    </main>
  );
}
