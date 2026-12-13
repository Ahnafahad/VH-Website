'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Video, Clock, ExternalLink, CalendarClock, Loader2 } from 'lucide-react';
import type { DashboardNextClass } from '@/lib/lms/dashboard-data';
import { formatDhaka } from '@/lib/lms/time';
import { JOIN_WINDOW_EARLY_MINUTES, JOIN_WINDOW_LATE_MINUTES } from '@/lib/lms/constants';
import { trackFeature } from '@/lib/analytics/tracker';
import { ACCENT, ACCENT_40, ACCENT_HOVER, DANGER, INK, INK_40, INK_64, OK, PAGE_BG, RULE_16, SURFACE } from '@/components/lms/tokens';

interface Props {
  nextClass: DashboardNextClass | null;
  serverJoinOpen: boolean;
}

function getCountdown(ms: number): { d: number; h: number; m: number; s: number } {
  if (ms <= 0) return { d: 0, h: 0, m: 0, s: 0 };
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return { d, h, m, s };
}

function isJoinOpenClient(scheduledAt: number, durationMinutes: number): boolean {
  const now = Date.now();
  const windowStart = scheduledAt - JOIN_WINDOW_EARLY_MINUTES * 60_000;
  const windowEnd = scheduledAt + (durationMinutes + JOIN_WINDOW_LATE_MINUTES) * 60_000;
  return now >= windowStart && now <= windowEnd;
}

const digitVariants = {
  initial: { y: -8, opacity: 0 },
  animate: {
    y: 0,
    opacity: 1,
    transition: { type: 'spring' as const, stiffness: 400, damping: 30 },
  },
};

const digitVariantsReduced = {
  initial: { y: 0, opacity: 1 },
  animate: { y: 0, opacity: 1 },
};

function CountdownUnit({
  value,
  label,
  prefersReduced,
}: {
  value: number;
  label: string;
  prefersReduced: boolean | null;
}) {
  const prev = useRef(value);
  const changed = prev.current !== value;
  useEffect(() => {
    prev.current = value;
  }, [value]);

  const variants = prefersReduced ? digitVariantsReduced : digitVariants;

  return (
    <div className="flex flex-col items-center min-w-[3rem]">
      <motion.span
        key={value}
        variants={variants}
        initial={changed && !prefersReduced ? 'initial' : 'animate'}
        animate="animate"
        className="text-4xl sm:text-5xl leading-none"
        style={{
          fontFamily: 'var(--font-math-mono)',
          fontVariantNumeric: 'tabular-nums',
          color: INK,
        }}
      >
        {String(value).padStart(2, '0')}
      </motion.span>
      <span
        className="text-xs mt-1 lowercase"
        style={{ color: INK_40 }}
      >
        {label}
      </span>
    </div>
  );
}

export default function NextClassTile({ nextClass, serverJoinOpen }: Props) {
  const prefersReduced = useReducedMotion();
  const [joinOpen, setJoinOpen] = useState(serverJoinOpen);
  // Starts null rather than computing Date.now() here: that initializer would
  // run once during SSR (server's "now") and again during client hydration
  // (a moment later), so the seconds value would almost always differ from
  // the server-rendered HTML — a guaranteed hydration text mismatch. Instead
  // both the server and the client's first paint show the same placeholder
  // (all zeros, hidden below), and the real countdown appears a tick after
  // mount via the effect below — a normal post-hydration update, not a
  // mismatch.
  const [countdown, setCountdown] = useState<{ d: number; h: number; m: number; s: number } | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  // Not an error — the join still succeeds and the meet link still opens.
  // Set when the student is at the 8-online-attendance cap (spec §9): they
  // attend as normal, but this join wasn't recorded as attendance.
  const [attendanceNotice, setAttendanceNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!nextClass) { setCountdown(null); return; }
    const tick = () => {
      const msLeft = nextClass.scheduledAt - Date.now();
      setCountdown(getCountdown(msLeft));
      setJoinOpen(isJoinOpenClient(nextClass.scheduledAt, nextClass.durationMinutes));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextClass]);

  const handleJoin = useCallback(async () => {
    if (!nextClass || joining) return;
    setJoining(true);
    setJoinError(null);
    setAttendanceNotice(null);

    try {
      const res = await fetch(`/api/lms/classes/${nextClass.id}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const code = (data as { code?: string }).code;
        if (code === 'JOIN_CLOSED') {
          setJoinError('Joining is closed right now. It opens 15 min before class.');
        } else if (code === 'NO_LINK') {
          setJoinError('No Meet link available yet. Check back soon.');
        } else {
          setJoinError((data as { error?: string }).error ?? 'Could not join. Try again.');
        }
        trackFeature('class_join_failed', 'lms', { classSessionId: nextClass.id, code: code ?? 'UNKNOWN' });
        return;
      }

      const { meetLink, attendanceRecorded } = (await res.json()) as { meetLink: string; attendanceRecorded: boolean };
      trackFeature('class_joined', 'lms', { classSessionId: nextClass.id });
      if (!attendanceRecorded) {
        setAttendanceNotice("You've reached the 8-online-class limit for this course, so this session won't count toward attendance — but go ahead and join.");
      }
      window.open(meetLink, '_blank', 'noopener,noreferrer');
    } catch {
      setJoinError('No connection. Check your internet and try again.');
      trackFeature('class_join_failed', 'lms', { classSessionId: nextClass.id, code: 'NETWORK' });
    } finally {
      setJoining(false);
    }
  }, [nextClass, joining]);

  if (!nextClass) {
    return (
      <div className="flex flex-col items-start gap-2 py-4">
        <CalendarClock
          className="w-6 h-6"
          style={{ color: INK_40 }}
          strokeWidth={1.25}
        />
        <p className="text-base" style={{ color: INK_64 }}>
          No upcoming class scheduled.
        </p>
      </div>
    );
  }

  // Briefly null on first paint (see the state initializer above) — render
  // zeros rather than bailing to the empty state, so both server and client
  // agree on this first frame before the real countdown lands a tick later.
  const displayCountdown = countdown ?? { d: 0, h: 0, m: 0, s: 0 };
  const scheduledDate = new Date(nextClass.scheduledAt);

  return (
    <div
      className="rounded-xl p-6 flex flex-col gap-5"
      style={{
        backgroundColor: SURFACE,
        border: `1px solid ${RULE_16}`,
      }}
    >
      {/* Screen-reader announcement: region is always mounted, text appears when the class goes live */}
      <p role="status" className="sr-only">
        {joinOpen ? `${nextClass.title} is live now. Join Class is available.` : ''}
      </p>

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Subject label */}
          <span
            className="text-xs lowercase mb-1 block"
            style={{ color: ACCENT }}
          >
            {nextClass.subject}
          </span>
          <h2
            className="font-heading font-medium text-2xl leading-tight [overflow-wrap:anywhere]"
            style={{ color: INK, letterSpacing: '-0.01em' }}
          >
            {nextClass.title}
          </h2>
          {!joinOpen && (
            <p
              className="text-sm mt-1"
              style={{
                fontFamily: 'var(--font-math-mono)',
                fontVariantNumeric: 'tabular-nums',
                color: INK_64,
              }}
            >
              {formatDhaka(scheduledDate, 'datetime')}
            </p>
          )}
        </div>

        {/* Live indicator */}
        {joinOpen && (
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <motion.span
              animate={prefersReduced ? {} : { opacity: [1, 0.4, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: OK }}
            />
            <span className="text-sm" style={{ color: OK }}>
              Live now
            </span>
          </div>
        )}
      </div>

      {/* Countdown */}
      <div
        role="timer"
        aria-label={`Starts in ${displayCountdown.d} days, ${displayCountdown.h} hours, ${displayCountdown.m} minutes`}
        className="flex items-center gap-2 sm:gap-3"
      >
        <CountdownUnit value={displayCountdown.d} label="days" prefersReduced={prefersReduced} />
        <span
          className="text-3xl -mt-4"
          style={{ color: ACCENT_40 }}
        >
          :
        </span>
        <CountdownUnit value={displayCountdown.h} label="hrs" prefersReduced={prefersReduced} />
        <span
          className="text-3xl -mt-4"
          style={{ color: ACCENT_40 }}
        >
          :
        </span>
        <CountdownUnit value={displayCountdown.m} label="min" prefersReduced={prefersReduced} />
        <span
          className="text-3xl -mt-4"
          style={{ color: ACCENT_40 }}
        >
          :
        </span>
        <CountdownUnit value={displayCountdown.s} label="sec" prefersReduced={prefersReduced} />
      </div>

      {/* Join button — the ONE gold filled CTA */}
      {joinOpen ? (
        <div>
          <motion.button
            onClick={handleJoin}
            disabled={joining}
            whileTap={prefersReduced || joining ? {} : { scale: 0.97 }}
            transition={{ type: 'spring' as const, stiffness: 400, damping: 28 }}
            className="flex items-center justify-center gap-2 w-full font-medium rounded-md transition-opacity disabled:opacity-70 disabled:cursor-not-allowed"
            style={{
              minHeight: '44px',
              backgroundColor: ACCENT,
              color: PAGE_BG,
              padding: '0 1.5rem',
            }}
            onMouseEnter={(e) => { if (!joining) (e.currentTarget as HTMLElement).style.backgroundColor = ACCENT_HOVER; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = ACCENT; }}
          >
            {joining ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
            ) : (
              <Video className="w-4 h-4" strokeWidth={2} />
            )}
            {joining ? 'Joining…' : 'Join Class'}
            {!joining && <ExternalLink className="w-3.5 h-3.5 opacity-60" strokeWidth={2} />}
          </motion.button>
          {joinError && (
            <p
              className="mt-2 text-xs text-center leading-snug"
              style={{ color: DANGER }}
            >
              {joinError}
            </p>
          )}
          {attendanceNotice && (
            <p
              className="mt-2 text-xs text-center leading-snug"
              style={{ color: ACCENT }}
            >
              {attendanceNotice}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2" style={{ color: INK_40 }}>
          <Clock className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
          <span className="text-sm">
            Opens {JOIN_WINDOW_EARLY_MINUTES} min before class
          </span>
        </div>
      )}
    </div>
  );
}
