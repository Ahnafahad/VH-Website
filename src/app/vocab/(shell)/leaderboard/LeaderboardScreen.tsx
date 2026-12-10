'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { tablistKeyDown } from '@/hooks/useTablistKeys';
import { motion, useInView } from 'framer-motion';
import type { LeaderboardData, LeaderEntry, AllTimeEntry, HallEntry } from '@/lib/vocab/leaderboard-data';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import PublicProfileSheet from '@/components/vocab/PublicProfileSheet';
import { LexiIcon, LexiRender } from '@/components/vocab/LexiAsset';
import { lxFs } from '@/lib/vocab/ui';
import { SubHeader } from '../profile/me-ui';
import { T, SPRING, staggerDelay, riseIn, cardEnter, useLxReducedMotion } from '@/lib/vocab/motion';

// ─── Medal colours ────────────────────────────────────────────────────────────

const fmtPts = (n: number) => n >= 1_000_000
  ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  : n.toLocaleString();

const MEDAL = {
  1: { ring: 'var(--color-lx-accent-gold)',   label: 'GOLD'   },
  2: { ring: 'var(--color-lx-accent-silver)', label: 'SILVER' },
  3: { ring: 'var(--color-lx-accent-bronze)', label: 'BRONZE' },
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

// ─── Row ────────────────────────────────────────────────────────────

interface RowProps {
  rank:       number;
  name:       string;
  points:     number;
  isMe:       boolean;
  delay:      number;
  rowRef?:    React.Ref<HTMLButtonElement>;
  onSelect?:  () => void;
  prevRank?:  number | null;
}

function Row({ rank, name, points, isMe, delay, rowRef, onSelect, prevRank }: RowProps) {
  // rank movement indicator
  const moved = prevRank != null && prevRank !== rank;
  const movedUp = moved && prevRank > rank;
  return (
    <motion.button
      ref={rowRef}
      type="button"
      onClick={onSelect}
      aria-label={`View ${name}'s distinctions`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ ...T.quick, delay }}
      className="lx-press lx-press-lg flex items-center gap-3 px-3 py-3"
      style={{
        background:  isMe ? 'var(--color-lx-elevated)' : 'transparent',
        borderBottom: '1px solid var(--color-lx-border)',
        minHeight:  56,
        width:      '100%',
        textAlign:  'left',
        cursor:     'pointer',
        font:       'inherit',
      }}
    >
      <span
        className="w-7 shrink-0 text-center text-sm font-semibold tabular-nums"
        style={{
          color:      MEDAL[rank as 1 | 2 | 3]?.ring ?? 'var(--color-lx-text-muted)',
          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
        }}
      >
        {rank}
      </span>

      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
        style={{
          background:  'var(--color-lx-elevated)',
          color:       isMe ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-secondary)',
          fontFamily:  "var(--font-lexi-word), Georgia, serif",
          fontSize:    lxFs('var(--lx-fs-body)'),
          fontStyle:   'italic',
        }}
      >
        {initials(name)}
      </div>

      <p
        className="min-w-0 flex-1 truncate text-sm font-medium"
        style={{
          color:      'var(--color-lx-text-primary)',
          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
        }}
      >
        {name}{isMe ? ' · you' : ''}
      </p>

      {/* Rank movement indicator */}
      {moved && (
        <LexiIcon
          path={movedUp ? 'leaderboard/rank-up.svg' : 'leaderboard/rank-down.svg'}
          size={16}
          color={movedUp ? 'var(--color-lx-success)' : 'var(--color-lx-danger)'}
        />
      )}

      <span
        className="shrink-0 tabular-nums text-sm font-semibold"
        style={{
          color:      'var(--color-lx-text-secondary)',
          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
        }}
      >
        {fmtPts(points)}
      </span>
    </motion.button>
  );
}

// ─── Hall of Fame session group ───────────────────────────────────────────────

interface SessionGroupProps {
  label:   string;
  entries: HallEntry[];
}

const HALL_COLORS: Record<number, string> = {
  1: 'var(--color-lx-accent-gold)',
  2: 'var(--color-lx-accent-silver)',
  3: 'var(--color-lx-accent-bronze)',
};

function SessionGroup({ label, entries }: SessionGroupProps) {
  const ref    = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -60px 0px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, transform: 'translateY(8px)' }}
      animate={inView ? { opacity: 1, transform: 'translateY(0px)' } : { opacity: 0, transform: 'translateY(8px)' }}
      transition={T.quick}
      className="flex flex-col gap-2 rounded-2xl p-4"
      style={{
        background: 'var(--color-lx-surface)',
        border:     '1px solid var(--color-lx-border)',
      }}
    >
      {/* Session label */}
      <div className="mb-1 flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path
            d="M7 1L8.8 5H13L9.6 7.8L10.9 12L7 9.4L3.1 12L4.4 7.8L1 5H5.2L7 1Z"
            fill="var(--color-lx-accent-gold)"
          />
        </svg>
        <span
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
        >
          {label}
        </span>
      </div>

      {entries.map((e, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5"
          style={{ background: 'var(--color-lx-elevated)' }}
        >
          <span
            className="shrink-0 text-sm font-bold"
            style={{
              color:      HALL_COLORS[e.rank] ?? 'var(--color-lx-text-muted)',
              fontFamily: "var(--font-lexi-word), Georgia, serif",
              fontSize:   lxFs('var(--lx-fs-title)'),
              fontStyle:  'italic',
              minWidth:   18,
            }}
          >
            {e.rank === 1 ? 'I' : e.rank === 2 ? 'II' : 'III'}
          </span>
          <p
            className="min-w-0 flex-1 truncate font-medium"
            style={{ color: 'var(--color-lx-text-primary)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif", fontSize: lxFs('var(--lx-fs-body)') }}
          >
            {e.displayName}
          </p>
          <span
            className="shrink-0 tabular-nums text-sm font-semibold"
            style={{ color: HALL_COLORS[e.rank] ?? 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
          >
            {fmtPts(e.points)} <span style={{ color: 'var(--color-lx-text-muted)', fontWeight: 400 }}>pts</span>
          </span>
        </div>
      ))}
    </motion.div>
  );
}

// ─── Tab types ────────────────────────────────────────────────────────────────

type Tab = 'weekly' | 'alltime' | 'hall';

const TABS: { id: Tab; label: string }[] = [
  { id: 'weekly',  label: 'This Week' },
  { id: 'alltime', label: 'All-Time' },
  { id: 'hall',    label: 'Hall of Fame' },
];

// ─── Leaderboard list ─────────────────────────────────────────────────────────

interface ListProps {
  entries:    (LeaderEntry | AllTimeEntry)[];
  getPoints:  (e: LeaderEntry | AllTimeEntry) => number;
  myRowRef:   React.RefObject<HTMLButtonElement | null>;
  onSelect?:  (userId: number) => void;
}

function LeaderList({ entries, getPoints, myRowRef, onSelect }: ListProps) {
    return (
    <div className="flex flex-col gap-4">
      {/* Ranks: one divided list */}
      <div className="flex flex-col">
        {entries.map((e, i) => (
          <Row
            key={e.userId}
            rank={e.rank}
            name={e.displayName}
            points={getPoints(e)}
            isMe={e.isMe}
            delay={staggerDelay(i)}
            rowRef={e.isMe ? myRowRef : undefined}
            onSelect={onSelect ? () => onSelect(e.userId) : undefined}
          />
        ))}
      </div>

      {entries.length === 0 && (
        <p
          className="py-12 text-center text-sm"
          style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
        >
          No rankings yet.
        </p>
      )}
    </div>
  );
}

// ─── My rank banner ───────────────────────────────────────────────────────────

interface MyBannerProps {
  rank:   number | null;
  points: number;
  label:  string;
}

function MyBanner({ rank, points, label }: MyBannerProps) {
  const reduced = useLxReducedMotion();
  if (!rank && points === 0) return null;
  return (
    <motion.div
      {...riseIn(reduced)}
      className="flex items-center justify-between rounded-xl px-4 py-3"
      style={{
        background: 'var(--color-lx-elevated)',
        border:     '1px solid var(--color-lx-border)',
      }}
    >
      <div>
        <p
          className="text-xs"
          style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
        >
          Your rank · {label}
        </p>
        <p
          style={{
            fontFamily: "var(--font-lexi-word), Georgia, serif",
            fontSize:   lxFs('var(--lx-fs-heading)'),
            fontWeight: 700,
            color:      'var(--color-lx-text-primary)',
            lineHeight: 1.1,
          }}
        >
          {rank ? `#${rank}` : '—'}
        </p>
      </div>
      <div className="text-right">
        <p
          className="text-xs"
          style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
        >
          Points
        </p>
        <p
          className="tabular-nums"
          style={{
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:   lxFs('var(--lx-fs-body)'),
            fontWeight: 700,
            color:      'var(--color-lx-text-primary)',
          }}
        >
          {points.toLocaleString()}
        </p>
      </div>
    </motion.div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function LeaderboardScreen({ data }: { data: LeaderboardData }) {
  const [tab, setTab]     = useState<Tab>('weekly');
  const fb                = useVocabFeedback();
  const reduced           = useLxReducedMotion();
  const myWeeklyRef  = useRef<HTMLButtonElement | null>(null);
  const myAllTimeRef = useRef<HTMLButtonElement | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const handleSelect = (userId: number) => { fb.play('tap'); setSelectedUserId(userId); };

  // Auto-scroll logged-in user into view
  useEffect(() => {
    const el = tab === 'weekly' ? myWeeklyRef.current : myAllTimeRef.current;
    if (el) {
      setTimeout(() => el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }), 350);
    }
  }, [tab, reduced]);

  // Group Hall of Fame by sessionLabel
  const hallGroups = useMemo(() => {
    const map = new Map<string, HallEntry[]>();
    for (const e of data.hall) {
      const group = map.get(e.sessionLabel) ?? [];
      group.push(e);
      map.set(e.sessionLabel, group);
    }
    return Array.from(map.entries()).map(([label, entries]) => ({ label, entries }));
  }, [data.hall]);

  const activeRank   = tab === 'weekly' ? data.myWeeklyRank   : tab === 'alltime' ? data.myAllTimeRank   : null;
  const activePoints = tab === 'weekly' ? data.myWeeklyPoints : tab === 'alltime' ? data.myAllTimePoints : 0;
  const activeLabel  = tab === 'weekly' ? 'This Week' : 'All-Time';

  return (
    <div className="relative flex flex-col pb-16 pt-6 md:pt-10 md:max-w-2xl md:mx-auto md:w-full">

      <div className="px-5 md:px-8">
        <SubHeader title="Leaderboard" />
      </div>

      {/* Tabs */}
      <div className="relative px-5 mb-4 md:px-8">
        <div
          role="tablist"
          aria-label="Leaderboard views"
          onKeyDown={tablistKeyDown}
          className="flex gap-0 rounded-xl p-1 md:max-w-sm"
          style={{ background: 'var(--color-lx-elevated)' }}
        >
          {TABS.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              tabIndex={tab === t.id ? 0 : -1}
              aria-controls={`lx-tabpanel-${t.id}`}
              id={`lx-tab-${t.id}`}
              onClick={() => { if (tab !== t.id) { fb.play('tap'); setTab(t.id); } }}
              className="lx-press relative flex-1 text-xs font-semibold"
              style={{
                fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                color: tab === t.id ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-muted)',
                minHeight: 44,
                paddingTop: '0.625rem',
                paddingBottom: '0.625rem',
              }}
            >
              {tab === t.id && (
                <motion.div
                  layoutId="lx-tab-pill"
                  className="absolute inset-0 rounded-lg"
                  style={{ background: 'var(--color-lx-surface)' }}
                  transition={SPRING.press}
                />
              )}
              <span className="relative z-10 flex items-center justify-center gap-1.5 whitespace-nowrap">
                {t.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* My rank banner: only when your own row is not in the visible list */}
      {tab !== 'hall' && !(activeRank && activeRank <= (tab === 'weekly' ? data.weekly.length : data.allTime.length)) && (
        <div className="px-5 mb-4 md:px-8 md:max-w-2xl md:w-full">
          <MyBanner
            rank={activeRank}
            points={activePoints}
            label={activeLabel}
          />
        </div>
      )}

      {/* Tab content */}
      <motion.div
          key={tab}
          role="tabpanel"
          id={`lx-tabpanel-${tab}`}
          aria-labelledby={`lx-tab-${tab}`}
          {...cardEnter(reduced, tab === 'weekly' ? -1 : 1)}
          className="px-5 md:px-8 md:max-w-2xl md:w-full"
        >

          {tab === 'weekly' && (
            <LeaderList
              entries={data.weekly}
              getPoints={e => (e as LeaderEntry).weeklyPoints}
              myRowRef={myWeeklyRef}
              onSelect={handleSelect}
            />
          )}

          {tab === 'alltime' && (
            <LeaderList
              entries={data.allTime}
              getPoints={e => (e as AllTimeEntry).totalPoints}
              myRowRef={myAllTimeRef}
              onSelect={handleSelect}
            />
          )}

          {tab === 'hall' && (
            <div className="flex flex-col gap-4">
              {hallGroups.length === 0 ? (
                /* ── Hall of Fame empty state ─────────────────────────── */
                <div className="flex flex-col items-center gap-5 py-14 text-center">
                  {/* TODO: drop-in illustration hook */}

                  <div aria-hidden>
                    <LexiRender name="podium/hall-of-fame-plaque" size={200} width={150} height={150} />
                  </div>

                  {/* Title */}
                  <h2
                    style={{
                      fontFamily: "var(--font-lexi-word), Georgia, serif",
                      fontSize: lxFs('var(--lx-fs-heading)'),
                      fontWeight: 700,
                      fontStyle: 'italic',
                      color: 'var(--color-lx-text-primary)',
                      lineHeight: 1.15,
                    }}
                  >
                    No champions yet.
                  </h2>

                  {/* Subtitle */}
                  <p
                    className="text-sm"
                    style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif", maxWidth: 220 }}
                  >
                    Finish a full week to appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div aria-hidden className="flex justify-center">
                    <LexiRender name="podium/hall-of-fame-plaque" size={200} width={120} height={120} />
                  </div>
                  {hallGroups.map(g => (
                    <SessionGroup key={g.label} label={g.label} entries={g.entries} />
                  ))}
                </>
              )}
            </div>
          )}

        </motion.div>

      <PublicProfileSheet userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </div>
  );
}
