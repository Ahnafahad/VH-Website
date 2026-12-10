'use client';

/**
 * Play tab: one featured card (today's Word Hunt, the only crimson button) and
 * two quiet rows. Each has a 3D cover, a title and one line of status. Past Word Hunt rounds sit
 * one tap down, collapsed.
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Flame } from 'lucide-react';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { LexiRender } from '@/components/vocab/LexiAsset';
import type { GameStateResponse } from '@/lib/vocab/game/types';
import type { ChargeSummaryResponse } from '@/lib/vocab/word-charge/types';
import type { LastWordSummaryResponse } from '@/app/api/vocab/games/last-word/summary/route';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, staggerDelay, useLxReducedMotion } from '@/lib/vocab/motion';

const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";
const SERIF = "var(--font-lexi-word), Georgia, serif";

type ArchiveEntry = {
  date:         string;
  played:       boolean;
  status?:      string;
  totalEarned?: number;
  isToday:      boolean;
};

function formatRowDate(dateStr: string): { day: string; weekday: string } {
  // Parse as a local calendar date, not UTC-shifted.
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    day:     dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
  };
}

// ─── One game card ────────────────────────────────────────────────────────────

function GameCard({
  index, cover, title, status, cta, onPlay, featured = false,
}: {
  index:     number;
  cover:     string;
  title:     string;
  status:    string;
  cta:       string;
  onPlay:    () => void;
  featured?: boolean;
}) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();
  const size = featured ? 92 : 56;
  return (
    <motion.button
      {...riseIn(reduced, staggerDelay(index))}
      type="button"
      className="lx-press lx-press-lg"
      onClick={() => { fb.play('tap'); onPlay(); }}
      aria-label={`${title}. ${status}. ${cta}`}
      style={featured ? {
        display: 'flex', alignItems: 'center', gap: 16, width: '100%', textAlign: 'left',
        padding: '16px 18px 16px 12px', cursor: 'pointer', font: 'inherit',
        background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)', borderRadius: 20,
      } : {
        display: 'flex', alignItems: 'center', gap: 14, width: '100%', textAlign: 'left', minHeight: 72,
        padding: '8px 4px', cursor: 'pointer', font: 'inherit',
        background: 'transparent', border: 'none', borderTop: '1px solid var(--color-lx-border)',
      }}
    >
      <LexiRender name={cover} size={180} width={size} height={size} loading="eager" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
        <span style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, lineHeight: 1.1,
          fontSize: lxFs(featured ? 'var(--lx-fs-heading)' : 'var(--lx-fs-body)'), color: 'var(--color-lx-text-primary)',
        }}>
          {title}
        </span>
        <span style={{
          fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), lineHeight: 1.4,
          color: 'var(--color-lx-text-secondary)',
        }}>
          {status}
        </span>
        {featured && (
          <span aria-hidden style={{
            marginTop: 8, minHeight: 44, padding: '0 22px', display: 'inline-flex', alignItems: 'center',
            borderRadius: 22, background: 'var(--color-lx-accent-red)', color: 'var(--color-lx-on-accent)',
            fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 650,
          }}>
            {cta}
          </span>
        )}
      </span>
      {!featured && (
        <ChevronRight size={18} strokeWidth={1.6} aria-hidden style={{ color: 'var(--color-lx-text-muted)', flexShrink: 0 }} />
      )}
    </motion.button>
  );
}

// ─── Past rounds (collapsed) ──────────────────────────────────────────────────

function ArchiveRow({ entry, onOpen }: { entry: ArchiveEntry; onOpen: () => void }) {
  const fb = useVocabFeedback();
  const { day, weekday } = formatRowDate(entry.date);
  const won  = entry.status === 'won';
  const lost = entry.status === 'lost';

  return (
    <button
      type="button"
      className="lx-press lx-press-lg"
      onClick={() => { fb.play('tap'); onOpen(); }}
      style={{
        display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56, padding: '8px 16px',
        textAlign: 'left', cursor: 'pointer', background: 'transparent', border: 'none',
        borderTop: '1px solid var(--color-lx-border)',
      }}
    >
      <span style={{ width: 64, flexShrink: 0, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-primary)', fontWeight: 600 }}>
        <span style={{ display: 'block', fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 500, color: 'var(--color-lx-text-muted)' }}>{weekday}</span>
        {day}
      </span>
      <span style={{ flex: 1, minWidth: 0, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), display: 'flex', alignItems: 'center', gap: 6,
        color: entry.played ? (won ? 'var(--color-lx-success)' : 'var(--color-lx-text-muted)') : 'var(--color-lx-text-secondary)' }}>
        {entry.played ? (
          <>
            {won ? 'Solved' : lost ? 'Not solved' : 'Played'}
            {typeof entry.totalEarned === 'number' && (
              <span style={{ color: 'var(--color-lx-text-muted)' }}>· {entry.totalEarned} pts</span>
            )}
          </>
        ) : (
          <>
            <Flame size={13} aria-hidden />
            {entry.status === 'in_progress' ? 'In progress' : 'Catch up · ¼ points'}
          </>
        )}
      </span>
      <ChevronRight size={18} strokeWidth={1.6} aria-hidden style={{ color: 'var(--color-lx-text-muted)', flexShrink: 0 }} />
    </button>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function GamesHubScreen() {
  const reduced = useLxReducedMotion();
  const { navigate } = useSafeNavigate();
  const [todayState, setTodayState] = useState<GameStateResponse | null>(null);
  const [archive, setArchive] = useState<ArchiveEntry[] | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [showAllRounds, setShowAllRounds] = useState(false);
  const [chargeSummary, setChargeSummary] = useState<ChargeSummaryResponse | null>(null);
  const [lastWordSummary, setLastWordSummary] = useState<LastWordSummaryResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Each load is independent: a failure leaves that card on its default line, never an error banner.
    fetch('/api/vocab/game/state')
      .then(r => r.ok ? r.json() as Promise<GameStateResponse> : Promise.reject(r))
      .then(s => { if (!cancelled) setTodayState(s); })
      .catch(() => { /* card keeps its default status */ });
    fetch('/api/vocab/game/archive')
      .then(r => r.ok ? r.json() as Promise<ArchiveEntry[]> : Promise.reject(r))
      .then(a => { if (!cancelled) setArchive(a); })
      .catch(() => { /* past rounds simply stay hidden */ });
    fetch('/api/vocab/word-charge/summary')
      .then(r => r.ok ? r.json() as Promise<ChargeSummaryResponse> : Promise.reject(r))
      .then(s => { if (!cancelled) setChargeSummary(s); })
      .catch(() => { /* graceful */ });
    fetch('/api/vocab/games/last-word/summary')
      .then(r => r.ok ? r.json() as Promise<LastWordSummaryResponse> : Promise.reject(r))
      .then(s => { if (!cancelled) setLastWordSummary(s); })
      .catch(() => { /* graceful */ });
    return () => { cancelled = true; };
  }, []);

  // ── Word Hunt ──
  const huntStatus = todayState?.session?.status ?? null;
  const huntPoints = (todayState?.session?.wordPoints ?? 0) + (todayState?.session?.sentencePoints ?? 0);
  const huntLine =
    huntStatus === 'won'         ? `Solved today${huntPoints > 0 ? ` · ${huntPoints} pts` : ''}` :
    huntStatus === 'lost'        ? 'Round over. See how it went.' :
    huntStatus === 'in_progress' ? `Attempt ${todayState?.session?.guessCount ?? 0} of 6` :
    'Today’s hunt is ready';
  const huntCta = huntStatus === 'won' || huntStatus === 'lost' ? 'Review' : huntStatus === 'in_progress' ? 'Continue' : 'Play';

  // ── Last Word ──
  const lwStarted = !!lastWordSummary && lastWordSummary.sessions > 0;
  const lwLine =
    lastWordSummary && lastWordSummary.due > 0
      ? `${lastWordSummary.due} review${lastWordSummary.due !== 1 ? 's' : ''} due`
      : lwStarted
        ? `${lastWordSummary!.practiced} of ${lastWordSummary!.distinctions} practiced`
        : 'Pick the word that fits';

  // ── Word Charge ──
  const chargeLine = chargeSummary && chargeSummary.personalBest > 0
    ? `Best ${chargeSummary.personalBest} pts`
    : '30 seconds, go fast';

  const pastRounds = (archive ?? []).filter(e => !e.isToday).slice().reverse();
  const visiblePast = showAllRounds ? pastRounds : pastRounds.slice(0, 7);

  return (
    <div className="px-5 pt-10 pb-16 md:px-8 md:pt-12 md:max-w-2xl md:mx-auto md:w-full">
      <motion.h1
        {...riseIn(reduced)}
        style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, lineHeight: 1.05, margin: '0 0 24px',
          fontSize: lxFs('var(--lx-fs-display)'), color: 'var(--color-lx-text-primary)',
        }}
      >
        Play
      </motion.h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <GameCard
          index={0} featured cover="cover/word-hunt" title="Word Hunt"
          status={huntLine} cta={huntCta}
          onPlay={() => navigate('/vocab/games/word-hunt')}
        />
        <GameCard
          index={1} cover="cover/last-word" title="Last Word"
          status={lwLine} cta={lwStarted ? 'Continue' : 'Play'}
          onPlay={() => navigate('/vocab/games/last-word')}
        />
        <GameCard
          index={2} cover="cover/word-charge" title="Word Charge"
          status={chargeLine} cta="Play"
          onPlay={() => navigate('/vocab/games/word-charge')}
        />
      </div>

      {pastRounds.length > 0 && (
        <section style={{ marginTop: 24 }}>
          <button
            type="button"
            className="lx-press"
            aria-expanded={showPast}
            onClick={() => setShowPast(v => !v)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', minHeight: 48,
              padding: '0 4px', background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600, color: 'var(--color-lx-text-secondary)',
            }}
          >
            <span>Past Word Hunts <span style={{ fontWeight: 400, color: 'var(--color-lx-text-muted)' }}>· {pastRounds.length}</span></span>
            <ChevronRight
              size={18} strokeWidth={1.6} aria-hidden
              style={{ color: 'var(--color-lx-text-muted)', transform: showPast ? 'rotate(90deg)' : 'none', transition: 'transform var(--lx-dur-quick) var(--lx-ease-out)' }}
            />
          </button>

          {showPast && (
            <motion.div
              {...riseIn(reduced)}
              style={{ marginTop: 4, background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)', borderRadius: 16, overflow: 'hidden' }}
            >
              {visiblePast.map((entry, i) => (
                <div key={entry.date} style={i === 0 ? { marginTop: -1 } : undefined}>
                  <ArchiveRow entry={entry} onOpen={() => navigate(`/vocab/games/word-hunt?date=${entry.date}`)} />
                </div>
              ))}
              {!showAllRounds && pastRounds.length > 7 && (
                <button
                  type="button"
                  className="lx-press"
                  onClick={() => setShowAllRounds(true)}
                  style={{
                    display: 'block', width: '100%', minHeight: 48, background: 'transparent', cursor: 'pointer',
                    border: 'none', borderTop: '1px solid var(--color-lx-border)',
                    fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600, color: 'var(--color-lx-text-secondary)',
                  }}
                >
                  Show all {pastRounds.length}
                </button>
              )}
            </motion.div>
          )}
        </section>
      )}
    </div>
  );
}
