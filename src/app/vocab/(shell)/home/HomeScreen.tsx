'use client';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Lock, Clock3, ArrowRight } from 'lucide-react';
import type { HomeData, HomeRecommendation, MasteryBreakdown } from '@/lib/vocab/home-data';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import ProgressRing from '@/components/vocab/ProgressRing';
import AnimatedNumber from '@/components/vocab/AnimatedNumber';
import RollingNumber from '@/components/vocab/motion/RollingNumber';
import DeadlineBanner from '@/components/vocab/DeadlineBanner';
import NewSyllabusesModal from '@/components/vocab/NewSyllabusesModal';
import ReducedOnboardingModal from '@/components/vocab/ReducedOnboardingModal';
import FullAccessDeadlineModal from '@/components/vocab/FullAccessDeadlineModal';
import { FREE_WORD_POOL, PAID_WORD_POOL } from '@/lib/vocab/constants';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import type { BriefingKind } from '@/lib/vocab/briefing';
import { RETENTION_EVENTS, trackRetention } from '@/lib/vocab/retention-events';
import { Capacitor } from '@capacitor/core';
import { scheduleReminders, readReminderEnabled } from '@/lib/vocab/local-reminders';
import { LexiArtwork, LexiIcon } from '@/components/vocab/LexiAsset';
import { LMark } from '@/components/vocab/onboarding/L';
import { lxFs } from '@/lib/vocab/ui';
import { T, staggerDelay, riseIn, modalMotion, scrimMotion, useLxReducedMotion } from '@/lib/vocab/motion';

const STREAK_SEEN_KEY = 'lx-streak-seen';

// ─── Stat column ──────────────────────────────────────────────────────────────

interface StatColProps {
  label:     string;
  value:     number;
  unit?:     string;
  color?:    string;
  pulse?:    boolean;
  streak?:   boolean; // C9: celebrate an increase since the last value seen on this device
  iconPath?: string; // LexiIcon path shown beside the value
  onClick?:  () => void;
}

/**
 * C9 daily streak (S8). If streakDays rose since the last value stored on this device, play once:
 * the ember rises and settles, the number rolls old -> new, a gold ring pings. First visit just stores
 * the value. Reduced motion: value only. Frame 0 always renders the real value (SSR-safe); the old value
 * is swapped in before paint only when the animation is going to play.
 */
function useStreakCelebration(value: number, enabled: boolean) {
  const reduced = useLxReducedMotion();
  const handled = useRef<number | null>(null);
  const [anim, setAnim] = useState<{ shown: number } | null>(null);

  useLayoutEffect(() => {
    if (!enabled || handled.current === value) return;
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
  }, [value, enabled, reduced]);

  return anim;
}

function StatCol({ label, value, unit, color, pulse, streak, iconPath, onClick }: StatColProps) {
  const celebrate = useStreakCelebration(value, !!streak);
  return (
    <div
      className={onClick ? 'lx-press lx-press-lg' : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick(); } } : undefined}
      style={{
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        gap:            4,
        minWidth:       0,
        cursor:         onClick ? 'pointer' : 'default',
      }}
    >
      <span style={{
        fontFamily:    "var(--font-lexi-ui), system-ui, sans-serif",
        fontSize:      lxFs('var(--lx-fs-micro)'),
        fontWeight:    600,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color:         'var(--color-lx-text-muted)',
      }}>
        {label}
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {iconPath && (
          <span
            className={celebrate ? 'lx-anim-pop-in' : undefined}
            style={{ position: 'relative', display: 'flex', flexShrink: 0, marginBottom: 2, borderRadius: '50%' }}
          >
            <LexiArtwork
              path={iconPath}
              width={18}
              height={18}
              style={{ flexShrink: 0 }}
            />
            {celebrate && <span aria-hidden className="lx-ring" style={{ color: 'var(--color-lx-accent-gold)' }} />}
          </span>
        )}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
          {pulse && value > 0 ? (
            <span
              style={{
                fontFamily: "var(--font-lexi-word), Georgia, serif",
                fontSize:   lxFs('var(--lx-fs-display)'),
                lineHeight: 1,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                color:      color ?? 'var(--color-lx-text-primary)',
              }}
            >
              {value}
            </span>
          ) : (
            <span style={{
              fontFamily: "var(--font-lexi-word), Georgia, serif",
              fontSize:   lxFs('var(--lx-fs-display)'),
              lineHeight: 1,
              fontWeight: 700,
              color:      (color && value > 0)
                ? color
                : value === 0 && color
                  ? 'var(--color-lx-success)'
                  : color ?? 'var(--color-lx-text-primary)',
            }}>
              {celebrate ? <RollingNumber value={celebrate.shown} /> : <AnimatedNumber value={value} />}
            </span>
          )}
          {unit && (
            <span style={{
              fontFamily:  "var(--font-lexi-ui), system-ui, sans-serif",
              fontSize:    lxFs('var(--lx-fs-micro)'),
              color:       'var(--color-lx-text-muted)',
              paddingBottom: 4,
            }}>
              {unit}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Progress section ────────────────────────────────────────────────────────

const PROGRESS_SEGMENTS = [
  { key: 'mastered', label: 'Mastered', color: 'var(--color-lx-success)' },
  { key: 'strong',   label: 'Strong',   color: 'var(--color-lx-mastery-strong)' },
  { key: 'familiar', label: 'Familiar', color: 'var(--color-lx-mastery-familiar)' },
  { key: 'learning', label: 'Learning', color: 'var(--color-lx-mastery-learning)' },
  { key: 'new',      label: 'New',      color: 'var(--color-lx-text-muted)' },
] as const;

const UI_FONT = "var(--font-lexi-ui), system-ui, sans-serif";

/** The one mastery view on Home: a single segmented bar and its legend. */
function MasteryBar({ breakdown, hasPaidAccess }: { breakdown: MasteryBreakdown; hasPaidAccess: boolean }) {
  const pool = hasPaidAccess ? PAID_WORD_POOL : FREE_WORD_POOL;
  const total = Object.values(breakdown).reduce((s, n) => s + n, 0);
  const reduced = useLxReducedMotion();
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <p style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-secondary)', margin: 0 }}>
          Word mastery
        </p>
        <p style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-muted)', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ color: 'var(--color-lx-text-primary)', fontWeight: 600 }}>{total}</span> / {pool}
        </p>
      </div>
      <div
        role="img"
        aria-label={`${total} of ${pool} words started`}
        style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: 'var(--color-lx-elevated)', gap: 1 }}
      >
        {PROGRESS_SEGMENTS.map((seg, i) => {
          const value = breakdown[seg.key];
          if (value === 0) return null;
          return (
            <motion.div
              key={seg.key}
              initial={reduced ? false : { transform: 'scaleX(0)' }}
              animate={{ transform: 'scaleX(1)' }}
              transition={{ ...T.base, delay: staggerDelay(i) }}
              style={{ width: `${(value / pool) * 100}%`, background: seg.color, minWidth: 3, transformOrigin: 'left' }}
            />
          );
        })}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 10 }}>
        {PROGRESS_SEGMENTS.map(seg => {
          const value = breakdown[seg.key];
          if (value === 0) return null;
          return (
            <div key={seg.key} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: seg.color, flexShrink: 0 }} />
              <span style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)' }}>
                {seg.label} · {value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Weekly recall challenge, demoted to one quiet line with a hairline bar. */
function WeeklyLine({ count, target }: { count: number; target: number }) {
  const done = count >= target;
  const pct = Math.min(100, Math.round((count / target) * 100));
  return (
    <section aria-label="Weekly challenge">
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
        <p style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-secondary)', margin: 0 }}>
          This week: recall {target} words
        </p>
        <p style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: done ? 'var(--color-lx-success)' : 'var(--color-lx-text-muted)', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
          {done ? 'Done' : `${count} / ${target}`}
        </p>
      </div>
      <div style={{ height: 3, borderRadius: 2, overflow: 'hidden', background: 'var(--color-lx-elevated)' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: done ? 'var(--color-lx-success)' : 'var(--color-lx-accent-gold)' }} />
      </div>
    </section>
  );
}

// ─── Main HomeScreen ──────────────────────────────────────────────────────────

const RECOMMENDATION_ART: Record<BriefingKind, string> = {
  resume:           'home/recommendation-resume-quiz.webp',
  repeat_offenders: 'home/recommendation-repair-weak.webp',
  deadline_file:    'home/study-deadline.svg',
  fresh:            'home/recommendation-learn-new.webp',
};

function NextAction({ recommendation, onStart }: { recommendation: HomeRecommendation; onStart: () => void }) {
  const reduced = useLxReducedMotion();
  return (
    <motion.section className="lx-next-action" aria-labelledby="lx-next-action-title" {...riseIn(reduced, staggerDelay(1))}>
      <div className="lx-next-action-topline"><span>Recommended next</span><span><Clock3 size={14} aria-hidden /> About {recommendation.durationMinutes} min</span></div>
      <div className="lx-next-action-heading">
        <LexiArtwork
          path={RECOMMENDATION_ART[recommendation.kind]}
          alt={`${recommendation.title} illustration`}
          width={64}
          height={64}
          loading="eager"
          style={{ borderRadius: 10, flexShrink: 0 }}
        />
        <h2 id="lx-next-action-title">{recommendation.title}</h2>
      </div>
      <p>{recommendation.reason}</p>
      <button type="button" className="lx-press lx-press-lg" onClick={onStart}>
        {recommendation.action}<ArrowRight size={18} aria-hidden />
      </button>
    </motion.section>
  );
}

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
        gap:          '1.5rem',
      }}
      className="max-w-[660px] md:max-w-none lg:max-w-[720px] md:px-8 md:pt-10"
    >
      {/* ── Header: name (opens Profile) and total points ──── */}
      <motion.div
        {...riseIn(reduced)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
      >
        <button
          type="button"
          className="lx-press"
          onClick={() => { fb.play('tap'); navigate('/vocab/profile'); }}
          aria-label="Open profile"
          style={{
            display: 'flex', alignItems: 'center', gap: 10, minHeight: 44,
            background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', minWidth: 0,
          }}
        >
          <h1 style={{
            fontFamily: "var(--font-lexi-word), Georgia, serif",
            fontSize: lxFs('var(--lx-fs-display)'), lineHeight: 1, fontWeight: 700, fontStyle: 'italic',
            color: 'var(--color-lx-text-primary)', letterSpacing: '-0.01em', margin: 0,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {firstName}
          </h1>
          <span style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: '50%',
            background: 'var(--color-lx-elevated)', border: '1px solid var(--color-lx-border)',
            color: 'var(--color-lx-text-muted)', flexShrink: 0,
          }}>
            <LexiIcon path="navigation/profile.svg" size={20} />
          </span>
        </button>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, flexShrink: 0 }} aria-label={`${data.totalPoints} total points`}>
          <span style={{
            fontFamily: "var(--font-lexi-word), Georgia, serif", fontSize: lxFs('var(--lx-fs-heading)'),
            lineHeight: 1, fontWeight: 700, color: 'var(--color-lx-accent-gold)',
          }}>
            <AnimatedNumber value={data.totalPoints} />
          </span>
          <span style={{ fontFamily: "var(--font-lexi-ui), system-ui, sans-serif", fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)' }}>
            pts
          </span>
        </div>
      </motion.div>

      {/* ── The one primary action ─────────────────────────── */}
      <NextAction recommendation={data.recommendation} onStart={() => {
        fb.play('tap');
        trackRetention(RETENTION_EVENTS.recommendationStarted, { kind: data.recommendation.kind, href: data.recommendation.href });
        navigate(data.recommendation.href);
      }} />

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

      {deadlinePassed && <DeadlineBanner />}

      {/* ── Streak and due words ───────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
        <StatCol
          label="Streak"
          value={data.streakDays}
          unit="days"
          color={data.streakDays > 0 ? 'var(--color-lx-accent-gold)' : undefined}
          iconPath={data.streakDays > 0 ? 'home/streak-ember.svg' : undefined}
          streak
        />
        <div style={{ width: 1, height: 40, background: 'var(--color-lx-border)', margin: '0 0.75rem', flexShrink: 0 }} />
        <StatCol
          label="Due"
          value={data.dueWordsCount}
          unit="words"
          color={data.dueWordsCount > 0 ? 'var(--color-lx-accent-gold)' : 'var(--color-lx-success)'}
          iconPath={data.dueWordsCount > 0 ? 'home/due-review-mark.svg' : undefined}
          pulse={data.dueWordsCount > 0}
          onClick={data.dueWordsCount > 0 ? () => router.push('/vocab/review') : undefined}
        />
      </div>

      {/* ── Goal and mastery: one card ─────────────────────── */}
      <motion.div
        {...riseIn(reduced, staggerDelay(2))}
        style={{
          padding: '1.25rem', background: 'var(--color-lx-surface)',
          border: '1px solid var(--color-lx-border)', borderRadius: 14,
          display: 'flex', flexDirection: 'column', gap: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ flexShrink: 0 }}>
            <ProgressRing percentage={data.goalProgress} size={96} strokeWidth={7} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-secondary)', margin: 0 }}>
              Today&rsquo;s goal
            </p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
              <span style={{ fontFamily: "var(--font-lexi-word), Georgia, serif", fontSize: lxFs('var(--lx-fs-figure)'), fontWeight: 700, lineHeight: 1, color: 'var(--color-lx-text-primary)' }}>
                {data.dailyTarget}
              </span>
              <span style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-secondary)' }}>words</span>
            </div>
            <p style={{ fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-caption)'), color: data.goalProgress >= 100 ? 'var(--color-lx-success)' : 'var(--color-lx-text-muted)', margin: '6px 0 0' }}>
              {data.goalProgress === 0
                ? 'Nothing reviewed yet today'
                : data.goalProgress >= 100
                  ? 'Goal complete'
                  : `${data.goalProgress}% complete`}
            </p>
          </div>
        </div>
        <div style={{ height: 1, background: 'var(--color-lx-border)' }} />
        <MasteryBar breakdown={data.masteryBreakdown} hasPaidAccess={data.hasPaidAccess} />
      </motion.div>

      <WeeklyLine count={data.weeklyRecallCount} target={data.weeklyRecallTarget} />

      {/* ── Free plan: one quiet line at the foot ─────────── */}
      {!data.hasPaidAccess && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}>
          <p style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0, fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-caption)'), color: 'var(--color-lx-text-muted)' }}>
            <Lock size={13} aria-hidden style={{ flexShrink: 0 }} />
            Free plan: 20 cards + 2 quizzes a day
          </p>
          <button
            type="button"
            className="lx-press"
            onClick={() => { fb.play('tap'); navigate('/lexicore/upgrade'); }}
            style={{
              minHeight: 44, padding: '0 4px', background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: UI_FONT, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600,
              color: 'var(--color-lx-accent-gold)', flexShrink: 0, whiteSpace: 'nowrap',
            }}
          >
            Unlock
          </button>
        </div>
      )}

      {/* ── First-entry welcome, right after onboarding finishes ── */}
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
        onClick={e => e.stopPropagation()}
        className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl px-6 py-8 text-center"
        style={{ background: 'var(--color-lx-elevated)', border: '1px solid var(--color-lx-border)' }}
      >
        <LMark size={44} />
        <div className="flex flex-col gap-2">
          <h2
            style={{ fontFamily: "var(--font-lexi-word), Georgia, serif", fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700, color: 'var(--color-lx-text-primary)', margin: 0 }}
          >
            Welcome in, {firstName}.
          </h2>
          <p style={{ fontFamily: "var(--font-lexi-ui), system-ui, sans-serif", fontSize: lxFs('var(--lx-fs-body)'), lineHeight: 1.6, color: 'var(--color-lx-text-muted)', margin: 0 }}>
            Everything you just set up is ready. This is where the list lives now.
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
