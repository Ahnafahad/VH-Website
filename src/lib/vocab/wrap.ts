/**
 * LexiCore Wrap — a short (7-screen), vocabulary-only story in LexiCore's own
 * design. It opens by itself whenever a learner enters LexiCore during the
 * window below. Its closing letter is TEMPLATED (no AI): picked by archetype
 * and filled with the learner's own numbers and words.
 *
 * Screens: 1 intro · 2 guess → words mastered · 3 hard-won word · 4–5 two
 * highlights · 6 archetype · 7 letter.
 */

import type { RawStats } from '@/lib/wrap/stats';
import { fmt, hourBucket, hourLabel, peakHour, tier, vocabCards } from '@/lib/wrap/build';
import type { WrapCard } from '@/lib/wrap/types';

/** Asia/Dhaka. Opens automatically inside this window; staff can preview any time. */
export const LEXI_WRAP_START = Date.parse('2026-12-04T00:00:00+06:00');
export const LEXI_WRAP_END = Date.parse('2026-12-05T18:00:00+06:00');
export const isLexiWrapLive = (now = Date.now()) => now >= LEXI_WRAP_START && now < LEXI_WRAP_END;

export type LexiArchetypeId = 'wordsmith' | 'streakkeeper' | 'sharpshooter' | 'player' | 'climber' | 'nightowl';

export interface LexiWrap {
  screens: 7;
  firstName: string;
  mastered: number;
  /** Their strongest words, for the word cascade. */
  words: string[];
  hardest: { word: string; misses: number } | null;
  /** Shown when there is no hard-won word: their quiz count. */
  answered: number;
  highlights: WrapCard[];
  archetype: { id: LexiArchetypeId; name: string; line: string; traits: string[] };
  letter: string;
}

const LEXI_ARCHETYPES: Record<LexiArchetypeId, { name: string; line: string }> = {
  wordsmith: { name: 'The Wordsmith', line: 'Words stick to you. You collect them like other people collect photos.' },
  streakkeeper: { name: 'The Streak Keeper', line: 'A few words a day, every day. That\'s how vocabularies are really built.' },
  sharpshooter: { name: 'The Sharpshooter', line: 'When you pick an answer, you usually mean it. Fewer guesses, more hits.' },
  player: { name: 'The Player', line: 'You turned words into a game, and then you kept winning it.' },
  climber: { name: 'The Comeback Kid', line: 'Words that beat you once didn\'t get to beat you twice.' },
  nightowl: { name: 'The Night Reader', line: 'When the house goes quiet, the words come out.' },
};

/** Enough activity to make a wrap that feels earned. */
export function lexiEligible(s: RawStats): boolean {
  return s.vocab.mastered >= 5 || s.vocab.quizAnswered >= 10;
}

function chooseLexiArchetype(s: RawStats): LexiArchetypeId {
  const v = s.vocab;
  const acc = v.quizAnswered >= 30 ? (v.quizCorrect / v.quizAnswered) * 100 : 0;
  const ph = peakHour(s.activity.byHour);
  const late = ph !== null && (ph >= 22 || ph < 4) && s.activity.total >= 30;
  const scores: [LexiArchetypeId, number][] = [
    ['wordsmith', tier(v.mastered, [20, 150, 400])],
    ['streakkeeper', tier(v.longestStreak, [5, 14, 30])],
    ['sharpshooter', tier(acc, [75, 85, 92])],
    ['player', tier(v.games, [10, 40, 120])],
    ['climber', tier(v.hardWon, [5, 15, 40]) * 0.9],
    ['nightowl', late ? 0.6 : 0],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0 ? scores[0][0] : 'wordsmith';
}

function highlights(s: RawStats): WrapCard[] {
  const pool = vocabCards(s).filter(c => c.id !== 'mastered' && c.id !== 'hardWon');
  const ph = peakHour(s.activity.byHour);
  if (ph !== null && s.activity.total >= 30) {
    pool.push({
      id: 'peakHour', area: 'habits', visual: 'clock', mark: 'lexicore', eyebrow: 'Your hour',
      value: hourLabel(ph), numeric: ph, headline: 'is when the words came easiest to you.', score: 0.35,
      guess: { question: 'When do you think you practised the most?', answer: hourBucket(ph), options: ['Morning', 'Afternoon', 'Evening', 'Late night'] },
    });
  }
  const picked = pool.filter(c => c.score > 0).sort((a, b) => b.score - a.score).slice(0, 2);
  if (picked.length < 2 && s.vocab.quizAnswered > 0) {
    picked.push({
      id: 'answered', area: 'lexicore', visual: 'count', mark: 'lexicore', eyebrow: 'Quiz answers',
      value: fmt(s.vocab.quizAnswered), numeric: s.vocab.quizAnswered, headline: 'quiz answers given. Every one of them a rep.', score: 0.2,
    });
  }
  // Only one interactive moment besides the opening guess.
  return picked.slice(0, 2).sort((a, b) => a.score - b.score).map((c, i) => (i === 0 ? c : { ...c, guess: undefined }));
}

/** Templated letter, LexiCore's voice ("L"), different opening per archetype. */
export function lexiLetter(s: RawStats, id: LexiArchetypeId, examBound: boolean): string {
  const v = s.vocab;
  const name = s.firstName;
  const word = v.hardest?.word ?? v.words[0];
  const opener: Record<LexiArchetypeId, string> = {
    wordsmith: `${name}, ${fmt(v.mastered)} words. That's not a number we hand out. You built it, card by card.`,
    streakkeeper: `${name}, ${v.longestStreak} days in a row. Most people stop at three. You didn't.`,
    sharpshooter: `${name}, you answered ${fmt(v.quizAnswered)} questions, and you meant almost every one of them.`,
    player: `${name}, ${fmt(v.games)} rounds of word games. You made this fun, and that's exactly why it stuck.`,
    climber: `${name}, ${v.hardWon} words beat you at first. Then you came back, and they didn't beat you again.`,
    nightowl: `${name}, so many of your words were learned late at night, while everyone else was asleep. We noticed.`,
  };
  const middle = word
    ? `Somewhere in there is "${word}". You know it now. It's yours, and it's coming with you.`
    : `Every word you learned here is yours now, and it's coming with you.`;
  const close = examBound
    ? `Whatever the exam puts in front of you, read slowly and trust what you know. Do your best. That's enough.`
    : `Keep going at your own pace. A few words a day is how this was always meant to work.`;
  return `${opener[id]}\n\n${middle}\n\n${close}\n\n— L, with the BTH team`;
}

export function buildLexiWrap(s: RawStats, opts: { examBound?: boolean } = {}): LexiWrap {
  const id = chooseLexiArchetype(s);
  const hl = highlights(s);
  return {
    screens: 7,
    firstName: s.firstName,
    mastered: s.vocab.mastered,
    words: s.vocab.words,
    hardest: s.vocab.hardest,
    answered: s.vocab.quizAnswered,
    highlights: hl,
    archetype: {
      id, ...LEXI_ARCHETYPES[id],
      traits: [
        `${fmt(s.vocab.mastered)} words`,
        ...(s.vocab.longestStreak >= 3 ? [`${s.vocab.longestStreak}-day streak`] : []),
        ...hl.map(c => `${c.value} ${c.eyebrow.toLowerCase()}`),
      ].slice(0, 3),
    },
    letter: lexiLetter(s, id, opts.examBound ?? false),
  };
}
