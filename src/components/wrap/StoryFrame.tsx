'use client';

/**
 * Shared Spotify-Wrapped-style story player used by the BTH Wrap and the
 * LexiCore Wrap. Tap right → next, tap left → back, hold → pause, arrows /
 * space / Esc on desktop. Screens with no `duration` wait for the student
 * (guesses, the reading, the letter). On desktop the story sits in a centred
 * 9:16 frame; on phones it fills the screen.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { readHapticsPref, vibrate, type HapticEvent } from '@/lib/vocab/haptics';
import { StoryMusic } from './music';

export interface StoryApi {
  index: number;
  next: () => void;
  prev: () => void;
  goTo: (i: number) => void;
  /** Feedback for a reveal moment: chime + duck + haptic. */
  reveal: () => void;
  success: () => void;
  tap: () => void;
  /** Starts the soundtrack (must be called from a tap). */
  startSound: () => Promise<void>;
  soundOn: boolean;
  reducedMotion: boolean;
}

export interface StoryScreen {
  key: string;
  /** Seconds before auto-advance; omit to wait for the student. */
  duration?: number;
  background: string;
  ink: string;
  render: (api: StoryApi) => ReactNode;
}

interface Props {
  screens: StoryScreen[];
  preset: 'bth' | 'lexi';
  /** Small brand mark at the top-left. */
  mark: ReactNode;
  /** Colour around the frame on desktop. */
  backdrop: string;
  /** Index from which the header/progress are shown (the start gate hides them). */
  chromeFrom?: number;
  onClose: () => void;
  className?: string;
}

const HOLD_MS = 260;

export default function StoryFrame({ screens, preset, mark, backdrop, chromeFrom = 1, onClose, className }: Props) {
  const reducedMotion = !!useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const music = useMemo(() => new StoryMusic(preset), [preset]);
  const haptics = useRef(true);
  const fill = useRef<(HTMLSpanElement | null)[]>([]);
  const elapsed = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  useEffect(() => { haptics.current = readHapticsPref(); }, []);
  useEffect(() => () => music.stop(), [music]);

  const buzz = useCallback((e: HapticEvent) => vibrate(e, haptics.current), []);

  const goTo = useCallback((i: number) => {
    const n = Math.max(0, Math.min(screens.length - 1, i));
    elapsed.current = 0;
    setIndex(n);
    setPaused(false);
  }, [screens.length]);

  const indexRef = useRef(0);
  indexRef.current = index;

  const next = useCallback(() => {
    const i = indexRef.current;
    if (i >= screens.length - 1) return;
    elapsed.current = 0;
    setIndex(i + 1);
    music.sfx('tick');
    buzz('tap');
  }, [screens.length, music, buzz]);

  const prev = useCallback(() => {
    if (indexRef.current === 0) return;
    elapsed.current = 0;
    setIndex(indexRef.current - 1);
    buzz('back');
  }, [buzz]);

  const startSound = useCallback(async () => {
    const ok = await music.start();
    setSoundOn(ok);
  }, [music]);

  const api: StoryApi = useMemo(() => ({
    index, next, prev, goTo, startSound, soundOn, reducedMotion,
    reveal: () => { music.duck(); music.sfx('reveal'); buzz('correct'); },
    success: () => { music.sfx('success'); buzz('complete'); },
    tap: () => buzz('select'),
  }), [index, next, prev, goTo, startSound, soundOn, reducedMotion, music, buzz]);

  // Progress + auto-advance. Bars are written directly to the DOM each frame (no re-render).
  const screen = screens[index];
  useEffect(() => {
    let raf = 0, last = performance.now();
    const dur = screen.duration ? screen.duration * 1000 : 0;
    const loop = (now: number) => {
      const dt = now - last; last = now;
      if (!paused && dur && !document.hidden) elapsed.current += dt;
      fill.current.forEach((el, k) => {
        if (!el) return;
        const p = k < index ? 1 : k > index ? 0 : dur ? Math.min(1, elapsed.current / dur) : 0;
        el.style.transform = `scaleX(${p})`;
      });
      if (dur && elapsed.current >= dur) { next(); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [index, paused, screen.duration, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); if (screen.duration) next(); }
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onClose, screen.duration]);

  // Lock page scroll underneath.
  useEffect(() => {
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = o; };
  }, []);

  const interactive = (t: EventTarget | null) => !!(t as HTMLElement)?.closest?.('button, input, a, [data-interactive]');

  const onPointerDown = (e: React.PointerEvent) => {
    if (interactive(e.target)) return;
    held.current = false;
    holdTimer.current = setTimeout(() => { held.current = true; setPaused(true); }, HOLD_MS);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (interactive(e.target)) return;
    if (held.current) { held.current = false; setPaused(false); return; }
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) prev();
    else if (screen.duration) next(); // waiting screens advance through their own controls
  };

  const showChrome = index >= chromeFrom;

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center gap-8 ${className ?? ''}`}
      style={{ background: backdrop }}
      role="dialog"
      aria-modal="true"
      aria-label="Your wrap"
    >
      {/* Desktop side arrows */}
      <button
        type="button" onClick={prev} aria-label="Previous"
        className="hidden sm:grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors disabled:opacity-30"
        disabled={index === 0}
      ><ChevronLeft className="h-6 w-6" /></button>

      <div
        className="relative h-[100dvh] w-full overflow-hidden select-none sm:h-[min(92dvh,900px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] sm:shadow-[0_40px_120px_-30px_rgba(0,0,0,.8)]"
        style={{ background: screen.background, color: screen.ink, transition: 'background .6s ease, color .4s ease', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { if (holdTimer.current) clearTimeout(holdTimer.current); setPaused(false); }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={screen.key}
            className="absolute inset-0"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {screen.render(api)}
          </motion.div>
        </AnimatePresence>

        {showChrome && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(10px,env(safe-area-inset-top))]">
            <div className="flex gap-1" aria-hidden="true">
              {screens.slice(chromeFrom).map((s, k) => (
                <span key={s.key} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: 'currentColor', opacity: 0.28 }}>
                  <span
                    ref={el => { fill.current[k + chromeFrom] = el; }}
                    className="block h-full w-full origin-left rounded-full"
                    style={{ background: 'currentColor', transform: 'scaleX(0)', opacity: 1 }}
                  />
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <div className="pointer-events-auto">{mark}</div>
              <div className="pointer-events-auto flex gap-1.5">
                <IconBtn label={soundOn ? 'Turn sound off' : 'Turn sound on'} onClick={() => { if (soundOn) { music.stop(); setSoundOn(false); } else { void startSound(); } }}>
                  {soundOn ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
                </IconBtn>
                {screen.duration ? (
                  <IconBtn label={paused ? 'Play' : 'Pause'} onClick={() => setPaused(p => !p)}>
                    {paused ? <Play className="h-[18px] w-[18px]" /> : <Pause className="h-[18px] w-[18px]" />}
                  </IconBtn>
                ) : null}
                <IconBtn label="Close" onClick={onClose}><X className="h-[18px] w-[18px]" /></IconBtn>
              </div>
            </div>
          </div>
        )}
        {!showChrome && (
          <div className="absolute right-3 top-[max(12px,env(safe-area-inset-top))] z-20">
            <IconBtn label="Close" onClick={onClose}><X className="h-[18px] w-[18px]" /></IconBtn>
          </div>
        )}
      </div>

      <button
        type="button" onClick={next} aria-label="Next"
        className="hidden sm:grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors disabled:opacity-30"
        disabled={index === screens.length - 1 || !screen.duration}
      ><ChevronRight className="h-6 w-6" /></button>
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button" aria-label={label} onClick={onClick}
      className="grid h-10 w-10 place-items-center rounded-full bg-black/20 backdrop-blur-sm transition-colors hover:bg-black/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >{children}</button>
  );
}
