'use client';

/**
 * LexiCore motion tokens for framer-motion. Mirrors the --lx-dur-* / --lx-ease-* CSS vars in globals.css.
 * Spec: design-lab/lexicore/C/MOTION-TOKENS.md ("rise and settle").
 *
 * Rules: animate transform and opacity only; show final values from frame 0; one celebration at a time.
 * framer-motion 12.x runs x/y/scale shorthands on the main thread, so motion that plays while the page
 * is busy (route change, data load, submit) should prefer the CSS classes (lx-anim-*) or `transform` strings.
 */
import { useLexiAccessibility } from '@/hooks/useLexiAccessibility';

/** Durations in seconds (framer-motion units). */
export const DUR = { press: 0.1, quick: 0.16, base: 0.24, sheet: 0.32, sheetOut: 0.22, reward: 0.48, celebrate: 0.9 } as const;

export const EASE = {
  out:   [0.23, 1, 0.32, 1],
  sheet: [0.32, 0.72, 0, 1],
  pop:   [0.34, 1.56, 0.64, 1],
} as const;

export const SPRING = {
  press: { type: 'spring', stiffness: 600, damping: 32 },
  pop:   { type: 'spring', stiffness: 420, damping: 18 },
} as const;

export const T = {
  quick:    { duration: DUR.quick, ease: EASE.out },
  base:     { duration: DUR.base, ease: EASE.out },
  reduced:  { duration: 0.12, ease: 'easeOut' },
  sheetIn:  { duration: DUR.sheet, ease: EASE.sheet },
  sheetOut: { duration: DUR.sheetOut, ease: EASE.out },
} as const;

/** 40ms per item, capped so item 6+ arrives with item 5. */
export const staggerDelay = (i: number) => Math.min(i, 4) * 0.04;

/** LexiCore's reduce-motion state (in-app toggle, falling back to the OS setting). */
export function useLxReducedMotion(): boolean {
  return useLexiAccessibility().reduceMotion;
}

/** Rise and settle: short opacity + 8px rise. Reduced: opacity only. */
export function riseIn(reduced: boolean, delay = 0) {
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { ...T.reduced, delay } }
    : { initial: { opacity: 0, transform: 'translateY(8px)' }, animate: { opacity: 1, transform: 'translateY(0px)' }, transition: { ...T.quick, delay } };
}

/** Card forward/back (C5): enter-only, 12px in the travel direction. Use without an exit + no mode="wait". */
export function cardEnter(reduced: boolean, dir: 1 | -1 = 1) {
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.08 } }
    : { initial: { opacity: 0, transform: `translateX(${12 * dir}px)` }, animate: { opacity: 1, transform: 'translateX(0px)' }, transition: T.quick };
}

/** Bottom sheet (C7): slides up 320ms on the sheet curve, closes 220ms. Reduced: fade. */
export function sheetMotion(reduced: boolean) {
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: T.reduced }, exit: { opacity: 0, transition: T.reduced } }
    : {
        initial: { transform: 'translateY(100%)' },
        animate: { transform: 'translateY(0%)', transition: T.sheetIn },
        exit:    { transform: 'translateY(100%)', transition: T.sheetOut },
      };
}

/** Centered modal: rises 12px with a fade. */
export function modalMotion(reduced: boolean) {
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: T.reduced }, exit: { opacity: 0, transition: T.reduced } }
    : {
        initial: { opacity: 0, transform: 'translateY(12px)' },
        animate: { opacity: 1, transform: 'translateY(0px)', transition: { duration: DUR.base, ease: EASE.out } },
        exit:    { opacity: 0, transform: 'translateY(8px)', transition: T.quick },
      };
}

export const scrimMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: T.quick },
  exit:    { opacity: 0, transition: T.quick },
} as const;
