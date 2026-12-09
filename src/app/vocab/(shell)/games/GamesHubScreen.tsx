'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Flame, Scale } from 'lucide-react';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import AnimatedNumber from '@/components/vocab/AnimatedNumber';
import { LexiArtwork, LexiRender } from '@/components/vocab/LexiAsset';
import type { GameStateResponse } from '@/lib/vocab/game/types';
import type { ChargeSummaryResponse } from '@/lib/vocab/word-charge/types';
import type { LastWordSummaryResponse } from '@/app/api/vocab/games/last-word/summary/route';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, staggerDelay, useLxReducedMotion } from '@/lib/vocab/motion';

const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";
const SERIF = "var(--font-lexi-word), Georgia, serif";

type ArchiveEntry = {
  date:        string;
  played:      boolean;
  status?:     string;
  totalEarned?: number;
  isToday:     boolean;
};

// ─── Date helpers ─────────────────────────────────────────────────────────────

function formatRowDate(dateStr: string): { day: string; weekday: string } {
  // Parse as a local calendar date, not UTC-shifted.
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    day:     dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
  };
}

// ─── Hero card ────────────────────────────────────────────────────────────────

function HeroSkeleton() {
  return (
    <div style={{
      height: 208, borderRadius: 18,
      background: 'var(--color-lx-surface)',
      border: '1px solid var(--color-lx-border)',
      overflow: 'hidden', position: 'relative',
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(90deg, transparent 20%, rgba(255,255,255,0.04) 50%, transparent 80%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.8s ease infinite',
      }} />
    </div>
  );
}

function WordHuntHero({ state, onPlay }: { state: GameStateResponse; onPlay: () => void }) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();

  const status = state.session?.status ?? null;
  const attemptsUsed = state.session?.guessCount ?? 0;
  const pointsEarned = (state.session?.wordPoints ?? 0) + (state.session?.sentencePoints ?? 0);

  const label =
    status === 'won'  ? 'Solved' :
    status === 'lost' ? 'Round over' :
    status === 'in_progress' ? `Attempt ${attemptsUsed} of 6` :
    'Not started';

  const cta =
    status === 'won' || status === 'lost' ? 'Review round' :
    status === 'in_progress'              ? 'Continue' :
    'Play today’s round';

  const badgeColor =
    status === 'won'  ? 'var(--color-lx-success)' :
    status === 'lost' ? 'var(--color-lx-text-muted)' :
    status === 'in_progress' ? 'var(--color-lx-accent-gold)' :
    'var(--color-lx-text-secondary)';

  return (
    <motion.div
      {...riseIn(reduced, staggerDelay(1))}
      style={{
        padding: '1.375rem 1.5rem 1.5rem',
        background: 'var(--color-lx-surface)',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 18,
        position: 'relative', overflow: 'hidden',
      }}
    >

      <LexiRender
        name="cover/word-hunt"
        size={180}
        width={112}
        height={112}
        style={{ position: 'absolute', right: 8, top: 48, opacity: 0.92, zIndex: 0 }}
      />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              width: 34, height: 34, borderRadius: 10, flexShrink: 0,
              background: 'var(--color-lx-elevated)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-lx-text-secondary)',
            }}>
              <LexiArtwork path="games/word-hunt/insignia.svg" width={28} height={28} />
            </span>
            <span style={{
              fontFamily: SANS, fontSize: lxFs('0.6rem'), fontWeight: 600,
              letterSpacing: '0.16em', textTransform: 'uppercase',
              color: 'var(--color-lx-text-muted)',
            }}>
              Daily Challenge
            </span>
          </div>

          <span style={{
            fontFamily: SANS, fontSize: lxFs('0.62rem'), fontWeight: 700,
            letterSpacing: '0.04em',
            color: badgeColor,
            background: `color-mix(in srgb, ${badgeColor} 14%, transparent)`,
            border: `1px solid color-mix(in srgb, ${badgeColor} 32%, transparent)`,
            borderRadius: 20, padding: '0.3rem 0.7rem',
            whiteSpace: 'nowrap',
          }}>
            {label}
          </span>
        </div>

        <h2 style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
          fontSize: lxFs('1.9rem'), lineHeight: 1.1, color: 'var(--color-lx-text-primary)',
          marginTop: '0.75rem', maxWidth: 'calc(100% - 104px)',
        }}>
          Word Hunt
        </h2>

        <p style={{
          fontFamily: SANS, fontSize: lxFs('0.78rem'), color: 'var(--color-lx-text-secondary)',
          marginTop: '0.375rem', lineHeight: 1.5, maxWidth: 'calc(100% - 104px)',
        }}>
          {state.topic} · {state.wordType} · {state.letterCount} letters
        </p>

        {(status === 'won' || status === 'lost') && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, marginTop: '0.75rem',
          }}>
            <Sparkles size={13} color="var(--color-lx-accent-gold)" />
            <span style={{ fontFamily: SANS, fontSize: lxFs('0.8rem'), fontWeight: 600, color: 'var(--color-lx-accent-gold)' }}>
              <AnimatedNumber value={pointsEarned} /> points earned
            </span>
          </div>
        )}

        <button
          className="lx-press lx-press-lg"
          onClick={() => { fb.play('tap'); onPlay(); }}
          style={{
            marginTop: '1.125rem', width: '100%', minHeight: '3.25rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            background: 'var(--color-lx-accent-red)', color: 'var(--color-lx-on-accent)',
            border: 'none', borderRadius: '0.875rem',
            fontFamily: SANS, fontSize: lxFs('0.9rem'), fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          {cta}
          <svg width="15" height="15" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 7H11M11 7L7.5 3.5M11 7L7.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}

// ─── Last Word card (first game in the hub) ───────────────────────────────────

function LastWordCard({ summary, onPlay }: { summary: LastWordSummaryResponse | null; onPlay: () => void }) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();
  const started = !!summary && summary.sessions > 0;

  return (
    <motion.div
      {...riseIn(reduced, staggerDelay(0))}
      style={{
        padding: '1.375rem 1.5rem 1.5rem',
        background: 'var(--color-lx-surface)',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 18,
        position: 'relative', overflow: 'hidden',
      }}
    >
      <div aria-hidden style={{
        position: 'absolute', top: '-45%', right: '-10%', width: '55%', height: '190%',
        background: 'radial-gradient(ellipse, rgba(244,168,40,0.10) 0%, transparent 60%)',
        pointerEvents: 'none',
      }} />

      <LexiRender
        name="cover/last-word"
        size={180}
        width={104}
        height={104}
        loading="eager"
        style={{ position: 'absolute', right: 10, top: 48, opacity: 0.92, zIndex: 0 }}
      />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              width: 34, height: 34, borderRadius: 10, flexShrink: 0,
              background: 'rgba(244,168,40,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-lx-accent-gold)',
            }}>
              <Scale size={18} aria-hidden />
            </span>
            <span style={{
              fontFamily: SANS, fontSize: lxFs('0.6rem'), fontWeight: 600,
              letterSpacing: '0.16em', textTransform: 'uppercase',
              color: 'var(--color-lx-text-muted)',
            }}>
              Meaning in context
            </span>
          </div>

          {summary && summary.due > 0 && (
            <span style={{
              fontFamily: SANS, fontSize: lxFs('0.62rem'), fontWeight: 700, letterSpacing: '0.04em',
              color: 'var(--color-lx-accent-gold)',
              background: 'rgba(244,168,40,0.12)',
              border: '1px solid rgba(244,168,40,0.28)',
              borderRadius: 20, padding: '0.3rem 0.7rem', whiteSpace: 'nowrap',
            }}>
              {summary.due} review{summary.due !== 1 ? 's' : ''} due
            </span>
          )}
        </div>

        <h2 style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
          fontSize: lxFs('1.9rem'), lineHeight: 1.1, color: 'var(--color-lx-text-primary)',
          marginTop: '0.75rem',
        }}>
          Last Word
        </h2>

        <p style={{
          fontFamily: SANS, fontSize: lxFs('0.78rem'), color: 'var(--color-lx-text-secondary)',
          marginTop: '0.375rem', lineHeight: 1.5,
        }}>
          Follow the context and pick the word that fits now. Every choice is judged and earns LexiCore points.
        </p>

        {started && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} color="var(--color-lx-accent-gold)" />
              <span style={{ fontFamily: SANS, fontSize: lxFs('0.8rem'), fontWeight: 600, color: 'var(--color-lx-accent-gold)' }}>
                {summary.practiced} of {summary.distinctions} distinctions practiced · {summary.reliable} reliable
              </span>
            </div>
            <span style={{ fontFamily: SANS, fontSize: lxFs('0.74rem'), color: 'var(--color-lx-text-secondary)', paddingLeft: 19 }}>
              <AnimatedNumber value={summary.pointsToday} /> of {summary.dailyCap} points earned today
            </span>
          </div>
        )}

        <button
          className="lx-press lx-press-lg"
          onClick={() => { fb.play('tap'); onPlay(); }}
          style={{
            marginTop: '1.125rem', width: '100%', minHeight: '3.25rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            background: 'transparent', color: 'var(--color-lx-text-primary)',
            border: '1px solid var(--color-lx-border)', borderRadius: '0.875rem',
            fontFamily: SANS, fontSize: lxFs('0.9rem'), fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          {started ? 'Continue' : 'Play'}
          <svg width="15" height="15" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 7H11M11 7L7.5 3.5M11 7L7.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}

// ─── Word Charge card ─────────────────────────────────────────────────────────

function WordChargeCard({
  summary,
  onPlay,
}: {
  summary: ChargeSummaryResponse | null;
  onPlay: () => void;
}) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();

  return (
    <motion.div
      {...riseIn(reduced, staggerDelay(2))}
      style={{
        padding: '1.25rem 1.5rem 1.5rem',
        background: 'var(--color-lx-surface)',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 18,
        position: 'relative', overflow: 'hidden',
      }}
    >
      {/* Split-charge motif: blue left / gold right subtle gradient duel */}
      <div aria-hidden style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(105deg, rgba(91,163,245,0.07) 0%, transparent 45%, rgba(244,168,40,0.07) 55%, transparent 100%)',
      }} />

      <LexiRender
        name="cover/word-charge"
        size={180}
        width={108}
        height={108}
        style={{ position: 'absolute', right: 10, top: 48, opacity: 0.92, zIndex: 0 }}
      />


      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Icon + eyebrow */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              width: 34, height: 34, borderRadius: 10, flexShrink: 0,
              background: 'rgba(244,168,40,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-lx-accent-gold)',
            }}>
              <LexiArtwork path="games/word-charge/insignia.svg" width={28} height={28} />
            </span>
            <span style={{
              fontFamily: SANS, fontSize: lxFs('0.6rem'), fontWeight: 600,
              letterSpacing: '0.16em', textTransform: 'uppercase',
              color: 'var(--color-lx-text-muted)',
            }}>
              Quick Play
            </span>
          </div>

          {/* Rounds played badge */}
          {summary && summary.roundsPlayed > 0 && (
            <span style={{
              fontFamily: SANS, fontSize: lxFs('0.62rem'), fontWeight: 700,
              letterSpacing: '0.04em',
              color: 'var(--color-lx-accent-gold)',
              background: 'rgba(244,168,40,0.12)',
              border: '1px solid rgba(244,168,40,0.28)',
              borderRadius: 20, padding: '0.3rem 0.7rem',
              whiteSpace: 'nowrap',
            }}>
              {summary.roundsPlayed} round{summary.roundsPlayed !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Title */}
        <h2 style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
          fontSize: lxFs('1.9rem'), lineHeight: 1.1, color: 'var(--color-lx-text-primary)',
          marginTop: '0.75rem', maxWidth: 'calc(100% - 104px)',
        }}>
          Word Charge
        </h2>

        <p style={{
          fontFamily: SANS, fontSize: lxFs('0.78rem'), color: 'var(--color-lx-text-secondary)',
          marginTop: '0.375rem', lineHeight: 1.5, maxWidth: 'calc(100% - 104px)',
        }}>
          Positive or negative? 30 seconds.
        </p>

        {/* Personal best */}
        {summary && summary.personalBest > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, marginTop: '0.75rem',
          }}>
            <Sparkles size={13} color="var(--color-lx-accent-gold)" />
            <span style={{ fontFamily: SANS, fontSize: lxFs('0.8rem'), fontWeight: 600, color: 'var(--color-lx-accent-gold)' }}>
              Best: <AnimatedNumber value={summary.personalBest} /> pts
            </span>
          </div>
        )}

        {/* CTA */}
        <button
          className="lx-press lx-press-lg"
          onClick={() => { fb.play('tap'); onPlay(); }}
          style={{
            marginTop: '1.125rem', width: '100%', minHeight: '3.25rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            background: 'transparent', color: 'var(--color-lx-text-primary)',
            border: '1px solid var(--color-lx-border)', borderRadius: '0.875rem',
            fontFamily: SANS, fontSize: lxFs('0.9rem'), fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          Play
          <svg width="15" height="15" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 7H11M11 7L7.5 3.5M11 7L7.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}

// ─── Archive row ──────────────────────────────────────────────────────────────

function ArchiveRow({ entry, onOpen }: { entry: ArchiveEntry; onOpen: () => void }) {
  const fb = useVocabFeedback();
  const { day, weekday } = formatRowDate(entry.date);
  const [hovered, setHovered] = useState(false);

  const won  = entry.status === 'won';
  const lost = entry.status === 'lost';

  return (
    <button
      className="lx-press lx-press-lg"
      onClick={() => { fb.play('tap'); onOpen(); }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', width: '100%', textAlign: 'left',
        gap: 12, padding: '0.75rem 0.875rem', minHeight: 44,
        background: hovered ? 'var(--color-lx-elevated)' : 'transparent',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 10, cursor: 'pointer',
      }}
    >
      {/* Archive thumbnail pip + date */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 44, flexShrink: 0, gap: 2 }}>
        <LexiArtwork
          path="games/word-hunt/archive-thumbnail.svg" width={18} height={18}
        />
        <span style={{ fontFamily: SANS, fontSize: lxFs('0.52rem'), fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-lx-text-muted)' }}>
          {weekday}
        </span>
        <span style={{ fontFamily: SERIF, fontSize: lxFs('0.9rem'), fontWeight: 700, color: 'var(--color-lx-text-primary)', lineHeight: 1.1 }}>
          {day}
        </span>
      </div>

      <div style={{ width: 1, height: 26, background: 'var(--color-lx-border)', flexShrink: 0 }} />

      <div style={{ flex: 1, minWidth: 0 }}>
        {entry.played ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              fontFamily: SANS, fontSize: lxFs('0.72rem'), fontWeight: 600,
              color: won ? 'var(--color-lx-success)' : lost ? 'var(--color-lx-text-muted)' : 'var(--color-lx-text-secondary)',
            }}>
              {won ? 'Solved' : lost ? 'Not solved' : 'Played'}
            </span>
            {typeof entry.totalEarned === 'number' && (
              <span style={{ fontFamily: SANS, fontSize: lxFs('0.72rem'), color: 'var(--color-lx-accent-gold)' }}>
                · {entry.totalEarned} pts
              </span>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flame size={11} color="var(--color-lx-accent-gold)" />
            <span style={{ fontFamily: SANS, fontSize: lxFs('0.72rem'), fontWeight: 600, color: 'var(--color-lx-accent-gold)' }}>
              {entry.status === 'in_progress' ? 'In progress' : 'Catch up · ¼ points'}
            </span>
          </div>
        )}
      </div>

      <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ flexShrink: 0, color: 'var(--color-lx-text-muted)' }}>
        <path d="M3 7H11M11 7L7.5 3.5M11 7L7.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function GamesHubScreen() {
  const reduced = useLxReducedMotion();
  const { navigate } = useSafeNavigate();
  const [todayState, setTodayState] = useState<GameStateResponse | null>(null);
  const [archive, setArchive] = useState<ArchiveEntry[] | null>(null);
  const [showAllRounds, setShowAllRounds] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [chargeSummary, setChargeSummary] = useState<ChargeSummaryResponse | null>(null);
  const [lastWordSummary, setLastWordSummary] = useState<LastWordSummaryResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/vocab/game/state').then(r => r.ok ? r.json() as Promise<GameStateResponse> : Promise.reject(r)),
      fetch('/api/vocab/game/archive').then(r => r.ok ? r.json() as Promise<ArchiveEntry[]> : Promise.reject(r)),
    ])
      .then(([state, archiveData]) => {
        if (cancelled) return;
        setTodayState(state);
        setArchive(archiveData);
      })
      .catch(() => { if (!cancelled) setLoadError(true); });

    // Fetch charge summary gracefully — failure must not affect hub load
    fetch('/api/vocab/word-charge/summary')
      .then(r => r.ok ? r.json() as Promise<ChargeSummaryResponse> : Promise.reject(r))
      .then(s => { if (!cancelled) setChargeSummary(s); })
      .catch(() => { /* graceful: summary unavailable, card still renders */ });

    // Same for Last Word progress — the card works without it.
    fetch('/api/vocab/games/last-word/summary')
      .then(r => r.ok ? r.json() as Promise<LastWordSummaryResponse> : Promise.reject(r))
      .then(s => { if (!cancelled) setLastWordSummary(s); })
      .catch(() => { /* graceful */ });

    return () => { cancelled = true; };
  }, []);

  const pastRounds = (archive ?? []).filter(e => !e.isToday).slice().reverse();

  return (
    <div
      style={{ padding: '2rem 1.25rem 6rem', minHeight: '100dvh' }}
      className="max-w-[660px] md:max-w-none lg:max-w-[720px] md:px-8 md:pt-10"
    >
      <motion.p
        {...riseIn(reduced)}
        style={{
          fontFamily: SANS, fontSize: lxFs('0.6rem'), fontWeight: 600,
          letterSpacing: '0.16em', textTransform: 'uppercase',
          color: 'var(--color-lx-text-muted)', marginBottom: 4,
        }}
      >
        Games
      </motion.p>
      <motion.h1
        {...riseIn(reduced, staggerDelay(1))}
        style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
          fontSize: lxFs('clamp(1.9rem, 7vw, 2.4rem)'), lineHeight: 1.05,
          color: 'var(--color-lx-text-primary)', marginBottom: '1.5rem',
        }}
      >
        Word games
      </motion.h1>

      {loadError && (
        <div style={{
          padding: '1rem 1.125rem', borderRadius: 12,
          background: 'color-mix(in srgb, var(--color-lx-danger) 10%, var(--color-lx-surface))', border: '1px solid color-mix(in srgb, var(--color-lx-danger) 30%, transparent)',
          fontFamily: SANS, fontSize: lxFs('0.8rem'), color: 'var(--color-lx-text-secondary)',
        }}>
          Couldn&apos;t load today&apos;s round. Check your connection and try again.
        </div>
      )}

      {/* Last Word is the first game: it never waits on the Word Hunt state load. */}
      <div style={{ marginBottom: '1.25rem' }}>
        <LastWordCard summary={lastWordSummary} onPlay={() => navigate('/vocab/games/last-word')} />
      </div>

      {!loadError && (
        todayState ? (
          <WordHuntHero
            key="hero"
            state={todayState}
            onPlay={() => navigate('/vocab/games/word-hunt')}
          />
        ) : (
          <HeroSkeleton key="skeleton" />
        )
      )}

      {/* ── Quick play section ─────────────────────────────────────────── */}
      <div style={{ marginTop: '2rem' }}>
        <p style={{
          fontFamily: SANS, fontSize: lxFs('0.6rem'), fontWeight: 600,
          letterSpacing: '0.16em', textTransform: 'uppercase',
          color: 'var(--color-lx-text-muted)', marginBottom: '0.75rem',
        }}>
          Quick play
        </p>
        <WordChargeCard
          summary={chargeSummary}
          onPlay={() => navigate('/vocab/games/word-charge')}
        />
      </div>

      <div style={{ marginTop: '2rem' }}>
        <p style={{
          fontFamily: SANS, fontSize: lxFs('0.6rem'), fontWeight: 600,
          letterSpacing: '0.16em', textTransform: 'uppercase',
          color: 'var(--color-lx-text-muted)', marginBottom: '0.75rem',
        }}>
          Past rounds
        </p>

        {archive === null && !loadError && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{
                height: 52, borderRadius: 10,
                background: 'var(--color-lx-surface)',
                border: '1px solid var(--color-lx-border)',
                opacity: 1 - i * 0.15,
              }} />
            ))}
          </div>
        )}

        {archive !== null && pastRounds.length === 0 && (
          <p style={{ fontFamily: SANS, fontSize: lxFs('0.78rem'), color: 'var(--color-lx-text-muted)' }}>
            Your first round starts today — come back tomorrow for more.
          </p>
        )}

        {pastRounds.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(showAllRounds ? pastRounds : pastRounds.slice(0, 7)).map(entry => (
              <ArchiveRow
                key={entry.date}
                entry={entry}
                onOpen={() => navigate(`/vocab/games/word-hunt?date=${entry.date}`)}
              />
            ))}
            {!showAllRounds && pastRounds.length > 7 && (
              <button
                type="button"
                onClick={() => setShowAllRounds(true)}
                className="lx-action lx-action-secondary"
                style={{ alignSelf: 'center', marginTop: 4, fontFamily: SANS, fontSize: lxFs('0.8rem') }}
              >
                Show all {pastRounds.length} rounds
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
