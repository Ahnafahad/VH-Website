/**
 * BTH Wrap — a Spotify-Wrapped-style story of a student's year on VH, shown the
 * night before the IBA exam. Strengths only: a feature that would read as a low
 * point is never a candidate (see build.ts).
 */

export type WrapKind = 'iba' | 'lexicore';
export type WrapArea = 'mocks' | 'math' | 'english' | 'classes' | 'lexicore' | 'habits';

/** How the client draws the card's hero. Each maps to one visual in components/wrap/Visuals.tsx. */
export type WrapVisual =
  | 'rank'      // big "#n" inside a stamp / podium
  | 'count'     // big counting number
  | 'climb'     // line rising through a series
  | 'ring'      // percentage ring
  | 'stack'     // stacked word slabs (labels)
  | 'bars'      // bar race (series + labels)
  | 'tiles'     // grid of tiles, `numeric` of them lit
  | 'clock'     // dial pointing at an hour
  | 'word';     // one huge word

export interface WrapGuess {
  question: string;
  options: string[];
  answer: string;
}

export interface WrapCard {
  id: string;
  area: WrapArea;
  visual: WrapVisual;
  /** Product mark shown at the top of the card. */
  mark: 'bth' | 'mocks' | 'marathon' | 'redline' | 'lexicore' | 'classes' | 'essays' | 'workbook' | 'reading' | 'journey';
  eyebrow: string;
  value: string;
  /** For count-up animation; the client formats it with prefix/suffix. */
  numeric?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  headline: string;
  detail?: string;
  /** The fact as one natural sentence (for the letter), when `value + headline` doesn't read well. */
  say?: string;
  series?: number[];
  labels?: string[];
  guess?: WrapGuess;
  /** 0..1 strength used for selection and ordering. */
  score: number;
}

export type ArchetypeId =
  | 'topper' | 'climber' | 'marathoner' | 'sharpshooter' | 'wordsmith'
  | 'frontbencher' | 'nightowl' | 'allrounder' | 'streakkeeper' | 'player';

export interface WrapArchetype {
  id: ArchetypeId;
  name: string;
  line: string;
  traits: string[];
}

export interface Wrap {
  kind: WrapKind;
  firstName: string;
  avatarUrl: string | null;
  /** Total questions answered across VH — drives the opening guess. */
  totalQuestions: number;
  cards: WrapCard[];
  reading: { setup: string; statement: string; opener: string };
  archetype: WrapArchetype;
  letter: string;
  summary: { label: string; value: string }[];
}
