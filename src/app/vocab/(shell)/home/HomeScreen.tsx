'use client';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Clock3, ArrowRight, ChevronRight } from 'lucide-react';
import type { HomeData, HomeRecommendation } from '@/lib/vocab/home-data';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import AnimatedNumber from '@/components/vocab/AnimatedNumber';
import RollingNumber from '@/components/vocab/motion/RollingNumber';
import DeadlineBanner from '@/components/vocab/DeadlineBanner';
import NewSyllabusesModal from '@/components/vocab/NewSyllabusesModal';
import ReducedOnboardingModal from '@/components/vocab/ReducedOnboardingModal';
import FullAccessDeadlineModal from '@/components/vocab/FullAccessDeadlineModal';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import type { BriefingKind } from '@/lib/vocab/briefing';
import { RETENTION_EVENTS, trackRetention } from '@/lib/vocab/retention-events';
import { Capacitor } from '@capacitor/core';
import { scheduleReminders, readReminderEnabled } from '@/lib/vocab/local-reminders';
import { dhakaHour } from '@/lib/vocab/dhaka-time';
import { LexiArtwork } from '@/components/vocab/LexiAsset';
import { LMark } from '@/components/vocab/onboarding/L';
import { lxFs } from '@/lib/vocab/ui';
import { useLxDialog } from '@/hooks/useLxDialog';
import { staggerDelay, riseIn, modalMotion, scrimMotion, useLxReducedMotion } from '@/lib/vocab/motion';

const STREAK_SEEN_KEY = 'lx-streak-seen';
const UI_FONT = "var(--font-lexi-ui), system-ui, sans-serif";
const WORD_FONT = "var(--font-lexi-word), Georgia, serif";

// Dhaka-local hour, so the greeting is identical during SSR (UTC) and hydration.
function greeting(): string {
  const h = dhakaHour();
  if (h < 5)  return 'Night owl';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * C9 daily streak (S8). If streakDays rose since the last value stored on this device, play once:
 * the ember rises and settles, the number rolls old -> new, a gold ring pings. First visit just stores
 * the value. Reduced motion: value only. Frame 0 always renders the real value (SSR-safe); the old value
 * is swapped in before paint only when the animation is going to play.
 */
function useStreakCelebration(value: number) {
  const reduced = useLxReducedMotion();
  const handled = useRef<number | null>(null);
  const [anim, setAnim] = useState<{ shown: number } | null>(null);

  useLayoutEffect(() => {
    if (handled.current === value) return;
    handled.current = value;
    let seen: number | null = null;
    try {
      const raw = localStorage.getItem(STREAK_SEEN_KEY);
      const n = raw === null ? NaN : parseInt(raw, 10);
      seen = Number.isNaN(n) ? null : n;
    } catch { /* storage unavailable: no animation */ }
    try { localStorage.setItem(STREAK_SEEN_KEY, String(value)); } catch { /* ignore */ }
    if (reduced || seen === null || value <= seen) return;
    setAnim({ shown: seen });
    window.setTimeout(() => setAnim({ shown: value }), 60);
  }, [value, reduced]);

  return anim;
}

/** The one place Home shows numbers: streak and points in a single small chip. Opens Me. */
function StatusChip({ streak, points, onOpen }: { streak: number; points: number; onOpen: () => void }) {
  const celebrate = useStreakCelebration(streak);
  return (
    <button
      type="button"
      className="lx-press"
      onClick={onOpen}
      aria-label={`${streak > 0 ? `${streak} day streak, ` : ''}${points} points. Open profile`}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 14px', flexShrink: 0,
        background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)', borderRadius: 999,
        cursor: 'pointer', fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), fontVariantNumeric: 'tabular-nums',
        color: 'var(--color-lx-text-secondary)',
      }}
    >
      {streak > 0 && (
        <>
          <span
            className={celebrate ? 'lx-anim-pop-in' : undefined}
            style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 5, borderRadius: 999 }}
          >
            <LexiArtwork path="home/streak-ember.svg" width={16} height={16} style={{ flexShrink: 0 }} />
            <span style={{ color: 'var(--color-lx-text-primary)', fontWeight: 600 }}>
              {celebrate ? <RollingNumber value={celebrate.shown} /> : streak}
            </span>
            {celebrate && <span aria-hidden className="lx-ring" style={{ color: 'var(--color-lx-accent-gold)' }} />}
          </span>
          <span aria-hidden style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--color-lx-text-muted)' }} />
        </>
      )}
      <span>
        <span style={{ color: 'var(--color-lx-text-primary)', fontWeight: 600 }}><AnimatedNumber value={points} /></span> pts
      </span>
    </button>
  );
}

// ─── Today hero ───────────────────────────────────────────────────────────────

const RECOMMENDATION_ART: Record<BriefingKind, string> = {
  resume:           'home/recommendation-resume-quiz.webp',
  repeat_offenders: 'home/recommendation-repair-weak.webp',
  deadline_file:    'home/study-deadline.svg',
  fresh:            'home/recommendation-learn-new.webp',
};

function TodayCard({ recommendation, dailyTarget, goalProgress, onStart }: {
  recommendation: HomeRecommendation; dailyTarget: number; goalProgress: number; onStart: () => void;
}) {
  const reduced = useLxReducedMotion();
  const done = goalProgress >= 100;
  const pct = Math.max(0, Math.min(100, goalProgress));
  const reviewed = Math.min(dailyTarget, Math.round((pct / 100) * dailyTarget));
  return (
    <motion.section className="lx-next-action" aria-labelledby="lx-next-action-title" {...riseIn(reduced, staggerDelay(1))}>
      <div className="lx-next-action-topline"><span>Today</span><span><Clock3 size={14} aria-hidden /> About {recommendation.durationMinutes} min</span></div>
      <div className="lx-next-action-heading">
        <LexiArtwork
          path={RECOMMENDATION_ART[recommendation.kind]}
          alt=""
          width={64}
          height={64}
          loading="eager"
          style={{ borderRadius: 10, flexShrink: 0 }}
        />
        <h2 id="lx-next-action-title">{recommendation.title}</h2>
      </div>
      <p>{recommendation.reason}</p>
      <div style={{ gridColumn: 1 }}>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={dailyTarget}
          aria-valuenow={reviewed}
          aria-label="Today's words"
          style={{ height: 4, borderRadius: 2, overflow: 'hidden', background: 'var(--color-lx-elevated)' }}
        >
          <div style={{ width: `${pct}%`, height: '100%', background: done ? 'var(--color-lx-success)' : 'var(--color-lx-text-secondary)' }} />
        </div>
        <p style={{ margin: '8px 0 0', fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: done ? 'var(--color-lx-success)' : 'var(--color-lx-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
          {done ? `Goal complete · ${dailyTarget} words` : `${reviewed} of ${dailyTarget} words`}
        </p>
      </div>
      <button type="button" className="lx-press lx-press-lg" onClick={onStart}>
        {recommendation.action}<ArrowRight size={18} aria-hidden />
      </button>
    </motion.section>
  );
}

// ─── Secondary rows (at most two, plain list rows) ────────────────────────────

interface RowSpec { key: string; title: string; hint?: string; href: string }

function buildRows(data: HomeData): RowSpec[] {
  const rows: RowSpec[] = [];
  if (data.dueWordsCount > 0 && data.recommendation.href !== '/vocab/review') {
    rows.push({
      key: 'review',
      title: `${data.dueWordsCount} word${data.dueWordsCount !== 1 ? 's' : ''} to review`,
      href: '/vocab/review?start=1',
    });
  }
  rows.push({ key: 'hunt', title: 'Daily Word Hunt', href: '/vocab/games/word-hunt' });
  return rows.slice(0, 2);
}

function SecondaryRows({ rows, onOpen }: { rows: RowSpec[]; onOpen: (row: RowSpec) => void }) {
  const reduced = useLxReducedMotion();
  return (
    <motion.ul
      {...riseIn(reduced, staggerDelay(2))}
      style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: '1px solid var(--color-lx-border)' }}
    >
      {rows.map(row => (
        <li key={row.key} style={{ borderBottom: '1px solid var(--color-lx-border)' }}>
          <button
            type="button"
            className="lx-press"
            onClick={() => onOpen(row)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%', minHeight: 56,
              padding: 0, background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left',
              fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-body)'), color: 'var(--color-lx-text-primary)',
            }}
          >
            <span>{row.title}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--color-lx-text-muted)', fontSize: lxFs('var(--lx-fs-small)') }}>
              {row.hint}
              <ChevronRight size={18} aria-hidden />
            </span>
          </button>
        </li>
      ))}
    </motion.ul>
  );
}

// ─── Main HomeScreen ──────────────────────────────────────────────────────────

export default function HomeScreen({ data, justActivated = false }: { data: HomeData; justActivated?: boolean }) {
  const router                 = useRouter();
  const { navigate }           = useSafeNavigate();
  const firstName              = data.userName.split(' ')[0];
  const deadlinePassed         = data.deadline ? new Date(data.deadline) < new Date() : false;
  const [showDeadlinePrompt, setShowDeadlinePrompt] = useState(data.promptFullAccessDeadline);
  const [newSyllabusPrompt, setNewSyllabusPrompt] = useState(data.newSyllabusPrompt);
  const [reducedOnboarding, setReducedOnboarding] = useState(data.reducedOnboarding);
  const [showWelcome, setShowWelcome] = useState(justActivated);
  const reduced                = useLxReducedMotion();
  const fb                     = useVocabFeedback();
  const rows                   = buildRows(data);

  const dismissWelcome = () => {
    setShowWelcome(false);
    router.replace('/vocab/home');
  };

  // Reschedule local notifications with fresh SRS data on every home-screen visit.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const enabled = readReminderEnabled();
    void scheduleReminders({
      dueCount:         data.dueWordsCount,
      nextDueIso:       data.nextDueIso,
      remindersEnabled: enabled,
    });
  }, [data.dueWordsCount, data.nextDueIso]);

  return (
    <div
      style={{
        padding:      'max(2rem, env(safe-area-inset-top)) 1.25rem 2rem',
        display:      'flex',
        flexDirection:'column',
        gap:          '1.75rem',
      }}
      className="max-w-[660px] md:max-w-none lg:max-w-[720px] md:px-8 md:pt-10"
    >
      {/* Header: greeting and one compact streak/points chip */}
      <motion.div
        {...riseIn(reduced)}
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
      >
        <div style={{ minWidth: 0, flex: '1 1 9rem' }}>
          <p style={{ margin: '0 0 4px', fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-muted)' }}>
            {greeting()}
          </p>
          <h1 style={{
            fontFamily: WORD_FONT, fontSize: lxFs('var(--lx-fs-display)'), lineHeight: 1, fontWeight: 700, fontStyle: 'italic',
            color: 'var(--color-lx-text-primary)', letterSpacing: '-0.01em', margin: 0,
            overflow: 'hidden', overflowWrap: 'anywhere',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          }}>
            {firstName}
          </h1>
        </div>
        <StatusChip
          streak={data.streakDays}
          points={data.totalPoints}
          onOpen={() => { fb.play('tap'); navigate('/vocab/profile'); }}
        />
      </motion.div>

      {/* One critical banner at a time */}
      {deadlinePassed && <DeadlineBanner />}

      {/* Today: the one primary action */}
      <TodayCard
        recommendation={data.recommendation}
        dailyTarget={data.dailyTarget}
        goalProgress={data.goalProgress}
        onStart={() => {
          fb.play('tap');
          trackRetention(RETENTION_EVENTS.recommendationStarted, { kind: data.recommendation.kind, href: data.recommendation.href });
          navigate(data.recommendation.href);
        }}
      />

      <SecondaryRows rows={rows} onOpen={row => { fb.play('tap'); navigate(row.href); }} />

      {showDeadlinePrompt && (
        <FullAccessDeadlineModal
          onDone={() => { setShowDeadlinePrompt(false); router.refresh(); }}
        />
      )}

      {newSyllabusPrompt && (
        <NewSyllabusesModal
          syllabuses={newSyllabusPrompt.syllabuses}
          onDone={() => { setNewSyllabusPrompt(null); router.refresh(); }}
        />
      )}

      {reducedOnboarding && (
        <ReducedOnboardingModal
          syllabuses={reducedOnboarding.syllabuses}
          selectedSyllabusIds={reducedOnboarding.selectedSyllabusIds}
          cardPrefs={reducedOnboarding.cardPrefs}
          sampleWord={reducedOnboarding.sampleWord}
          onDone={() => { setReducedOnboarding(null); router.refresh(); }}
        />
      )}

      {/* First-entry welcome, right after onboarding finishes */}
      <AnimatePresence>
        {showWelcome && (
          <ActivationWelcome
            firstName={firstName}
            reduce={reduced}
            onDone={dismissWelcome}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── First-entry welcome overlay, shown once right after onboarding ── */
function ActivationWelcome({ firstName, reduce, onDone }: {
  firstName: string; reduce: boolean; onDone: () => void;
}) {
  const ref = useLxDialog<HTMLDivElement>(true, onDone);
  return (
    <motion.div
      {...scrimMotion}
      onClick={onDone}
      style={{
        position: 'fixed', inset: 0, zIndex: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.5rem',
        background: 'rgba(10,10,10,0.86)',
      }}
    >
      <motion.div
        {...modalMotion(reduce)}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Welcome"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl px-6 py-8 text-center outline-none"
        style={{ background: 'var(--color-lx-elevated)', border: '1px solid var(--color-lx-border)' }}
      >
        <LMark size={44} />
        <div className="flex flex-col gap-2">
          <h2
            style={{ fontFamily: "var(--font-lexi-word), Georgia, serif", fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700, color: 'var(--color-lx-text-primary)', margin: 0 }}
          >
            Welcome, {firstName}.
          </h2>
          <p style={{ fontFamily: "var(--font-lexi-ui), system-ui, sans-serif", fontSize: lxFs('var(--lx-fs-body)'), lineHeight: 1.6, color: 'var(--color-lx-text-muted)', margin: 0 }}>
            Your list is ready.
          </p>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="lx-press w-full rounded-2xl py-3.5 text-sm font-semibold"
          style={{ background: 'var(--color-lx-action)', color: 'var(--color-lx-on-action)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
        >
          Let&rsquo;s go
        </button>
      </motion.div>
    </motion.div>
  );
}
