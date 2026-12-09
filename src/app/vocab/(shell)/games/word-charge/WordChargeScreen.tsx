'use client';

/**
 * WordChargeScreen — main state-machine orchestrator for the Word Charge game.
 *
 * State machine:
 *   loading → intro? → countdown → playing ↔ (explain | help | paused) → finishing → results
 *
 * Timer implementation: drift-proof.
 *   - We accumulate `activeMs` = sum of (performance.now() deltas while status==='playing').
 *   - Each animation frame, remaining = ROUND_MS - activeMs.
 *   - Pausing = stop accumulating (save checkpoint). Resuming = set new startAt.
 *   - This means the timer never drifts regardless of tab-hide or heavy GC pauses.
 *
 * Hard conventions honored:
 *   - Full-page wrapper: opacity only (no transform/filter) — see PageTransition header comment.
 *   - Drag tint overlays: only mounted while dragging (see ChargeCard).
 *   - Decorative CSS animations: visible frozen state at end.
 *   - reduced motion: countdown instant, animations faded.
 *   - Touch targets ≥44px.
 *   - Keyboard: ← negative, → positive, H help, Space/P pause.
 *   - Auto-pause on visibilitychange hidden.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, HelpCircle, Heart } from 'lucide-react';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import AnimatedNumber from '@/components/vocab/AnimatedNumber';
import StreakChip from '@/components/vocab/motion/StreakChip';
import PointsFloat from '@/components/vocab/motion/PointsFloat';
import { LexiArtwork } from '@/components/vocab/LexiAsset';

import ChargeCard    from './ChargeCard';
import ChargeIntro   from './ChargeIntro';
import ExplainSheet  from './ExplainSheet';
import ChargeResults from './ChargeResults';

import type {
  ChargeWord,
  ChargeAnswer,
  ChargeStartResponse,
  ChargeFinishResponse,
} from '@/lib/vocab/word-charge/types';
import { lxFs } from '@/lib/vocab/ui';
import { DUR, EASE, T, cardEnter, riseIn, scrimMotion, modalMotion, useLxReducedMotion } from '@/lib/vocab/motion';

// ─── Constants ────────────────────────────────────────────────────────────────

const ROUND_MS    = 30_000;
const LIVES       = 3;
const INTRO_KEY   = 'lx-charge-intro';
const SANS        = "var(--font-lexi-ui), system-ui, sans-serif";
const SERIF       = "var(--font-lexi-word), Georgia, serif";

// ─── Game state machine ───────────────────────────────────────────────────────

type Phase =
  | 'loading'
  | 'error'
  | 'intro'
  | 'countdown'
  | 'playing'
  | 'explain'      // wrong-answer sheet open (timer paused)
  | 'help'         // help sheet open (timer paused)
  | 'paused'       // manual pause or visibility-hidden (timer paused)
  | 'finishing'    // POST /finish in flight
  | 'results';

interface GameState {
  phase:        Phase;
  words:        ChargeWord[];
  roundId:      number;
  personalBest: number;
  totalPoints:  number;
  // Gameplay
  cardIndex:    number;    // index into words[]
  answers:      ChargeAnswer[];
  streak:       number;
  bestStreak:   number;
  lives:        number;    // wrong answers remaining before the round ends
  roundPoints:  number;    // client-side accumulator (display only; server is authoritative)
  // Help
  helpUsedForCurrent: boolean;
  // Timer
  activeMs:     number;    // accumulated active time
  timerStartAt: number;    // performance.now() snapshot when last resumed
  // Results
  result:       ChargeFinishResponse | null;
  saveError:    boolean;
}

type Action =
  | { type: 'LOAD_OK'; payload: ChargeStartResponse }
  | { type: 'LOAD_ERR' }
  | { type: 'INTRO_DONE' }
  | { type: 'COUNTDOWN_DONE'; now: number }
  | { type: 'COMMIT'; choice: 'positive' | 'negative'; now: number }
  | { type: 'OPEN_HELP'; now: number }
  | { type: 'HELP_CHOOSE'; choice: 'positive' | 'negative'; now: number }
  | { type: 'HELP_SKIP'; now: number }
  | { type: 'WRONG_CONTINUE'; now: number }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'TIME_UP'; now: number }
  | { type: 'FINISH_OK'; result: ChargeFinishResponse }
  | { type: 'FINISH_ERR' }
  | { type: 'RETRY_SAVE' }
  | { type: 'PLAY_AGAIN' }
  | { type: 'TICK'; now: number };   // unused currently — kept for future rAF-driven dispatch

function pointsFor(isCorrect: boolean, usedHelp: boolean, streak: number): number {
  if (!isCorrect) return 0;
  // Quarter-scale awards (rounded): correct 5→1, helped 2→1, milestone 10→3.
  // Must stay in sync with the server recompute in /api/vocab/word-charge/finish.
  const base = usedHelp ? 1 : 1;
  // Milestone bonus: every 5th consecutive correct
  const newStreak = streak + 1;
  const milestone = newStreak % 5 === 0 ? 3 : 0;
  return base + milestone;
}

function initialState(): GameState {
  return {
    phase: 'loading',
    words: [], roundId: 0, personalBest: 0, totalPoints: 0,
    cardIndex: 0, answers: [], streak: 0, bestStreak: 0, lives: LIVES, roundPoints: 0,
    helpUsedForCurrent: false,
    activeMs: 0, timerStartAt: 0,
    result: null, saveError: false,
  };
}

function advanceCard(s: GameState, now: number): GameState {
  const nextIndex = s.cardIndex + 1;
  const hasMore   = nextIndex < s.words.length;
  return {
    ...s,
    cardIndex:           hasMore ? nextIndex : s.cardIndex,
    helpUsedForCurrent:  false,
    phase:               hasMore ? 'playing' : 'finishing',
    timerStartAt:        hasMore ? now : s.timerStartAt,
  };
}

function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'LOAD_OK': {
      const skipIntro = typeof window !== 'undefined' && localStorage.getItem(INTRO_KEY) === '1';
      return {
        ...s,
        phase:        skipIntro ? 'countdown' : 'intro',
        words:        a.payload.words,
        roundId:      a.payload.roundId,
        personalBest: a.payload.personalBest,
        totalPoints:  a.payload.totalPoints,
      };
    }
    case 'LOAD_ERR':
      return { ...s, phase: 'error' };

    case 'INTRO_DONE':
      return { ...s, phase: 'countdown' };

    case 'COUNTDOWN_DONE':
      return { ...s, phase: 'playing', timerStartAt: a.now, activeMs: 0 };

    case 'COMMIT': {
      if (s.phase !== 'playing') return s;
      const word    = s.words[s.cardIndex];
      if (!word) return s;
      const correct = a.choice === word.connotation;
      const pts     = pointsFor(correct, s.helpUsedForCurrent, s.streak);
      const newStreak    = correct ? s.streak + 1 : 0;
      const newBestStreak = Math.max(s.bestStreak, newStreak);
      const newAnswers = [...s.answers, { wordId: word.id, choice: a.choice, usedHelp: s.helpUsedForCurrent }];

      if (!correct) {
        // Lose a life, pause timer, open explain sheet
        const elapsed = a.now - s.timerStartAt;
        return {
          ...s,
          phase:       'explain',
          answers:     newAnswers,
          streak:      0,
          bestStreak:  newBestStreak,
          lives:       s.lives - 1,
          activeMs:    s.activeMs + elapsed,
        };
      }
      // Correct: advance
      return advanceCard({
        ...s,
        answers:     newAnswers,
        streak:      newStreak,
        bestStreak:  newBestStreak,
        roundPoints: s.roundPoints + pts,
      }, a.now);
    }

    case 'OPEN_HELP': {
      if (s.phase !== 'playing') return s;
      const elapsed = a.now - s.timerStartAt;
      return {
        ...s,
        phase:              'help',
        helpUsedForCurrent: true,
        activeMs:           s.activeMs + elapsed,
      };
    }

    case 'HELP_CHOOSE': {
      if (s.phase !== 'help') return s;
      const word    = s.words[s.cardIndex];
      if (!word) return s;
      const correct = a.choice === word.connotation;
      const pts     = pointsFor(correct, true, s.streak);
      const newStreak    = correct ? s.streak + 1 : 0;
      const newBestStreak = Math.max(s.bestStreak, newStreak);
      const newAnswers = [...s.answers, { wordId: word.id, choice: a.choice, usedHelp: true }];

      if (!correct) {
        // Lose a life, swap from help → explain (timer stays paused)
        return {
          ...s,
          phase:      'explain',
          answers:    newAnswers,
          streak:     0,
          bestStreak: newBestStreak,
          lives:      s.lives - 1,
        };
      }
      return advanceCard({
        ...s,
        answers:     newAnswers,
        streak:      newStreak,
        bestStreak:  newBestStreak,
        roundPoints: s.roundPoints + pts,
      }, a.now);
    }

    case 'HELP_SKIP': {
      if (s.phase !== 'help') return s;
      const word = s.words[s.cardIndex];
      if (!word) return s;
      const newAnswers = [...s.answers, { wordId: word.id, choice: null, usedHelp: true }];
      return advanceCard({ ...s, answers: newAnswers }, a.now);
    }

    case 'WRONG_CONTINUE':
      // Out of lives → end the round; otherwise resume with the next word.
      if (s.lives <= 0) return { ...s, phase: 'finishing' };
      return advanceCard({ ...s }, a.now);

    case 'PAUSE': {
      if (s.phase !== 'playing') return s;
      const elapsed = a.now - s.timerStartAt;
      return { ...s, phase: 'paused', activeMs: s.activeMs + elapsed };
    }

    case 'RESUME': {
      if (s.phase !== 'paused') return s;
      return { ...s, phase: 'playing', timerStartAt: a.now };
    }

    case 'TIME_UP': {
      const elapsed = a.now - s.timerStartAt;
      return { ...s, phase: 'finishing', activeMs: s.activeMs + elapsed };
    }

    case 'FINISH_OK':
      return { ...s, phase: 'results', result: a.result, saveError: false };

    case 'FINISH_ERR':
      return { ...s, phase: 'results', result: null, saveError: true };

    case 'RETRY_SAVE':
      return { ...s, phase: 'finishing', saveError: false };

    case 'PLAY_AGAIN':
      return initialState();

    case 'TICK':
      // Only update timerStartAt conceptually — actual remaining derived in component
      return s;

    default:
      return s;
  }
}

// ─── Drift-proof timer hook ───────────────────────────────────────────────────

function useGameTimer(phase: Phase, activeMs: number, timerStartAt: number) {
  const [remaining, setRemaining] = useState(ROUND_MS);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (phase === 'playing') {
      function tick() {
        const elapsed = performance.now() - timerStartAt;
        const r = Math.max(0, ROUND_MS - (activeMs + elapsed));
        setRemaining(r);
        if (r > 0) {
          rafRef.current = requestAnimationFrame(tick);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafRef.current);
    } else {
      // Paused/explain/help: show frozen remaining
      setRemaining(Math.max(0, ROUND_MS - activeMs));
    }
  }, [phase, activeMs, timerStartAt]);

  return remaining;
}

// ─── Countdown component ──────────────────────────────────────────────────────

function Countdown({ onDone, reduce }: { onDone: () => void; reduce: boolean }) {
  // S16: a single title beat capped at 600ms: rise (160ms) + hold, then the overlay fades out (160ms)
  // while play starts. Play (and the timer) begins at 440ms, as the overlay is already fading.
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 50 : 440);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduce) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: T.quick }}
      style={{
        position: 'fixed', inset: 0, zIndex: 55,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--color-lx-base)',
        pointerEvents: 'none',
      }}
    >
      <motion.p
        {...riseIn(false)}
        style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
          fontSize: lxFs('clamp(4rem, 20vw, 8rem)'),
          color: 'var(--color-lx-accent-gold)',
        }}
      >
        Go!
      </motion.p>
    </motion.div>
  );
}

// ─── Time-up beat ─────────────────────────────────────────────────────────────

function TimeUpBeat({ onDone, reduce }: { onDone: () => void; reduce: boolean }) {
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 50 : 600);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduce) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={T.quick}
      style={{
        position: 'fixed', inset: 0, zIndex: 55,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.45)', pointerEvents: 'none',
      }}
    >
      <motion.p
        {...riseIn(false)}
        exit={{ opacity: 0, transition: T.quick }}
        style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
          fontSize: lxFs('clamp(2.5rem, 12vw, 5rem)'),
          color: 'var(--color-lx-accent-gold)',
        }}
      >
        Time!
      </motion.p>
    </motion.div>
  );
}

// ─── Pause overlay ────────────────────────────────────────────────────────────

function PauseOverlay({
  onResume, onHelp, onExit, reduce,
}: {
  onResume: () => void;
  onHelp:   () => void;
  onExit:   () => void;
  reduce:   boolean;
}) {
  return (
    <motion.div
      {...scrimMotion}
      style={{
        position: 'fixed', inset: 0, zIndex: 58,
        background: 'rgba(0,0,0,0.65)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <motion.div {...modalMotion(reduce)} style={{
        width: '100%', maxWidth: 340,
        background: 'var(--color-lx-surface)',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 20,
        padding: '2rem 1.5rem',
        display: 'flex', flexDirection: 'column', gap: '0.875rem',
        alignItems: 'center',
      }}>
        <p style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: lxFs('2rem'), color: 'var(--color-lx-text-primary)' }}>
          Paused
        </p>
        <button
          className="lx-press lx-press-lg"
          onClick={onResume}
          style={{
            width: '100%', minHeight: 52,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--color-lx-accent-red)',
            border: 'none', borderRadius: 14,
            fontFamily: SANS, fontSize: lxFs('0.9rem'), fontWeight: 700,
            color: 'var(--color-lx-on-accent)', cursor: 'pointer',
          }}
        >
          Resume
        </button>
        <button
          className="lx-press lx-press-lg"
          onClick={onHelp}
          style={{
            width: '100%', minHeight: 48,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            background: 'var(--color-lx-elevated)',
            border: '1px solid var(--color-lx-border)', borderRadius: 14,
            fontFamily: SANS, fontSize: lxFs('0.85rem'), fontWeight: 500,
            color: 'var(--color-lx-text-secondary)', cursor: 'pointer',
          }}
        >
          <HelpCircle size={15} /> How to play
        </button>
        <button
          className="lx-press"
          onClick={onExit}
          style={{
            background: 'none', border: 'none',
            fontFamily: SANS, fontSize: lxFs('0.78rem'),
            color: 'var(--color-lx-text-muted)',
            cursor: 'pointer', padding: '0.375rem', minHeight: 44,
          }}
        >
          Exit
        </button>
      </motion.div>
    </motion.div>
  );
}

// ─── Charge meter (streak) ────────────────────────────────────────────────────

/** Maps the current streak to the bespoke charge-ring asset states. */
function chargeAssetFor(streak: number): string {
  if (streak >= 5) return 'charge-full';
  if (streak === 4) return 'charge-high';
  if (streak >= 2) return 'charge-medium';
  if (streak === 1) return 'charge-low';
  return 'charge-empty';
}

// ─── Surge banner (5-streak milestone) ────────────────────────────────────────

function SurgeBanner({ streak, onDone, reduce }: { streak: number; onDone: () => void; reduce: boolean }) {
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 300 : 900);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(8px) scale(0.9)' }}
      animate={reduce ? { opacity: 1, transition: T.reduced } : { opacity: 1, transform: 'translateY(0px) scale(1)', transition: { duration: DUR.base, ease: EASE.pop } }}
      exit={{ opacity: 0, transition: T.quick }}
      style={{
        position: 'absolute', left: 0, right: 0, top: '8%',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
        zIndex: 25, pointerEvents: 'none',
      }}
    >
      <LexiArtwork path="games/word-charge/charge-full.svg" width={44} height={44} />
      <span style={{
        fontFamily: SANS, fontWeight: 800, fontSize: lxFs('0.82rem'),
        letterSpacing: '0.22em', textTransform: 'uppercase',
        color: 'var(--color-lx-accent-gold)',
        textShadow: '0 0 18px rgba(244,168,40,0.55), 0 1px 4px rgba(0,0,0,0.8)',
      }}>
        {streak}-streak surge +10
      </span>
    </motion.div>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function WordChargeScreen() {
  const { navigate } = useSafeNavigate();
  const fb           = useVocabFeedback();
  const reduce       = useLxReducedMotion();

  // loadKey increments on play-again to re-trigger the start fetch
  const [loadKey, setLoadKey] = useState(0);
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const {
    phase, words, roundId, answers,
    streak, bestStreak, roundPoints, lives,
    activeMs, timerStartAt,
    result, saveError,
  } = state;

  // Drift-proof timer
  const remaining  = useGameTimer(phase, activeMs, timerStartAt);
  const remainSecs = Math.ceil(remaining / 1000);

  // Container width for commit threshold
  const containerRef   = useRef<HTMLDivElement>(null);
  const [containerW, setContainerW] = useState(320);
  useLayoutEffect(() => {
    if (containerRef.current) setContainerW(containerRef.current.offsetWidth);
  }, []);

  // Latest +pts gain (PointsFloat fires whenever id changes)
  const [floatingChip, setFloatingChip] = useState<{ id: number; pts: number; gold: boolean } | null>(null);
  const chipId = useRef(0);

  // Board dims to 30% (quick) before the results rise (S16 end)
  const [dimming, setDimming] = useState(false);
  const [prevPhase, setPrevPhase] = useState<Phase>(phase);
  if (phase !== prevPhase) {
    setPrevPhase(phase);
    if (phase === 'finishing' && !reduce && (prevPhase === 'playing' || prevPhase === 'explain' || prevPhase === 'help')) setDimming(true);
  }
  useEffect(() => {
    if (!dimming) return;
    const t = setTimeout(() => setDimming(false), DUR.quick * 1000 + 40);
    return () => clearTimeout(t);
  }, [dimming]);

  // Milestone surge banner + meter-discharge shake (both transient)
  const [surge, setSurge] = useState<{ id: number; streak: number } | null>(null);
  const [meterShake, setMeterShake] = useState(0);

  // Intro overlay shown from help
  const [showIntroOverlay, setShowIntroOverlay] = useState(false);

  // Time-up beat shown flag
  const [timeUpVisible, setTimeUpVisible] = useState(false);
  const timeUpFired = useRef(false);

  // ── Load on mount ─────────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    fetch('/api/vocab/word-charge/start', { method: 'POST' })
      .then(r => r.ok ? r.json() as Promise<ChargeStartResponse> : Promise.reject(r))
      .then(data => { if (!cancelled) dispatch({ type: 'LOAD_OK', payload: data }); })
      .catch(() => { if (!cancelled) dispatch({ type: 'LOAD_ERR' }); });
    return () => { cancelled = true; };
  }, [loadKey]);

  // ── Timer expiry ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (phase === 'playing' && remaining <= 0 && !timeUpFired.current) {
      timeUpFired.current = true;
      setTimeUpVisible(true);
      dispatch({ type: 'TIME_UP', now: performance.now() });
    }
  }, [remaining, phase]);

  // ── Auto-pause on visibility change ──────────────────────────────────────

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden && phase === 'playing') {
        dispatch({ type: 'PAUSE', now: performance.now() });
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [phase]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────

  useEffect(() => {
    if (phase !== 'playing') return;

    function handleKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          handleCommit('negative');
          break;
        case 'ArrowRight':
          e.preventDefault();
          handleCommit('positive');
          break;
        case 'h':
        case 'H':
          e.preventDefault();
          dispatch({ type: 'OPEN_HELP', now: performance.now() });
          break;
        case ' ':
        case 'p':
        case 'P':
          e.preventDefault();
          dispatch({ type: 'PAUSE', now: performance.now() });
          break;
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, state.cardIndex]);

  // ── Finish POST ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (phase !== 'finishing') return;
    const req = { roundId, answers, bestStreak };
    let cancelled = false;

    fetch('/api/vocab/word-charge/finish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    })
      .then(r => r.ok ? r.json() as Promise<ChargeFinishResponse> : Promise.reject(r))
      .then(res => { if (!cancelled) dispatch({ type: 'FINISH_OK', result: res }); })
      .catch(() => { if (!cancelled) dispatch({ type: 'FINISH_ERR' }); });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const handleCommit = useCallback((choice: 'positive' | 'negative') => {
    const word = words[state.cardIndex];
    if (!word || state.phase !== 'playing') return;
    const correct = choice === word.connotation;

    if (correct) {
      fb.play('correct');
      // Floating chip
      const pts = pointsFor(true, state.helpUsedForCurrent, state.streak);
      const isStreak5 = (state.streak + 1) % 5 === 0;
      chipId.current += 1;
      setFloatingChip({ id: chipId.current, pts, gold: isStreak5 });
      if (isStreak5) {
        fb.play('levelUp');
        setSurge({ id: chipId.current, streak: state.streak + 1 });
      }
    } else {
      fb.play('incorrect');
      setMeterShake(n => n + 1);
    }

    dispatch({ type: 'COMMIT', choice, now: performance.now() });
  }, [words, state.cardIndex, state.phase, state.helpUsedForCurrent, state.streak, fb, dispatch]);

  // No separate handleCountdownDone — inline in JSX dispatch below

  function handleExit() {
    // Fire-and-forget best-effort finish
    if (roundId && answers.length > 0) {
      try {
        navigator.sendBeacon(
          '/api/vocab/word-charge/finish',
          JSON.stringify({ roundId, answers, bestStreak }),
        );
      } catch {
        fetch('/api/vocab/word-charge/finish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roundId, answers, bestStreak }),
        }).catch(() => {});
      }
    }
    navigate('/vocab/games');
  }

  function handlePlayAgain() {
    timeUpFired.current = false;
    dispatch({ type: 'PLAY_AGAIN' });
    setLoadKey(k => k + 1);
    setTimeUpVisible(false);
    setFloatingChip(null);
    setShowIntroOverlay(false);
  }

  // ── Render: loading ───────────────────────────────────────────────────────

  if (phase === 'loading') {
    return (
      <div style={{ padding: '2rem 1.25rem', maxWidth: 560, margin: '0 auto' }}>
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
      </div>
    );
  }

  // ── Render: error ─────────────────────────────────────────────────────────

  if (phase === 'error') {
    return (
      <div style={{ padding: '2rem 1.25rem', maxWidth: 560, margin: '0 auto' }}>
        <div style={{
          padding: '1rem 1.125rem', borderRadius: 12,
          background: 'color-mix(in srgb, var(--color-lx-danger) 10%, var(--color-lx-surface))', border: '1px solid color-mix(in srgb, var(--color-lx-danger) 30%, transparent)',
          fontFamily: SANS, fontSize: lxFs('0.8rem'), color: 'var(--color-lx-text-secondary)',
        }}>
          Couldn&apos;t load the round. Check your connection and try again.
        </div>
      </div>
    );
  }

  // ── Render: intro ─────────────────────────────────────────────────────────

  if (phase === 'intro') {
    return (
      <ChargeIntro
        reduce={reduce}
        onDone={() => {
          try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* ignore */ }
          dispatch({ type: 'INTRO_DONE' });
        }}
        onSkip={() => {
          try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* ignore */ }
          dispatch({ type: 'INTRO_DONE' });
        }}
      />
    );
  }

  // ── Render: results / finishing ───────────────────────────────────────────

  if ((phase === 'results' || phase === 'finishing') && !dimming) {
    return (
      <ChargeResults
        result={result}
        saveError={saveError}
        onSaveRetry={() => dispatch({ type: 'RETRY_SAVE' })}
        onPlayAgain={handlePlayAgain}
        onBack={() => navigate('/vocab/games')}
        words={words}
        answers={answers}
        reduce={reduce}
      />
    );
  }

  // ── Render: countdown + playing + paused + explain + help ─────────────────

  const currentWord = words[state.cardIndex];
  const timerPct    = (remaining / ROUND_MS) * 100;
  const isLowTime   = remainSecs <= 5;
  const cardKey     = currentWord ? `${currentWord.id}-${state.cardIndex}` : 'none';

  return (
    <div
      style={{
        height: 'calc(100dvh - 72px)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        padding: '0.75rem 1.25rem 1rem',
        maxWidth: 560,
        margin: '0 auto',
        width: '100%',
        opacity: dimming ? 0.3 : 1,
        pointerEvents: dimming ? 'none' : undefined,
        transition: 'opacity var(--lx-dur-quick) var(--lx-ease-out)',
      }}
    >
      {/* ── Countdown overlay ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {phase === 'countdown' && (
          <Countdown
            key="countdown"
            reduce={reduce}
            onDone={() => {
              timeUpFired.current = false;
              // Dispatch with now timestamp embedded via special handling
              dispatch({ type: 'COUNTDOWN_DONE', now: performance.now() });
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Time-up beat ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {timeUpVisible && !dimming && (
          <TimeUpBeat
            key="timeup"
            reduce={reduce}
            onDone={() => setTimeUpVisible(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Pause overlay ──────────────────────────────────────────────────── */}
      <AnimatePresence>
        {phase === 'paused' && !showIntroOverlay && (
          <PauseOverlay
            key="pause"
            reduce={reduce}
            onResume={() => dispatch({ type: 'RESUME', now: performance.now() })}
            onHelp={() => setShowIntroOverlay(true)}
            onExit={handleExit}
          />
        )}
      </AnimatePresence>

      {/* ── Intro overlay (from help icon / pause) ─────────────────────────── */}
      <AnimatePresence>
        {showIntroOverlay && (
          <ChargeIntro
            key="intro-overlay"
            reduce={reduce}
            asOverlay
            onDone={() => setShowIntroOverlay(false)}
            onSkip={() => setShowIntroOverlay(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Explain / Help sheet ───────────────────────────────────────────── */}
      <AnimatePresence>
        {(phase === 'explain' || phase === 'help') && currentWord && (
          phase === 'explain' ? (
            <ExplainSheet
              key="explain"
              mode="wrong"
              word={currentWord}
              playerChoice={
                // Last answer's choice
                (answers[answers.length - 1]?.choice ?? 'positive') as 'positive' | 'negative'
              }
              onContinue={() => dispatch({ type: 'WRONG_CONTINUE', now: performance.now() })}
              reduce={reduce}
            />
          ) : (
            <ExplainSheet
              key="help"
              mode="help"
              word={currentWord}
              onChoose={choice => {
                const correct = choice === currentWord.connotation;
                if (correct) {
                  fb.play('correct');
                  if ((streak + 1) % 5 === 0) {
                    fb.play('levelUp');
                    chipId.current += 1;
                    setSurge({ id: chipId.current, streak: streak + 1 });
                  }
                } else {
                  fb.play('incorrect');
                  setMeterShake(n => n + 1);
                }
                dispatch({ type: 'HELP_CHOOSE', choice, now: performance.now() });
              }}
              onSkip={() => dispatch({ type: 'HELP_SKIP', now: performance.now() })}
              reduce={reduce}
            />
          )
        )}
      </AnimatePresence>

      {/* ── Header row ────────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 12, marginBottom: '0.75rem', flexShrink: 0,
      }}>
        {/* Pause button */}
        <button
          className="lx-press"
          onClick={() => dispatch({ type: 'PAUSE', now: performance.now() })}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--color-lx-elevated)',
            border: '1px solid var(--color-lx-border)',
            color: 'var(--color-lx-text-secondary)',
            cursor: 'pointer', flexShrink: 0,
          }}
          aria-label="Pause game"
        >
          <Pause size={16} />
        </button>

        {/* Timer ring (manual SVG ring, proportional to timerPct) */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <svg width={64} height={64} style={{ transform: 'rotate(-90deg)' }}>
            <circle cx={32} cy={32} r={26} fill="none" strokeWidth={5} stroke="var(--color-lx-elevated)" />
            <circle
              cx={32} cy={32} r={26} fill="none" strokeWidth={5}
              stroke={isLowTime ? 'var(--color-lx-warning)' : 'var(--color-lx-accent-gold)'}
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 26}
              strokeDashoffset={2 * Math.PI * 26 * (1 - timerPct / 100)}
              style={{ transition: 'stroke 0.3s' }}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{
              fontFamily: SERIF, fontWeight: 700, fontSize: lxFs('1.1rem'),
              color: isLowTime ? 'var(--color-lx-warning)' : 'var(--color-lx-text-primary)',
              // CSS pulse at ≤5s — pure class, frozen state = opacity:1
            }} className={isLowTime && !reduce ? 'lx-timer-pulse' : undefined}>
              {remainSecs}
            </span>
          </div>
        </div>

        {/* Points + charge meter (streak) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            position: 'relative',
            fontFamily: SANS, fontSize: lxFs('0.82rem'), fontWeight: 700,
            color: 'var(--color-lx-accent-gold)',
          }}>
            <AnimatedNumber value={roundPoints} />
            <PointsFloat amount={floatingChip?.pts ?? 0} trigger={floatingChip?.id ?? 0} gold={floatingChip?.gold ?? false} />
          </span>
          <span
            key={meterShake}
            className={meterShake > 0 && !reduce ? 'lx-anim-shake' : undefined}
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
            aria-label={`Charge streak: ${streak}`}
          >
            <LexiArtwork path={`games/word-charge/${chargeAssetFor(streak)}.svg`} width={26} height={26} loading="eager" />
            <StreakChip count={streak} every={5} gold bonusLabel="Combo +3" />
          </span>
        </div>

        {/* Help icon */}
        <button
          className="lx-press"
          onClick={() => {
            dispatch({ type: 'PAUSE', now: performance.now() });
            setShowIntroOverlay(true);
          }}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--color-lx-elevated)',
            border: '1px solid var(--color-lx-border)',
            color: 'var(--color-lx-text-muted)',
            cursor: 'pointer', flexShrink: 0,
          }}
          aria-label="How to play"
        >
          <HelpCircle size={16} />
        </button>
      </div>

      {/* ── Progress dots + lives ─────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 10, marginBottom: '0.75rem', flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 3,
          flexWrap: 'wrap', flex: 1, minWidth: 0,
        }}>
        {words.slice(0, Math.min(words.length, 20)).map((_, i) => {
          const isAttempted = i < state.cardIndex;
          const isCurrent   = i === state.cardIndex;
          return (
            <div key={i} style={{
              width: 6,
              height: 6,
              transform: isCurrent ? 'scaleX(1.667)' : 'none',
              borderRadius: 3,
              background: isAttempted
                ? 'var(--color-lx-text-muted)'
                : isCurrent
                ? 'var(--color-lx-accent-gold)'
                : 'var(--color-lx-elevated)',
              transition: 'transform var(--lx-dur-quick) var(--lx-ease-out), background-color var(--lx-dur-quick) var(--lx-ease-out)',
              flexShrink: 0,
            }} />
          );
        })}
        {words.length > 20 && (
          <span style={{ fontFamily: SANS, fontSize: lxFs('0.6rem'), color: 'var(--color-lx-text-muted)' }}>
            +{words.length - 20}
          </span>
        )}
        </div>

        {/* Lives */}
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}
          aria-label={`Lives remaining: ${Math.max(0, lives)} of ${LIVES}`}
        >
          {Array.from({ length: LIVES }).map((_, i) => {
            const alive = i < lives;
            return (
              <Heart
                key={i}
                size={16}
                aria-hidden
                style={{ transition: 'opacity 0.2s ease' }}
                fill={alive ? 'var(--color-lx-text-primary)' : 'none'}
                color={alive ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-muted)'}
                strokeWidth={2}
              />
            );
          })}
        </div>
      </div>

      {/* ── Side rails ────────────────────────────────────────────────────── */}
      <div style={{
        position: 'relative', flex: 1, display: 'flex', alignItems: 'center',
      }}>
        {/* Ambient energy field — static gradient, intensity follows the streak */}
        <div aria-hidden style={{
          position: 'absolute', inset: '-8%', pointerEvents: 'none', zIndex: 0,
          background: 'radial-gradient(circle at 50% 46%, rgba(244,168,40,0.20) 0%, transparent 65%)',
          opacity: Math.min(streak, 8) / 8,
          transition: 'opacity var(--lx-dur-reward) var(--lx-ease-out)',
        }} />

        {/* Milestone surge banner */}
        <AnimatePresence>
          {surge && (
            <SurgeBanner
              key={surge.id}
              streak={surge.streak}
              reduce={reduce}
              onDone={() => setSurge(null)}
            />
          )}
        </AnimatePresence>

        {/* Left rail — Negative — blue */}
        <div style={{
          position: 'absolute', left: -16, top: 0, bottom: 0, width: 36,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          gap: 6, zIndex: 1,
        }}>
          <span style={{
            fontFamily: SANS, fontWeight: 800, fontSize: lxFs('1.2rem'),
            color: 'var(--color-lx-mastery-familiar)',
            opacity: 0.4,
          }}>−</span>
          <span style={{
            fontFamily: SANS, fontSize: lxFs('0.52rem'), fontWeight: 700,
            letterSpacing: '0.12em', textTransform: 'uppercase',
            color: 'var(--color-lx-mastery-familiar)',
            opacity: 0.4,
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
          }}>Negative</span>
        </div>

        {/* Card area */}
        <div
          ref={containerRef}
          style={{ flex: 1, position: 'relative', margin: '0 28px' }}
        >
          {currentWord && phase !== 'countdown' && (
            <motion.div
              key={cardKey}
              {...cardEnter(reduce)}
              style={{ position: 'relative', zIndex: 1 }}
            >
              <ChargeCard
                word={currentWord}
                containerWidth={containerW}
                onCommit={handleCommit}
                disabled={phase !== 'playing'}
              />
            </motion.div>
          )}
        </div>

        {/* Right rail — Positive — gold */}
        <div style={{
          position: 'absolute', right: -16, top: 0, bottom: 0, width: 36,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          gap: 6, zIndex: 1,
        }}>
          <span style={{
            fontFamily: SANS, fontWeight: 800, fontSize: lxFs('1.2rem'),
            color: 'var(--color-lx-accent-gold)',
            opacity: 0.4,
          }}>+</span>
          <span style={{
            fontFamily: SANS, fontSize: lxFs('0.52rem'), fontWeight: 700,
            letterSpacing: '0.12em', textTransform: 'uppercase',
            color: 'var(--color-lx-accent-gold)',
            opacity: 0.4,
            writingMode: 'vertical-rl',
          }}>Positive</span>
        </div>
      </div>

      {/* ── Bottom controls ────────────────────────────────────────────────── */}
      <div style={{
        flexShrink: 0, marginTop: '0.875rem',
        display: 'flex', flexDirection: 'column', gap: 8,
      }}>
        {/* Negative / Positive buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="lx-press lx-press-lg"
            onClick={() => handleCommit('negative')}
            disabled={phase !== 'playing'}
            style={{
              flex: 1, minHeight: 52,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              background: 'rgba(91,163,245,0.1)',
              border: '1px solid rgba(91,163,245,0.35)',
              borderRadius: 14,
              fontFamily: SANS, fontSize: lxFs('0.88rem'), fontWeight: 700,
              color: 'var(--color-lx-mastery-familiar)',
              cursor: phase === 'playing' ? 'pointer' : 'not-allowed',
              opacity: phase === 'playing' ? 1 : 0.4,
            }}
            aria-label="Negative (left arrow)"
          >
            − Negative
          </button>
          <button
            className="lx-press lx-press-lg"
            onClick={() => handleCommit('positive')}
            disabled={phase !== 'playing'}
            style={{
              flex: 1, minHeight: 52,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              background: 'rgba(244,168,40,0.1)',
              border: '1px solid rgba(244,168,40,0.35)',
              borderRadius: 14,
              fontFamily: SANS, fontSize: lxFs('0.88rem'), fontWeight: 700,
              color: 'var(--color-lx-accent-gold)',
              cursor: phase === 'playing' ? 'pointer' : 'not-allowed',
              opacity: phase === 'playing' ? 1 : 0.4,
            }}
            aria-label="Positive (right arrow)"
          >
            + Positive
          </button>
        </div>

        {/* Help button */}
        <button
          className="lx-press"
          onClick={() => { if (phase === 'playing') dispatch({ type: 'OPEN_HELP', now: performance.now() }); }}
          disabled={phase !== 'playing'}
          style={{
            width: '100%', minHeight: 44,
            background: 'none', border: 'none',
            fontFamily: SANS, fontSize: lxFs('0.78rem'),
            color: phase === 'playing' ? 'var(--color-lx-text-muted)' : 'transparent',
            cursor: phase === 'playing' ? 'pointer' : 'default',
          }}
        >
          Not sure?
        </button>
      </div>

      {/* ── Final-seconds crimson vignette (static per-second, stall-safe) ─── */}
      {phase === 'playing' && isLowTime && remainSecs > 0 && (
        <div aria-hidden style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40,
          boxShadow: 'none',
        }} />
      )}

      {/* ── CSS keyframes for timer pulse and shimmer ─────────── */}
      <style>{`
        @keyframes lx-timer-pulse {
          0%, 100% { opacity: 1; }
          45%       { opacity: 0.45; }
        }
        .lx-timer-pulse {
          animation: lx-timer-pulse 0.9s ease-in-out infinite;
        }
        @keyframes shimmer {
          0%   { background-position: -200% 0; }
          100% { background-position:  200% 0; }
        }
      `}</style>
    </div>
  );
}
