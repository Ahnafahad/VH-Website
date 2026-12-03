/**
 * Turns RawStats into the IBA (central) wrap: every feature becomes a candidate
 * card only if it is a genuine strength, then the student's 12 strongest are
 * picked (max 4 per area), ordered to build up, and given an archetype and a
 * "how did you know?" reading. Pure — unit-tested in __tests__/build.test.ts.
 */

import type { RawStats, MockStat } from './stats';
import type { ArchetypeId, Wrap, WrapArchetype, WrapArea, WrapCard } from './types';

export const PICK = 12;
const AREA_CAP = 4;
const MAX_GUESSES = 2;
/** Fewer takers than this and a rank says little — don't show it. */
const MIN_TAKERS = 5;

// ─── helpers ─────────────────────────────────────────────────────────────────

export const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/** 0 below the floor; 0.4→0.7→1.0 across three thresholds. */
export function tier(v: number, [a, b, c]: [number, number, number]): number {
  if (!(v >= a)) return 0;
  if (v < b) return 0.4 + 0.3 * ((v - a) / (b - a));
  if (v < c) return 0.7 + 0.3 * ((v - b) / (c - b));
  return 1;
}

/** Share of the cohort at or below this rank: #1 of 40 → 1, #40 of 40 → ~0. */
const rankPct = (rank: number, takers: number) => (takers > 0 ? 1 - (rank - 1) / takers : 0);
const isTopQuarter = (rank: number, takers: number) => rank <= Math.max(1, Math.ceil(takers / 4));

export interface DayRuns { longest: number; average: number; activeDays: number }

/** Consecutive-day runs from sorted YYYY-MM-DD strings. Average counts runs of 2+ days only. */
export function dayRuns(days: string[]): DayRuns {
  const ts = days.map(d => Date.parse(`${d}T00:00:00Z`) / 86_400_000).filter(Number.isFinite).sort((a, b) => a - b);
  const runs: number[] = [];
  let run = 0;
  for (let i = 0; i < ts.length; i++) {
    run = i > 0 && ts[i] - ts[i - 1] === 1 ? run + 1 : 1;
    if (i === ts.length - 1 || ts[i + 1] - ts[i] !== 1) runs.push(run);
  }
  const multi = runs.filter(r => r >= 2);
  return {
    longest: runs.length ? Math.max(...runs) : 0,
    average: multi.length ? multi.reduce((s, r) => s + r, 0) / multi.length : 0,
    activeDays: ts.length,
  };
}

export function peakHour(byHour: number[]): number | null {
  const max = Math.max(...byHour);
  return max > 0 ? byHour.indexOf(max) : null;
}

export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
export const hourBucket = (h: number) => (h >= 5 && h < 12 ? 'Morning' : h >= 12 && h < 17 ? 'Afternoon' : h >= 17 && h < 22 ? 'Evening' : 'Late night');
const isLate = (h: number | null) => h !== null && (h >= 22 || h < 4);

export function dayLabel(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Three options including the answer, answer position varied but stable. */
function options(answer: string, others: string[]): string[] {
  const pool = [...new Set(others.filter(o => o && o !== answer))].slice(0, 2);
  const out = [...pool];
  out.splice(answer.length % (pool.length + 1), 0, answer);
  return out;
}

// ─── candidates ──────────────────────────────────────────────────────────────

type C = WrapCard;

function mockCards(tests: MockStat[]): C[] {
  const out: C[] = [];
  const mocks = tests.filter(t => t.isMock);
  const ranked = mocks.filter(t => t.takers >= MIN_TAKERS);

  if (ranked.length >= 2) {
    const avgRank = ranked.reduce((s, t) => s + t.rank, 0) / ranked.length;
    const avgPct = ranked.reduce((s, t) => s + rankPct(t.rank, t.takers), 0) / ranked.length;
    if (avgPct >= 0.6) {
      out.push({
        id: 'avgRank', area: 'mocks', visual: 'rank', mark: 'mocks', eyebrow: 'Average mock rank',
        value: `#${fmt(avgRank, avgRank % 1 === 0 ? 0 : 1)}`, numeric: avgRank, decimals: avgRank % 1 === 0 ? 0 : 1, prefix: '#',
        headline: `was your average rank across ${ranked.length} mocks.`,
        detail: avgRank <= 3 ? 'Almost always on the podium.' : avgRank <= 10 ? 'Mock after mock, near the very top.' : 'Consistently ahead of the pack.',
        score: Math.min(1, avgPct + 0.05),
        guess: { question: 'Where do you think your average mock rank landed?', answer: avgBucket(avgRank), options: ['Top 3', 'Top 10', 'Top 20', 'Top 40'] },
      });
    }
  }

  const best = [...ranked].sort((a, b) => rankPct(b.rank, b.takers) - rankPct(a.rank, a.takers) || a.rank - b.rank)[0];
  if (best && (best.rank <= 3 || isTopQuarter(best.rank, best.takers))) {
    out.push({
      id: 'bestRank', area: 'mocks', visual: 'rank', mark: 'mocks', eyebrow: 'Best mock rank',
      value: `#${best.rank}`, numeric: best.rank, prefix: '#',
      headline: `in ${best.title}.`,
      detail: best.rank === 1 ? 'Top of the whole batch.' : best.rank <= 3 ? 'On the podium.' : 'Right up there with the best.',
      score: rankPct(best.rank, best.takers),
    });
  }

  const topQ = ranked.filter(t => isTopQuarter(t.rank, t.takers)).length;
  if (topQ >= 2) {
    out.push({
      id: 'topQuarter', area: 'mocks', visual: 'tiles', mark: 'mocks', eyebrow: 'Top-quarter finishes',
      value: String(topQ), numeric: topQ,
      headline: `mocks where you finished in the top quarter.`,
      labels: mocks.map(t => t.title), series: mocks.map(t => (t.takers >= MIN_TAKERS && isTopQuarter(t.rank, t.takers) ? 1 : 0)),
      score: tier(topQ, [2, 4, 6]),
    });
  }

  const toppers = ranked.flatMap(t => t.sections.filter(s => s.rank <= 3).map(s => ({ ...s, test: t.title })))
    .sort((a, b) => a.rank - b.rank || b.percentage - a.percentage);
  if (toppers.length) {
    const t = toppers[0];
    out.push({
      id: 'sectionTopper', area: 'mocks', visual: 'word', mark: 'mocks', eyebrow: 'Section topper',
      value: t.title,
      headline: `#${t.rank} in the batch for ${t.title}, ${t.test}.`,
      say: `You were #${t.rank} in the batch for ${t.title} in ${t.test}`,
      detail: toppers.length > 1 ? `You did it ${toppers.length} times this year.` : undefined,
      score: t.rank === 1 ? 0.95 : t.rank === 2 ? 0.85 : 0.75,
    });
  }

  if (mocks.length >= 2) {
    const first = mocks[0];
    const bestAfter = mocks.slice(1).reduce((m, t) => (t.score > m.score ? t : m), mocks[1]);
    const gain = bestAfter.score - first.score;
    if (gain >= Math.max(5, first.totalMarks * 0.05)) {
      out.push({
        id: 'climb', area: 'mocks', visual: 'climb', mark: 'mocks', eyebrow: 'The climb',
        value: `+${fmt(gain, gain % 1 ? 2 : 0)}`, numeric: gain, decimals: gain % 1 ? 2 : 0, prefix: '+',
        headline: `marks from ${first.title} to ${bestAfter.title}.`,
        detail: `${fmt(first.score, first.score % 1 ? 2 : 0)} → ${fmt(bestAfter.score, bestAfter.score % 1 ? 2 : 0)}`,
        series: mocks.map(t => t.score), labels: mocks.map(t => t.title),
        score: tier(gain, [5, 12, 25]),
      });
    }
  }

  if (mocks.length) {
    const pb = mocks.reduce((m, t) => (t.score > m.score ? t : m), mocks[0]);
    out.push({
      id: 'personalBest', area: 'mocks', visual: 'count', mark: 'mocks', eyebrow: 'Personal best',
      value: fmt(pb.score, pb.score % 1 ? 2 : 0), numeric: pb.score, decimals: pb.score % 1 ? 2 : 0,
      headline: `your best mock score, in ${pb.title}.`,
      score: 0.3 + 0.4 * rankPct(pb.rank, pb.takers),
    });
  }

  if (mocks.length >= 2) {
    out.push({
      id: 'mocksTaken', area: 'mocks', visual: 'tiles', mark: 'mocks', eyebrow: 'Mocks taken',
      value: String(mocks.length), numeric: mocks.length,
      headline: 'full mocks, under real exam conditions.',
      labels: mocks.map(t => t.title), series: mocks.map(() => 1),
      score: tier(mocks.length, [2, 5, 8]) * 0.8,
    });
  }

  const bySection = new Map<string, number[]>();
  for (const t of mocks) for (const s of t.sections) bySection.set(s.title, [...(bySection.get(s.title) ?? []), s.percentage]);
  const sectionAvgs = [...bySection].map(([title, ps]) => ({ title, avg: ps.reduce((a, b) => a + b, 0) / ps.length }))
    .sort((a, b) => b.avg - a.avg);
  if (sectionAvgs[0] && sectionAvgs[0].avg >= 55) {
    const s = sectionAvgs[0];
    out.push({
      id: 'bestSection', area: 'mocks', visual: 'ring', mark: 'mocks', eyebrow: 'Strongest section',
      value: `${Math.round(s.avg)}%`, numeric: Math.round(s.avg), suffix: '%',
      headline: `${s.title} was your strongest section.`,
      say: `${s.title} was your strongest section, at ${Math.round(s.avg)}% across your mocks`,
      detail: 'Your average score there, across every mock.',
      score: tier(s.avg, [55, 70, 85]),
      guess: sectionAvgs.length >= 2
        ? { question: 'Which section do you think was your strongest?', answer: s.title, options: options(s.title, sectionAvgs.slice(1).map(x => x.title)) }
        : undefined,
    });
  }

  const classTests = tests.filter(t => !t.isMock).length;
  if (classTests >= 3) {
    out.push({
      id: 'classTests', area: 'mocks', visual: 'count', mark: 'mocks', eyebrow: 'Tests',
      value: String(classTests), numeric: classTests,
      headline: 'class tests sat, on top of the mocks.',
      score: tier(classTests, [3, 8, 15]) * 0.8,
    });
  }
  return out;
}

function avgBucket(r: number) { return r <= 3 ? 'Top 3' : r <= 10 ? 'Top 10' : r <= 20 ? 'Top 20' : 'Top 40'; }

function otherCards(s: RawStats): C[] {
  const out: C[] = [];
  const add = (c: C) => { if (c.score > 0) out.push(c); };

  if (s.journey.done) add({
    id: 'journey', area: 'mocks', visual: 'count', mark: 'journey', eyebrow: 'Exorcise the Past',
    value: fmt(s.journey.questions), numeric: s.journey.questions,
    headline: 'past IBA questions, faced and finished.', score: 0.65,
  });

  // ── Math ──
  const m = s.marathon;
  add({
    id: 'marathonDays', area: 'math', visual: 'tiles', mark: 'marathon', eyebrow: 'Math Marathon',
    value: String(m.days), numeric: m.days, headline: 'marathon days, finished start to end.',
    series: Array.from({ length: Math.min(m.days, 30) }, () => 1), score: tier(m.days, [3, 10, 20]),
  });
  const mAcc = pct(m.correct, m.answered);
  add({
    id: 'marathonCorrect', area: 'math', visual: 'count', mark: 'marathon', eyebrow: 'Math Marathon',
    value: fmt(m.correct), numeric: m.correct, headline: 'math questions, answered right.',
    detail: mAcc >= 70 ? `${mAcc}% accuracy along the way.` : undefined, score: tier(m.correct, [60, 300, 900]),
  });
  const chapters = m.chapters.filter(c => c.answered >= 20).map(c => ({ ...c, p: pct(c.correct, c.answered) })).sort((a, b) => b.p - a.p);
  if (chapters[0] && chapters[0].p >= 70) add({
    id: 'marathonChapter', area: 'math', visual: 'word', mark: 'marathon', eyebrow: 'Strongest chapter',
    value: chapters[0].title, headline: `${chapters[0].p}% right across ${fmt(chapters[0].answered)} questions.`,
    say: `${chapters[0].title} became your strongest Marathon chapter, ${chapters[0].p}% right`,
    score: tier(chapters[0].p, [70, 80, 90]),
    guess: chapters.length >= 3 ? { question: 'Which Marathon chapter do you think was your strongest?', answer: chapters[0].title, options: options(chapters[0].title, chapters.slice(1).map(c => c.title)) } : undefined,
  });
  if (m.rank !== null && m.participants >= MIN_TAKERS && (m.rank <= 3 || isTopQuarter(m.rank, m.participants))) add({
    id: 'marathonRank', area: 'math', visual: 'rank', mark: 'marathon', eyebrow: 'Marathon rank',
    value: `#${m.rank}`, numeric: m.rank, prefix: '#', headline: 'on the Math Marathon board.',
    detail: m.rank === 1 ? 'Nobody solved more.' : undefined, score: rankPct(m.rank, m.participants),
  });
  const w = s.workbook;
  add({
    id: 'workbook', area: 'math', visual: 'bars', mark: 'workbook', eyebrow: 'Workbook',
    value: fmt(w.mcqs), numeric: w.mcqs, headline: 'workbook questions worked through.',
    detail: w.chaptersDone >= 2 ? `${w.chaptersDone} chapters finished.` : undefined,
    score: tier(w.mcqs, [30, 150, 400]),
  });

  // ── English ──
  const r = s.redline;
  add({
    id: 'redlineLevels', area: 'english', visual: 'tiles', mark: 'redline', eyebrow: 'Redline',
    value: String(r.levels), numeric: r.levels, headline: 'levels of sentence correction cleared.',
    series: Array.from({ length: Math.min(r.levels, 30) }, () => 1), score: tier(r.levels, [2, 6, 12]),
  });
  const sureP = pct(r.sureCorrect, r.sure);
  if (r.sure >= 20) add({
    id: 'redlineSure', area: 'english', visual: 'ring', mark: 'redline', eyebrow: 'Sure and right',
    value: `${sureP}%`, numeric: sureP, suffix: '%', headline: 'When you said "sure", you were right.',
    say: `When you felt sure in Redline, you were right ${sureP}% of the time`,
    detail: 'Your instincts are better than you think.', score: tier(sureP, [75, 85, 93]),
  });
  const skills = r.skills.filter(k => k.answered >= 10).map(k => ({ ...k, p: pct(k.correct, k.answered) })).sort((a, b) => b.p - a.p);
  if (skills[0] && skills[0].p >= 70) add({
    id: 'redlineSkill', area: 'english', visual: 'word', mark: 'redline', eyebrow: 'Grammar strength',
    value: skills[0].label, headline: `${skills[0].p}% right across ${skills[0].answered} questions.`,
    say: `${skills[0].label} became your sharpest grammar skill, ${skills[0].p}% right`,
    score: tier(skills[0].p, [70, 82, 92]),
    guess: skills.length >= 3 ? { question: 'Which grammar skill do you think you were sharpest at?', answer: skills[0].label, options: options(skills[0].label, skills.slice(1).map(k => k.label)) } : undefined,
  });
  add({
    id: 'essays', area: 'english', visual: 'stack', mark: 'essays', eyebrow: 'Essays',
    value: String(s.essays.submitted), numeric: s.essays.submitted, headline: s.essays.submitted === 1 ? 'essay written, in your own words.' : 'essays written, in your own words.',
    detail: s.essays.bestTotal ? `Your best one scored ${fmt(s.essays.bestTotal, s.essays.bestTotal % 1 ? 1 : 0)}.` : undefined,
    labels: ['Introduction', 'Argument', 'Counterpoint', 'Conclusion'], score: tier(s.essays.submitted, [1, 3, 6]),
  });
  const rd = s.reading;
  if (rd.firstWpm !== null && rd.bestWpm !== null && rd.bestWpm - rd.firstWpm >= 10) {
    const gain = rd.bestWpm - rd.firstWpm;
    add({
      id: 'reading', area: 'english', visual: 'climb', mark: 'reading', eyebrow: 'Reading speed',
      value: `+${gain}`, numeric: gain, prefix: '+', headline: 'words per minute faster than your first test.',
      detail: `${rd.firstWpm} → ${rd.bestWpm} wpm`, series: [rd.firstWpm, rd.bestWpm], score: tier(gain, [10, 40, 80]),
    });
  } else if (rd.bestWpm !== null) add({
    id: 'reading', area: 'english', visual: 'count', mark: 'reading', eyebrow: 'Reading speed',
    value: String(rd.bestWpm), numeric: rd.bestWpm, headline: 'words per minute, your best reading speed.', score: tier(rd.bestWpm, [220, 300, 400]),
  });

  // ── Classes ──
  const cl = s.classes;
  const rate = pct(cl.attended, cl.held);
  add({
    id: 'attended', area: 'classes', visual: 'tiles', mark: 'classes', eyebrow: 'Classes',
    value: String(cl.attended), numeric: cl.attended, headline: 'classes. You were there for every one of them.',
    detail: rate >= 70 && cl.held > 0 ? `${Math.min(rate, 100)}% attendance.` : undefined,
    series: Array.from({ length: Math.min(cl.attended, 40) }, () => 1), score: tier(cl.attended, [5, 15, 30]),
  });
  const hwRate = pct(s.homework.submitted, s.homework.assigned);
  add({
    id: 'homework', area: 'classes', visual: 'stack', mark: 'classes', eyebrow: 'Homework',
    value: String(s.homework.submitted), numeric: s.homework.submitted, headline: 'pieces of homework handed in.',
    detail: hwRate >= 70 && s.homework.assigned > 0 ? `${Math.min(hwRate, 100)}% of everything set.` : undefined,
    labels: ['Submitted', 'Submitted', 'Submitted', 'Submitted'], score: tier(s.homework.submitted, [3, 10, 20]),
  });
  const hrs = s.recordings.seconds / 3600;
  add({
    id: 'recordings', area: 'classes', visual: 'count', mark: 'classes', eyebrow: 'Recordings',
    value: `${fmt(hrs, hrs < 10 ? 1 : 0)}h`, numeric: hrs, decimals: hrs < 10 ? 1 : 0, suffix: 'h',
    headline: 'of class recordings rewatched.', detail: s.recordings.finished >= 3 ? `${s.recordings.finished} watched all the way through.` : undefined,
    score: tier(hrs, [1, 5, 15]),
  });
  add({
    id: 'asked', area: 'classes', visual: 'stack', mark: 'classes', eyebrow: 'Questions asked',
    value: String(s.questionsAsked), numeric: s.questionsAsked, headline: s.questionsAsked === 1 ? 'question asked in class. It counted.' : 'questions asked in class. Curiosity counts.',
    labels: ['Why?', 'But what if…', 'Could you explain…', 'How?'], score: tier(s.questionsAsked, [1, 4, 10]),
  });

  out.push(...vocabCards(s));

  // ── Habits ──
  const hours = s.studySeconds / 3600;
  add({
    id: 'studyHours', area: 'habits', visual: 'count', mark: 'bth', eyebrow: 'Hours with us',
    value: fmt(hours), numeric: hours, headline: 'hours of real, measured study.',
    detail: 'Classes, mocks, marathons, recordings: every minute counted.', score: tier(hours, [5, 30, 100]),
  });
  const runs = dayRuns(s.activity.days.map(d => d.day));
  add({
    id: 'activeDays', area: 'habits', visual: 'tiles', mark: 'bth', eyebrow: 'Days you showed up',
    value: String(runs.activeDays), numeric: runs.activeDays, headline: 'different days you practised on VH.',
    series: Array.from({ length: Math.min(runs.activeDays, 60) }, () => 1), score: tier(runs.activeDays, [10, 40, 100]),
  });
  add({
    id: 'longestRun', area: 'habits', visual: 'tiles', mark: 'bth', eyebrow: 'Longest streak',
    value: String(runs.longest), numeric: runs.longest, suffix: ' days', headline: 'in a row, practising without a break.',
    detail: runs.average >= 2 ? `Your average streak was ${fmt(runs.average, 1)} days.` : undefined,
    series: Array.from({ length: Math.min(runs.longest, 42) }, () => 1), score: tier(runs.longest, [4, 10, 21]),
  });
  const ph = peakHour(s.activity.byHour);
  if (ph !== null && s.activity.total >= 50) {
    const bucket = hourBucket(ph);
    add({
      id: 'peakHour', area: 'habits', visual: 'clock', mark: 'bth', eyebrow: 'Your hour',
      value: hourLabel(ph), numeric: ph, headline: isLate(ph) ? 'was your hour. When the house went quiet, you got to work.' : 'was your favourite hour to study.',
      score: isLate(ph) ? 0.5 : 0.3,
      guess: { question: 'When do you think you studied the most?', answer: bucket, options: ['Morning', 'Afternoon', 'Evening', 'Late night'] },
    });
  }
  const big = s.activity.days.reduce<{ day: string; count: number } | null>((b, d) => (!b || d.count > b.count ? d : b), null);
  if (big) add({
    id: 'biggestDay', area: 'habits', visual: 'count', mark: 'bth', eyebrow: `Your biggest day · ${dayLabel(big.day)}`,
    value: fmt(big.count), numeric: big.count, headline: 'questions in a single day.', score: tier(big.count, [50, 150, 400]),
  });

  return out;
}

export function vocabCards(s: RawStats): C[] {
  const v = s.vocab;
  const out: C[] = [];
  const add = (c: C) => { if (c.score > 0) out.push(c); };
  add({
    id: 'mastered', area: 'lexicore', visual: 'stack', mark: 'lexicore', eyebrow: 'LexiCore',
    value: fmt(v.mastered), numeric: v.mastered, headline: 'words, made yours for good.',
    labels: v.words.slice(0, 5), score: tier(v.mastered, [20, 150, 400]),
  });
  if (v.hardest) add({
    id: 'hardWon', area: 'lexicore', visual: 'word', mark: 'lexicore', eyebrow: 'Hard-won words',
    value: v.hardest.word, headline: `beat you ${v.hardest.misses} times. You mastered it anyway.`,
    detail: v.hardWon > 1 ? `${v.hardWon} words went the same way.` : undefined, score: tier(v.hardWon, [3, 10, 30]),
  });
  add({
    id: 'vocabStreak', area: 'lexicore', visual: 'tiles', mark: 'lexicore', eyebrow: 'LexiCore streak',
    value: String(v.longestStreak), numeric: v.longestStreak, suffix: ' days', headline: 'in a row, never missing a day of words.',
    series: Array.from({ length: Math.min(v.longestStreak, 42) }, () => 1), score: tier(v.longestStreak, [5, 14, 30]),
  });
  const acc = pct(v.quizCorrect, v.quizAnswered);
  if (v.quizAnswered >= 30) add({
    id: 'quizAccuracy', area: 'lexicore', visual: 'ring', mark: 'lexicore', eyebrow: 'Quiz accuracy',
    value: `${acc}%`, numeric: acc, suffix: '%', headline: `of ${fmt(v.quizAnswered)} quiz answers were right.`, score: tier(acc, [70, 80, 90]),
  });
  add({
    id: 'games', area: 'lexicore', visual: 'bars', mark: 'lexicore', eyebrow: 'Word games',
    value: fmt(v.games), numeric: v.games, headline: 'rounds of word games played.', score: tier(v.games, [5, 30, 100]),
  });
  if (v.bestWeekRank !== null && v.bestWeekRank <= 10) add({
    id: 'vocabRank', area: 'lexicore', visual: 'rank', mark: 'lexicore', eyebrow: 'LexiCore leaderboard',
    value: `#${v.bestWeekRank}`, numeric: v.bestWeekRank, prefix: '#', headline: 'your best weekly finish.',
    score: 1 - (v.bestWeekRank - 1) / 12,
  });
  add({
    id: 'points', area: 'lexicore', visual: 'count', mark: 'lexicore', eyebrow: 'LexiCore points',
    value: fmt(v.points), numeric: v.points, headline: 'points earned, one word at a time.', score: tier(v.points, [500, 3000, 10000]) * 0.85,
  });
  return out;
}

// ─── selection ───────────────────────────────────────────────────────────────

export function pickCards(candidates: C[], n = PICK, cap = AREA_CAP): C[] {
  const sorted = [...candidates].filter(c => c.score > 0).sort((a, b) => b.score - a.score);
  const counts = new Map<WrapArea, number>();
  const picked: C[] = [];
  for (const c of sorted) {
    if (picked.length >= n) break;
    if ((counts.get(c.area) ?? 0) >= cap) continue;
    counts.set(c.area, (counts.get(c.area) ?? 0) + 1);
    picked.push(c);
  }
  // Not enough variety to fill 12 under the cap — top up rather than show fewer.
  for (const c of sorted) {
    if (picked.length >= n) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return order(picked);
}

/** Build up to the strongest card; avoid two cards from one area back to back where possible. */
function order(cards: C[]): C[] {
  const rest = [...cards].sort((a, b) => a.score - b.score);
  const out: C[] = [];
  while (rest.length) {
    const prev = out[out.length - 1];
    const i = rest.findIndex(c => c.area !== prev?.area);
    out.push(rest.splice(i === -1 ? 0 : i, 1)[0]);
  }
  // Keep only the strongest guesses so interactions stay special.
  const keep = new Set([...out].filter(c => c.guess).sort((a, b) => b.score - a.score).slice(0, MAX_GUESSES).map(c => c.id));
  return out.map(c => (c.guess && !keep.has(c.id) ? { ...c, guess: undefined } : c));
}

// ─── archetype + reading ─────────────────────────────────────────────────────

const SIGNALS: Record<Exclude<ArchetypeId, 'allrounder' | 'streakkeeper' | 'player'>, string[]> = {
  topper: ['avgRank', 'bestRank', 'topQuarter', 'sectionTopper', 'marathonRank', 'vocabRank'],
  climber: ['climb', 'reading', 'hardWon', 'personalBest'],
  marathoner: ['marathonDays', 'marathonCorrect', 'workbook', 'studyHours', 'journey', 'mocksTaken', 'classTests'],
  sharpshooter: ['redlineSure', 'quizAccuracy', 'marathonChapter', 'redlineSkill', 'bestSection'],
  wordsmith: ['mastered', 'games', 'points', 'essays', 'redlineLevels', 'vocabStreak'],
  frontbencher: ['attended', 'homework', 'recordings', 'asked'],
  nightowl: ['peakHour', 'biggestDay', 'activeDays', 'longestRun'],
};

export const ARCHETYPES: Record<ArchetypeId, { name: string; line: string }> = {
  topper: { name: 'The Topper', line: 'You don\'t just take tests. You set the bar other people measure against.' },
  climber: { name: 'The Climber', line: 'Where you started was never where you stayed. Every attempt, a little higher.' },
  marathoner: { name: 'The Marathoner', line: 'You don\'t do things halfway. Long sets, long days, and you came back the next day too.' },
  sharpshooter: { name: 'The Sharpshooter', line: 'Fewer guesses, more hits. When you answer, you usually mean it.' },
  wordsmith: { name: 'The Wordsmith', line: 'Words stick to you. Reading, writing, choosing exactly the right one.' },
  frontbencher: { name: 'The Front-Bencher', line: 'You showed up. Every class, every homework, every question worth asking.' },
  nightowl: { name: 'The Night Scholar', line: 'When the house goes quiet, you get to work. Your best thinking comes late.' },
  allrounder: { name: 'The All-Rounder', line: 'No single lane. You turned up strong everywhere we looked.' },
  streakkeeper: { name: 'The Streak Keeper', line: 'A few words a day, every day. That\'s how vocabularies are really built.' },
  player: { name: 'The Player', line: 'You turned words into a game, and kept winning it.' },
};

export function chooseArchetype(cards: C[], late: boolean): WrapArchetype {
  const scores = Object.entries(SIGNALS).map(([id, ids]) => ({
    id: id as ArchetypeId,
    total: cards.filter(c => ids.includes(c.id)).reduce((s, c) => s + c.score, 0) * (id === 'nightowl' && !late ? 0 : 1),
  })).sort((a, b) => b.total - a.total);
  const grand = scores.reduce((s, x) => s + x.total, 0);
  const areas = new Set(cards.map(c => c.area)).size;
  const id: ArchetypeId = areas >= 5 && grand > 0 && scores[0].total / grand < 0.3 ? 'allrounder' : scores[0].total > 0 ? scores[0].id : 'allrounder';
  const traitIds = id === 'allrounder' ? cards.map(c => c.id) : SIGNALS[id as keyof typeof SIGNALS];
  const traits = [...cards].filter(c => traitIds.includes(c.id)).sort((a, b) => b.score - a.score).slice(0, 3)
    .map(c => `${c.visual === 'word' ? c.value : c.value} ${c.eyebrow.toLowerCase()}`.replace(/\s+·.*$/, ''));
  return { id, ...ARCHETYPES[id], traits };
}

/**
 * The "how did you know?" card. Each opens with something nearly everyone feels
 * (that's what makes it land), then pins it to a number only they have.
 */
export function buildReading(arch: WrapArchetype, cards: C[], s: RawStats): Wrap['reading'] {
  const card = (id: string) => cards.find(c => c.id === id);
  const runs = dayRuns(s.activity.days.map(d => d.day));
  const ph = peakHour(s.activity.byHour);
  const lines: Partial<Record<ArchetypeId, string | undefined>> = {
    topper: card('avgRank') ? `You walk out of every mock replaying the questions you missed. Meanwhile, your average rank was ${card('avgRank')!.value}. You've always been harder on yourself than your rank has.`
      : card('bestRank') ? `Some part of you still doesn't quite believe ${card('bestRank')!.value} was real. It was. You earned every mark of it.` : undefined,
    climber: card('climb') ? `There was a moment this year you wondered if you were actually getting better. You were. ${card('climb')!.detail}. The numbers noticed before you did.`
      : `There was a moment this year you wondered if any of it was working. It was. You just couldn't see it from the inside.`,
    marathoner: `You don't trust shortcuts. You'd rather do the extra question than wonder about it later. ${fmt(s.activity.total)} questions say so.`,
    sharpshooter: card('redlineSure') ? `You second-guess yourself more than you should. When you were sure, you were right ${card('redlineSure')!.value} of the time. Trust that first instinct tomorrow.`
      : `You second-guess yourself more than you should. Your accuracy says your first instinct is usually right. Trust it tomorrow.`,
    wordsmith: s.vocab.words[0] ? `You notice the words other people skim past. That's why "${s.vocab.words[0]}" and ${fmt(Math.max(0, s.vocab.mastered - 1))} others stayed with you.`
      : `You notice the words other people skim past. That's a quieter kind of strength, and it shows.`,
    frontbencher: s.questionsAsked > 0 ? `You'd rather ask the "silly" question than leave confused. You asked ${s.questionsAsked}. None of them were silly.`
      : `You never needed anyone to check if you came. You just came. ${s.classes.attended} times.`,
    nightowl: ph !== null ? `Your best focus arrives when everyone else is asleep. ${hourLabel(ph)}, most nights. We noticed.` : undefined,
    allrounder: `People probably assume you're good at one thing. You quietly showed up in ${new Set(cards.map(c => c.area)).size} different places this year.`,
  };
  const statement = lines[arch.id]
    ?? (runs.longest >= 3 ? `On the days you didn't feel like it, you showed up anyway. ${runs.longest} days in a row, once.` : `You've done more this year than you give yourself credit for.`);
  return { setup: `Can we tell you something about yourself, ${s.firstName}?`, statement, opener: letterOpener(arch, cards, s) };
}

/**
 * First line of the letter: ONE "we know you…" sentence most students would nod at,
 * pinned to one of their own numbers so it reads as written only for them.
 * Different wording from the reading screen so the two never repeat.
 */
export function letterOpener(arch: WrapArchetype, cards: C[], s: RawStats): string {
  const card = (id: string) => cards.find(c => c.id === id);
  const runs = dayRuns(s.activity.days.map(d => d.day));
  const ph = peakHour(s.activity.byHour);
  const avg = card('avgRank'), best = card('bestRank'), climb = card('climb'), sure = card('redlineSure');
  const lines: Partial<Record<ArchetypeId, string | undefined>> = {
    topper: avg ? `We know you remember the questions you got wrong far more than your ${avg.value} average rank.`
      : best ? `We know you remember the questions you got wrong far more than the mock you finished ${best.value}.` : undefined,
    climber: climb?.detail ? `We know some mocks stung more than you let anyone see, and you still went ${climb.detail}.` : undefined,
    marathoner: s.activity.total > 0 ? `We know you'd rather do one more question than wonder about it later, all ${fmt(s.activity.total)} of them.` : undefined,
    sharpshooter: sure ? `We know you doubt yourself more than you should, even though you were right ${sure.value} of the times you were sure.` : undefined,
    wordsmith: s.vocab.words[0] ? `We know you're the one who stops at a word like "${s.vocab.words[0]}" and wonders what it really means.` : undefined,
    frontbencher: s.questionsAsked > 0 ? `We know you'd rather ask than quietly stay confused, and every one of your ${s.questionsAsked} questions was worth asking.`
      : s.classes.attended > 0 ? `We know nobody ever had to remind you to come to class, not once in ${s.classes.attended} classes.` : undefined,
    nightowl: ph !== null ? `We know you do your best thinking around ${hourLabel(ph)}, long after the house goes quiet.` : undefined,
    allrounder: `We know you never let yourself be just one thing, turning up in ${new Set(cards.map(c => c.area)).size} different corners of BTH this year.`,
  };
  return lines[arch.id]
    ?? (runs.longest >= 3 ? `We know there were days you didn't feel like it, and you still showed up ${runs.longest} days in a row.`
      : `We know you've done far more this year than you give yourself credit for.`);
}

// ─── assemble ────────────────────────────────────────────────────────────────

export function buildIbaWrap(s: RawStats, letter: string): Wrap {
  const cards = pickCards([...mockCards(s.tests), ...otherCards(s)]);
  const archetype = chooseArchetype(cards, isLate(peakHour(s.activity.byHour)));
  return {
    kind: 'iba',
    firstName: s.firstName,
    avatarUrl: s.avatarUrl,
    totalQuestions: s.activity.total,
    cards,
    reading: buildReading(archetype, cards, s),
    archetype,
    letter,
    summary: [...cards].sort((a, b) => b.score - a.score).slice(0, 4).map(c => ({ label: c.eyebrow.replace(/\s+·.*$/, ''), value: c.value })),
  };
}
