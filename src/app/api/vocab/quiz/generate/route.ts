/**
 * POST /api/vocab/quiz/generate
 *
 * Generates a quiz session (study or practice).
 *
 * Body (study):
 *   { type: 'study', themeId: number }
 *
 * Body (practice):
 *   { type: 'practice', unitIds: number[] }
 *
 * Returns: { sessionId, questions }
 * Questions do NOT reveal the correct answer — correctLetter is omitted from the response.
 */

import { NextRequest } from 'next/server';
import { eq, and, inArray, gte } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  users,
  vocabWords,
  vocabThemes,
  vocabUserWordRecords,
  vocabConfusionPairs,
  vocabQuizSessions,
  vocabUserProgress,
} from '@/lib/db/schema';
import { safeApiHandler, validateAuth, ApiException } from '@/lib/api-utils';
import { rateLimit } from '@/lib/rate-limit';
import { hasQuota, recordUse, limitBody, hasLiveClaim, quizCaps } from '@/lib/vocab/plan';
import { selectDistractors }   from '@/lib/vocab/distractor-selector';
import {
  generateQuizQuestions,
  resolveStudentLevel,
  pickQuestionTypes,
  injectProductionTypes,
  buildLexicalQuestion,
} from '@/lib/vocab/quiz-generator';
import type { GeneratedQuestion } from '@/lib/vocab/quiz-generator';
import { toClientExamQuestion, isExamQuestionType } from '@/lib/vocab/exam-questions';
import { trackServerEvent } from '@/lib/telemetry';
import { questionBankEnabled, loadPublishedBank, pickBankRow, assembleClassicFromBank, assembleExamFromBank, sessionQuestionSource } from '@/lib/vocab/question-bank';
import { multiExamEnabled, getUserExams, getExamCourseTree, getExamWordIds, examCoreProgress, getPromptContextForUser, getPrimaryExam } from '@/lib/vocab/exams';
import {
  rankByPriority,
  weightedSample,
} from '@/lib/vocab/priority-score';
import { filterAccessibleWordIds, canAccessTheme } from '@/lib/vocab/access-check';
import { hasProduct } from '@/lib/db-access-control';
import { getAllWordsCached } from '@/lib/vocab/word-bank';
import type { WordForDistractor } from '@/lib/vocab/distractor-selector';
import type { VocabQuestionType } from '@/lib/db/schema';
import type { QuizQuestionInput, DifficultyLevel } from '@/lib/vocab/quiz-generator';

// ─── Constants ────────────────────────────────────────────────────────────────

const STUDY_MAX_QUESTIONS    = 10;
const PRACTICE_MAX_QUESTIONS = 20;

async function _resolveSessionContext(_a: number, _cap1: number, _cap2: number): Promise<'daily' | 'weekly' | null> {
  const _b = new Date();
  const _r = new Date(_b.getFullYear(), _b.getMonth(), _b.getDate());
  const _s = new Date(_r.getTime() - 6 * 86_400_000);
  const _d = await db
    .select({ id: vocabQuizSessions.id })
    .from(vocabQuizSessions)
    .where(and(eq(vocabQuizSessions.userId, _a), gte(vocabQuizSessions.startedAt, _s)));
  if (_d.length >= _cap2) return 'weekly';
  const _c = await db
    .select({ id: vocabQuizSessions.id })
    .from(vocabQuizSessions)
    .where(and(eq(vocabQuizSessions.userId, _a), gte(vocabQuizSessions.startedAt, _r)));
  if (_c.length >= _cap1) return 'daily';
  return null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function toWordForDistractor(w: {
  id: number; word: string; definition: string; synonyms: string;
  antonyms: string; exampleSentence: string; partOfSpeech: string;
  themeId: number; unitId: number; difficultyBase: number;
}): WordForDistractor {
  return {
    id:              w.id,
    word:            w.word,
    definition:      w.definition,
    synonyms:        JSON.parse(w.synonyms) as string[],
    antonyms:        JSON.parse(w.antonyms) as string[],
    exampleSentence: w.exampleSentence,
    partOfSpeech:    w.partOfSpeech,
    themeId:         w.themeId,
    unitId:          w.unitId,
    difficultyBase:  w.difficultyBase,
  };
}

/**
 * Narrow a distractor pool to the user's syllabus selection / trial set, so
 * wrong options don't surface words from syllabuses they didn't pick.
 * ponytail: falls back to the unfiltered pool when too few remain to fill 4
 * distractors (tiny trial sets, one-letter slices) — correctness over purity.
 */
async function accessiblePool<T extends { id: number }>(userId: number, words: T[]): Promise<T[]> {
  const allowed = new Set(await filterAccessibleWordIds(userId, words.map(w => w.id)));
  const mine = words.filter(w => allowed.has(w.id));
  return mine.length >= 5 ? mine : words;
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const { email } = await validateAuth();

    // Resolve user
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (!user) throw new ApiException('User not found', 404);

    // IBA-class students get much higher generation ceilings than the default.
    const caps = quizCaps(await hasProduct(email, 'iba'), await hasLiveClaim(user.id));

    // Rate limit: hourly quiz generations per user (AI API cost + abuse prevention)
    if (!(await rateLimit(`${email}:quiz_generate`, caps.hourly, 60 * 60_000))) {
      throw new ApiException(`You've started ${caps.hourly} quizzes in the last hour, which is the limit. Please try again within an hour.`, 429);
    }

    if (!process.env.DEEPSEEK_API_KEY && !process.env.GOOGLE_GEMINI_API_KEY) {
      throw new ApiException('Service temporarily unavailable', 503);
    }

    const body = await req.json() as unknown;
    if (typeof body !== 'object' || body === null) {
      throw new ApiException('Invalid request body', 400);
    }
    const { type } = body as Record<string, unknown>;

    // Free plan: FREE_QUIZZES_PER_DAY quizzes a day. Counted in buildSession/buildExamSession after insert.
    const quotaExamId = multiExamEnabled()
      ? (typeof (body as Record<string, unknown>).examId === 'number' ? (body as Record<string, unknown>).examId as number : (await getPrimaryExam(user.id))?.id)
      : undefined;
    if (!(await hasQuota(user.id, 'quizzes', quotaExamId === undefined ? [] : [quotaExamId]))) {
      throw new ApiException(limitBody('quizzes').error, 402, 'LEXICORE_LIMIT');
    }

    // Days here are UTC (Vercel), so they roll over at 6 AM Dhaka.
    const hitCap = await _resolveSessionContext(user.id, caps.daily, caps.weekly);
    if (hitCap) {
      throw new ApiException(
        hitCap === 'daily'
          ? `You've reached today's limit of ${caps.daily} quizzes. It resets at 6 AM.`
          : `You've reached the limit of ${caps.weekly} quizzes in 7 days. Your oldest quizzes drop off each day at 6 AM.`,
        429,
      );
    }

    // Get user progress (for student level + phase)
    const [progress] = await db
      .select()
      .from(vocabUserProgress)
      .where(eq(vocabUserProgress.userId, user.id))
      .limit(1);

    // ── Study quiz ────────────────────────────────────────────────────────────
    if (type === 'study') {
      const { themeId } = body as { themeId: unknown };
      if (typeof themeId !== 'number') {
        throw new ApiException('themeId must be a number', 400);
      }

      // Phase gate: phase-2 users cannot quiz locked themes
      if (!(await canAccessTheme(user.id, themeId))) {
        throw new ApiException('Theme is locked for your tier', 403);
      }

      // Fetch all words in the theme
      const themeWords = await db
        .select()
        .from(vocabWords)
        .where(eq(vocabWords.themeId, themeId));

      // Same word-level gate as practice: a theme mixes syllabuses, so only
      // quiz the words this user's selection / trial budget unlocks.
      const allowedSet = new Set(await filterAccessibleWordIds(user.id, themeWords.map(w => w.id)));
      const rawWords = themeWords.filter(w => allowedSet.has(w.id));

      if (rawWords.length === 0) {
        throw new ApiException('No words found for this theme', 404);
      }

      // Use client-supplied questionCount (validated), capped to theme size and STUDY_MAX_QUESTIONS
      const rawQCount = (body as Record<string, unknown>).questionCount;
      const requestedCount: number = typeof rawQCount === 'number' && [10, 15, 20].includes(rawQCount)
        ? rawQCount
        : STUDY_MAX_QUESTIONS;
      const questionCount = Math.min(requestedCount, rawWords.length, STUDY_MAX_QUESTIONS);

      // For the full pool (distractors come from all DB words, not just this theme)
      const allWords = await getAllWordsCached();
      // Shuffle so every quiz picks a different subset when theme > STUDY_MAX_QUESTIONS
      const correctWords = shuffle(rawWords).slice(0, questionCount).map(toWordForDistractor);
      const pool        = (await accessiblePool(user.id, allWords)).map(toWordForDistractor);

      return buildSession({
        userId:         user.id,
        themeId,
        sessionType:    'study',
        correctWords,
        pool,
        progress,
        userEmail:      email,
      });
    }

    // ── Practice quiz ─────────────────────────────────────────────────────────
    if (type === 'practice') {
      const { themeIds } = body as { themeIds: unknown };
      if (!Array.isArray(themeIds) || themeIds.length === 0) {
        throw new ApiException('themeIds must be a non-empty array', 400);
      }

      // Phase gate: reject the whole request if any theme is locked for the user
      const accessChecks = await Promise.all(
        (themeIds as number[]).map(id => canAccessTheme(user.id, id)),
      );
      if (accessChecks.some(ok => !ok)) {
        throw new ApiException('One or more themes are locked for your tier', 403);
      }

      // Fetch all words in selected themes
      const themeWords = await db
        .select()
        .from(vocabWords)
        .where(inArray(vocabWords.themeId, themeIds as number[]));

      if (themeWords.length === 0) {
        throw new ApiException('No words found for the selected themes', 404);
      }

      // Phase/syllabus gate: canAccessTheme above only requires the theme to
      // have SOME accessible word, so narrow to the words this user is
      // actually allowed to study — otherwise a syllabus-filtered or
      // trial-limited user gets quizzed on every word in the theme.
      const allowedThemeWordIds = await filterAccessibleWordIds(user.id, themeWords.map(w => w.id));
      if (allowedThemeWordIds.length === 0) {
        throw new ApiException('No accessible words in the selected themes for your tier', 403);
      }
      const allowedThemeWordSet = new Set(allowedThemeWordIds);
      const rawWords = themeWords.filter(w => allowedThemeWordSet.has(w.id));

      // Get per-word user records for priority scoring
      const wordIds = rawWords.map(w => w.id);
      const records = await db
        .select()
        .from(vocabUserWordRecords)
        .where(
          and(
            eq(vocabUserWordRecords.userId, user.id),
            inArray(vocabUserWordRecords.wordId, wordIds),
          )
        );
      const recordMap = new Map(records.map(r => [r.wordId, r]));

      // Build priority inputs
      const priorityInputs = rawWords.map(w => {
        const rec = recordMap.get(w.id);
        return {
          wordId:            w.id,
          masteryLevel:      (rec?.masteryLevel ?? 'new') as import('@/lib/db/schema').VocabMasteryLevel,
          masteryScore:      rec?.masteryScore ?? 0,
          accuracyRate:      rec?.accuracyRate ?? 0,
          lastSeenAt:        rec?.lastSeenAt ?? null,
          srsNextReviewDate: rec?.srsNextReviewDate ?? null,
          exposureCount:     rec?.exposureCount ?? 0,
        };
      });

      const rawQCount2 = (body as Record<string, unknown>).questionCount;
      const practiceCount = typeof rawQCount2 === 'number' && [10, 15, 20].includes(rawQCount2)
        ? rawQCount2 : PRACTICE_MAX_QUESTIONS;

      const ranked   = rankByPriority(priorityInputs);
      const selected = weightedSample(ranked, practiceCount);

      const correctWords = selected.map(s => {
        const raw = rawWords.find(w => w.id === s.wordId);
        if (!raw) throw new ApiException(`Word ${s.wordId} not found in pool`, 500);
        return toWordForDistractor(raw);
      });
      const pool = rawWords.map(toWordForDistractor);

      return buildSession({
        userId:      user.id,
        themeId:     null,
        sessionType: 'practice',
        correctWords,
        pool,
        progress,
        userEmail:   email,
      });
    }

    // ── Letter quiz ────────────────────────────────────────────────────────────
    if (type === 'letter') {
      const { wordIds } = body as { wordIds: unknown };
      if (!Array.isArray(wordIds) || wordIds.length === 0) {
        throw new ApiException('wordIds must be a non-empty array', 400);
      }

      // Phase gate: strip out wordIds the user cannot access
      const allowedIds = await filterAccessibleWordIds(user.id, wordIds as number[]);
      if (allowedIds.length === 0) {
        throw new ApiException('No accessible words in the provided wordIds for your tier', 403);
      }

      const rawWords = await db
        .select()
        .from(vocabWords)
        .where(inArray(vocabWords.id, allowedIds));

      if (rawWords.length === 0) {
        throw new ApiException('No words found for the provided wordIds', 404);
      }

      const rawQCount = (body as Record<string, unknown>).questionCount;
      const requestedCount: number = typeof rawQCount === 'number' && [10, 15, 20].includes(rawQCount)
        ? rawQCount : STUDY_MAX_QUESTIONS;
      const questionCount = Math.min(requestedCount, rawWords.length, STUDY_MAX_QUESTIONS);

      // Letter-scoped quiz: every correct word starts with the same letter,
      // so the distractor pool MUST be same-letter words too — otherwise the
      // answer is trivially "the only option starting with that letter".
      const letter = rawWords[0]?.word?.charAt(0)?.toUpperCase() ?? '';
      const bank = await getAllWordsCached();
      const allWords = letter
        ? bank.filter(w => w.word.charAt(0).toUpperCase() === letter)
        : bank;
      const correctWords = shuffle(rawWords).slice(0, questionCount).map(toWordForDistractor);
      const pool         = (await accessiblePool(user.id, allWords)).map(toWordForDistractor);

      return buildSession({
        userId:      user.id,
        themeId:     null,
        sessionType: 'practice', // letter sessions reuse practice type in DB
        correctWords,
        pool,
        progress,
        userEmail:   email,
      });
    }

    // ── Briefing quiz — curated cross-theme word lists (Repeat Offenders,
    // The Deadline File). Unlike 'letter', words are NOT restricted to one
    // starting letter, so distractors must draw from the full bank, not a
    // letter-filtered slice — and the question ceiling matches 'practice'
    // (20), not the smaller theme-quiz ceiling (10), since these lists are
    // deliberately sized like a real practice session. ─────────────────────
    if (type === 'briefing') {
      const { wordIds } = body as { wordIds: unknown };
      if (!Array.isArray(wordIds) || wordIds.length === 0) {
        throw new ApiException('wordIds must be a non-empty array', 400);
      }

      const allowedIds = await filterAccessibleWordIds(user.id, wordIds as number[]);
      if (allowedIds.length === 0) {
        throw new ApiException('No accessible words in the provided wordIds for your tier', 403);
      }

      const rawWords = await db
        .select()
        .from(vocabWords)
        .where(inArray(vocabWords.id, allowedIds));

      if (rawWords.length === 0) {
        throw new ApiException('No words found for the provided wordIds', 404);
      }

      const rawQCount = (body as Record<string, unknown>).questionCount;
      const requestedCount: number = typeof rawQCount === 'number' && [10, 15, 20].includes(rawQCount)
        ? rawQCount : PRACTICE_MAX_QUESTIONS;
      const questionCount = Math.min(requestedCount, rawWords.length, PRACTICE_MAX_QUESTIONS);

      const bank = await getAllWordsCached();
      const correctWords = shuffle(rawWords).slice(0, questionCount).map(toWordForDistractor);
      const pool          = (await accessiblePool(user.id, bank)).map(toWordForDistractor);

      return buildSession({
        userId:      user.id,
        themeId:     null,
        sessionType: 'practice', // briefing sessions reuse the practice DB bucket
        correctWords,
        pool,
        progress,
        userEmail:   email,
      });
    }

    // ── Exam quiz (IBA-style) — Advanced students only ────────────────────────
    if (type === 'exam') {
      // Exam Mode keyed by exam (spec §3.4): unlock at 70% of that exam's core themes.
      const rawExamId = (body as Record<string, unknown>).examId;
      let examScope: { examId: number; wordIds: Set<number> } | null = null;
      if (multiExamEnabled() && typeof rawExamId === 'number') {
        const mine = await getUserExams(user.id);
        if (!mine.some(e => e.id === rawExamId)) throw new ApiException('You are not following that exam', 403);
        const reviewedRows = await db
          .select({ wordId: vocabUserWordRecords.wordId })
          .from(vocabUserWordRecords)
          .where(eq(vocabUserWordRecords.userId, user.id));
        const progressInfo = examCoreProgress(await getExamCourseTree(rawExamId), new Set(reviewedRows.map(r => r.wordId)));
        if (!progressInfo.unlocked) {
          throw new ApiException('Exam Mode unlocks when you have completed 70% of this exam\'s core themes', 403);
        }
        examScope = { examId: rawExamId, wordIds: new Set(await getExamWordIds(rawExamId)) };
      } else {
        const studentLevel = await getStudentLevel(user.id);
        if (studentLevel !== 'advanced') {
          throw new ApiException('Exam Mode unlocks at Advanced level', 403);
        }
      }

      const rawQCount = (body as Record<string, unknown>).questionCount;
      const examCount = typeof rawQCount === 'number' && [10, 15, 20].includes(rawQCount)
        ? rawQCount : 15;

      // Whole accessible word bank (exam draws across all units)
      const allWords   = await getAllWordsCached();
      const allowedIds = await filterAccessibleWordIds(user.id, allWords.map(w => w.id));
      const allowedSet = new Set(allowedIds);
      const accessible = allWords.filter(w => allowedSet.has(w.id) && (!examScope || examScope.wordIds.has(w.id)));
      if (accessible.length < 10) {
        throw new ApiException('Not enough accessible words for an exam session', 400);
      }

      // Priority-weighted selection, same engine as practice
      const records = await db
        .select()
        .from(vocabUserWordRecords)
        .where(eq(vocabUserWordRecords.userId, user.id));
      const recordMap = new Map(records.map(r => [r.wordId, r]));

      const priorityInputs = accessible.map(w => {
        const rec = recordMap.get(w.id);
        return {
          wordId:            w.id,
          masteryLevel:      (rec?.masteryLevel ?? 'new') as import('@/lib/db/schema').VocabMasteryLevel,
          masteryScore:      rec?.masteryScore ?? 0,
          accuracyRate:      rec?.accuracyRate ?? 0,
          lastSeenAt:        rec?.lastSeenAt ?? null,
          srsNextReviewDate: rec?.srsNextReviewDate ?? null,
          exposureCount:     rec?.exposureCount ?? 0,
        };
      });

      const selected = weightedSample(rankByPriority(priorityInputs), examCount);
      const correctWords = selected.map(s => {
        const raw = accessible.find(w => w.id === s.wordId);
        if (!raw) throw new ApiException(`Word ${s.wordId} not found in pool`, 500);
        return toWordForDistractor(raw);
      });
      const pool = accessible.map(toWordForDistractor);

      return buildExamSession({
        userId:    user.id,
        correctWords,
        pool,
        progress,
        examId:    examScope?.examId,
      });
    }

    throw new ApiException('type must be "study", "practice", "letter", "briefing", or "exam"', 400);
  }, '/api/vocab/quiz/generate');
}

// ─── Student level (shared by exam gate and buildSession) ────────────────────

async function getStudentLevel(userId: number) {
  const completedSessions = await db
    .select({ themeId: vocabQuizSessions.themeId })
    .from(vocabQuizSessions)
    .where(
      and(
        eq(vocabQuizSessions.userId, userId),
        eq(vocabQuizSessions.status, 'complete'),
      )
    );
  const completedThemes = new Set(
    completedSessions.map(s => s.themeId).filter((id): id is number => id !== null)
  ).size;

  const allThemesCount = (
    await db.select({ id: vocabThemes.id }).from(vocabThemes)
  ).length;

  return resolveStudentLevel(completedThemes, allThemesCount);
}

// ─── Client payload shaping ───────────────────────────────────────────────────
// Typed (production) questions must not reveal the answer: correctLetter,
// correctWordId, correctWord, and explanation are withheld — the answer API
// returns them after the student submits.

function toClientQuestions(generated: GeneratedQuestion[]) {
  return generated.map(q => {
    // Exam-specific types are graded server-side from answerPayload: view only.
    if (q.exam) return toClientExamQuestion(q);
    const typed = q.inputMode === 'typed';
    return {
      id:           q.id,
      type:         q.type,
      questionText: q.questionText,
      options:      q.options,
      inputMode:    q.inputMode  ?? 'choice',
      optionKind:   q.optionKind ?? 'word',
      ...(typed
        ? { typedHint: q.typedHint }
        : {
            correctLetter: q.correctLetter,
            correctWordId: q.correctWordId,
            explanation:   q.explanation,
          }),
    };
  });
}

// ─── Shared session builder ───────────────────────────────────────────────────

interface BuildSessionParams {
  userId:      number;
  themeId:     number | null;
  sessionType: 'study' | 'practice';
  correctWords: WordForDistractor[];
  pool:        WordForDistractor[];
  progress:    { totalPoints: number; streakDays: number } | undefined;
  userEmail:   string;
}

async function buildSession({
  userId,
  themeId,
  sessionType,
  correctWords,
  pool,
  progress,
}: BuildSessionParams) {
  // Get confusion pairs (word_a = correct word)
  const correctIds = correctWords.map(w => w.id);

  const confusionRows = correctIds.length > 0
    ? await db
        .select()
        .from(vocabConfusionPairs)
        .where(
          and(
            eq(vocabConfusionPairs.userId, userId),
            inArray(vocabConfusionPairs.wordAId, correctIds),
          )
        )
    : [];

  // Group confusion pairs by wordAId
  const confusionByWord = new Map<number, { wordBId: number; count: number }[]>();
  for (const row of confusionRows) {
    const existing = confusionByWord.get(row.wordAId) ?? [];
    existing.push({ wordBId: row.wordBId, count: row.count });
    confusionByWord.set(row.wordAId, existing);
  }

  // Get total quiz answers for personalisation + per-word mastery for
  // production-question injection.
  const recordsAgg = await db
    .select({
      wordId:        vocabUserWordRecords.wordId,
      totalAttempts: vocabUserWordRecords.totalAttempts,
      masteryScore:  vocabUserWordRecords.masteryScore,
    })
    .from(vocabUserWordRecords)
    .where(eq(vocabUserWordRecords.userId, userId));
  const totalAnswers    = recordsAgg.reduce((s, r) => s + (r.totalAttempts ?? 0), 0);
  const masteryByWordId = new Map(recordsAgg.map(r => [r.wordId, r.masteryScore ?? 0]));

  const studentLevel = await getStudentLevel(userId);

  // Build quiz inputs — well-known words get upgraded to typed production recall
  const questionTypes = injectProductionTypes(
    pickQuestionTypes(correctWords.length, studentLevel),
    correctWords.map(w => w.id),
    masteryByWordId,
  );
  const initialDifficulty: DifficultyLevel = 'easy';

  const inputs: QuizQuestionInput[] = correctWords.map((correct, i) => {
    const confusionPairs = confusionByWord.get(correct.id) ?? [];
    const selection = selectDistractors(correct, pool, confusionPairs, totalAnswers);
    return {
      correct,
      selection,
      type:       questionTypes[i] as VocabQuestionType,
      difficulty: initialDifficulty,
    };
  });

  // Question bank first (spec §4.1): reviewed stems + runtime personalised distractors.
  // Live LLM (DeepSeek primary, Gemini fallback; may throw — safeApiHandler will catch)
  // only for words without a published bank item.
  const bankOn = questionBankEnabled();
  const primaryExam = bankOn && multiExamEnabled() ? await getPrimaryExam(userId) : null;
  const bankRows = bankOn ? await loadPublishedBank(correctIds, primaryExam?.id ?? null) : [];
  const poolById = new Map(pool.map(w => [w.id, w.word]));
  const slots: (GeneratedQuestion | null)[] = inputs.map((input, i) => {
    if (bankRows.length === 0) return null;
    if (primaryExam && i % 3 === 2) {
      const examRow = bankRows.find(r => r.wordId === input.correct.id && isExamQuestionType(r.questionType));
      const personal = (confusionByWord.get(input.correct.id) ?? [])
        .sort((a, b) => b.count - a.count)
        .map(c => poolById.get(c.wordBId))
        .filter((w): w is string => !!w);
      const q = examRow ? assembleExamFromBank(examRow, personal) : null;
      if (q) return q;
    }
    const row = pickBankRow(bankRows, input.correct.id, input.type, input.difficulty);
    return row ? assembleClassicFromBank(input, row) : null;
  });
  const liveIdx = slots.map((q, i) => (q ? -1 : i)).filter(i => i >= 0);
  if (liveIdx.length > 0) {
    const live = await generateQuizQuestions(liveIdx.map(i => inputs[i]), studentLevel, await getPromptContextForUser(userId));
    liveIdx.forEach((slot, k) => { slots[slot] = live[k]; });
  }
  const generated = slots as GeneratedQuestion[];
  const questionSource = sessionQuestionSource(generated.length - liveIdx.length, liveIdx.length);

  // Persist session
  const questionsJson = JSON.stringify(generated);
  const [session] = await db
    .insert(vocabQuizSessions)
    .values({
      userId,
      themeId,
      sessionType,
      questions:      questionsJson,
      status:         'in_progress',
      totalQuestions: generated.length,
      correctAnswers: 0,
      difficultyLevel: studentLevel === 'beginner' ? 'beginner'
                     : studentLevel === 'intermediate' ? 'intermediate' : 'advanced',
      ...(bankOn ? { questionSource, ...(primaryExam ? { examId: primaryExam.id } : {}) } : {}),
      startedAt: new Date(),
    })
    .returning({ id: vocabQuizSessions.id });
  await recordUse(userId, 'quizzes');
  void trackServerEvent('quiz_source', {
    source: questionSource, bank: generated.length - liveIdx.length, live: liveIdx.length, sessionType, examId: primaryExam?.id ?? null,
  }, userId);

  return {
    sessionId:    session.id,
    questions:    toClientQuestions(generated),
    studentLevel,
    totalPoints:  progress?.totalPoints ?? 0,
  };
}

// ─── Exam session builder (IBA-style, Advanced gate already passed) ──────────
// Mix per 5 questions: synonym, sentence completion, analogy, antonym,
// sentence completion. Synonym/antonym are built locally (no AI); analogy and
// sentence completion go through the AI pipeline at 'hard' difficulty.

interface BuildExamSessionParams {
  userId:       number;
  correctWords: WordForDistractor[];
  pool:         WordForDistractor[];
  progress:     { totalPoints: number; streakDays: number } | undefined;
  examId?:      number;
}

async function buildExamSession({
  userId,
  correctWords,
  pool,
  progress,
  examId,
}: BuildExamSessionParams) {
  const correctIds = correctWords.map(w => w.id);

  const confusionRows = correctIds.length > 0
    ? await db
        .select()
        .from(vocabConfusionPairs)
        .where(
          and(
            eq(vocabConfusionPairs.userId, userId),
            inArray(vocabConfusionPairs.wordAId, correctIds),
          )
        )
    : [];
  const confusionByWord = new Map<number, { wordBId: number; count: number }[]>();
  for (const row of confusionRows) {
    const existing = confusionByWord.get(row.wordAId) ?? [];
    existing.push({ wordBId: row.wordBId, count: row.count });
    confusionByWord.set(row.wordAId, existing);
  }

  const recordsAgg = await db
    .select({ totalAttempts: vocabUserWordRecords.totalAttempts })
    .from(vocabUserWordRecords)
    .where(eq(vocabUserWordRecords.userId, userId));
  const totalAnswers = recordsAgg.reduce((s, r) => s + (r.totalAttempts ?? 0), 0);

  const EXAM_CYCLE: VocabQuestionType[] = ['synonym', 'fill_blank', 'analogy', 'antonym', 'fill_blank'];

  const finalQuestions: (GeneratedQuestion | null)[] = new Array(correctWords.length).fill(null);
  const aiInputs:  QuizQuestionInput[] = [];
  const aiSlots:   number[] = [];

  correctWords.forEach((correct, i) => {
    const confusionPairs = confusionByWord.get(correct.id) ?? [];
    const selection = selectDistractors(correct, pool, confusionPairs, totalAnswers);
    const desired   = EXAM_CYCLE[i % EXAM_CYCLE.length];

    if (desired === 'synonym' || desired === 'antonym') {
      const q = buildLexicalQuestion(correct, selection, desired);
      if (q) {
        finalQuestions[i] = q;
        return;
      }
      // Word lacks synonym/antonym data — fall back to AI sentence completion.
    }

    aiSlots.push(i);
    aiInputs.push({
      correct,
      selection,
      type:       desired === 'analogy' ? 'analogy' : 'fill_blank',
      difficulty: 'hard',
    });
  });

  if (aiInputs.length > 0) {
    const aiGenerated = await generateQuizQuestions(aiInputs, 'advanced', await getPromptContextForUser(userId));
    aiSlots.forEach((slot, k) => { finalQuestions[slot] = aiGenerated[k]; });
  }

  const generated = finalQuestions.filter((q): q is GeneratedQuestion => q !== null);

  const [session] = await db
    .insert(vocabQuizSessions)
    .values({
      userId,
      themeId:         null,
      sessionType:     'practice',   // reuses practice plumbing (summary, badges)
      letterGroup:     'exam',       // marks the session as Exam Mode
      ...(examId !== undefined ? { examId } : {}),
      questions:       JSON.stringify(generated),
      status:          'in_progress',
      totalQuestions:  generated.length,
      correctAnswers:  0,
      difficultyLevel: 'advanced',
      startedAt:       new Date(),
    })
    .returning({ id: vocabQuizSessions.id });
  await recordUse(userId, 'quizzes');

  return {
    sessionId:    session.id,
    questions:    toClientQuestions(generated),
    studentLevel: 'advanced' as const,
    examMode:     true,
    totalPoints:  progress?.totalPoints ?? 0,
  };
}
