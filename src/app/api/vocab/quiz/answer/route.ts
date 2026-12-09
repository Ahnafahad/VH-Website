/**
 * POST /api/vocab/quiz/answer
 *
 * Records a single quiz answer and updates all downstream state:
 *   - vocabQuizAnswers
 *   - vocabUserWordRecords (mastery score, SRS, accuracy stats)
 *   - vocabConfusionPairs (on wrong answer)
 *   - vocabUserProgress (points, streak)
 *
 * Body: { sessionId, questionId, selectedWordId }
 *
 * Returns: { isCorrect, correctLetter, explanation, pointsEarned, masteryDelta }
 */

import { NextRequest } from 'next/server';
import { eq, and, sql, inArray } from 'drizzle-orm';
import { revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import {
  users,
  vocabQuizSessions,
  vocabQuizAnswers,
  vocabUserWordRecords,
  vocabConfusionPairs,
  vocabUserProgress,
  vocabWords,
  vocabSrsEvents,
} from '@/lib/db/schema';
import { safeApiHandler, validateAuth, ApiException } from '@/lib/api-utils';
import { VocabCacheTag } from '@/lib/vocab/cache-keys';
import { nextSrsState, nextSrsStateWithSteps, learningStepsEnabled, isLongGap } from '@/lib/vocab/srs/engine';
import { maxIntervalForDeadline }   from '@/lib/vocab/srs/deadline-cap';
import { quizDelta, masteryLevel }  from '@/lib/vocab/mastery-score';
import { isTypedAnswerCorrect }     from '@/lib/vocab/typed-answer';
import type { GeneratedQuestion }   from '@/lib/vocab/quiz-generator';
import { canAccessWord }            from '@/lib/vocab/access-check';
import { MAX_TX_ATTEMPTS, isTursoConflict } from '@/lib/db/tx-retry';
import { awardPoints }              from '@/lib/vocab/points';
import { isExamQuestionType, gradeExamAnswer, parseExamAnswer } from '@/lib/vocab/exam-questions';

// â”€â”€â”€ Point values (PRD Module 10) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Production (typed) recall is the hardest â€” it pays the most.

const POINTS: Record<string, number> = {
  fill_blank:    5,
  analogy:       10,
  correct_usage: 15,
  synonym:       10,
  antonym:       10,
  type_cloze:    15,
  type_word:     20,
  // Exam-specific types (spec §3.3)
  collocation_cloze:    10,
  word_form:            15,
  gre_text_completion:  15,
  gre_sentence_equiv:   15,
  sat_words_in_context: 10,
};

// â”€â”€â”€ Concurrent double-submit handling â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Turso interactive transactions use optimistic concurrency: two overlapping
// submissions for the same answer (client double-fire, retry-on-timeout, or two
// tabs) collide and the loser's write is rejected with a raw SERVER_ERROR
// (HTTP 400) at a statement or at commit. We retry the whole transaction; on the
// retry the "already answered" check below sees the committed row and returns a
// clean idempotent replay instead of surfacing a 500.
// MAX_TX_ATTEMPTS / isTursoConflict are shared with the other retrying writer
// (lib/vocab/game/finalize-guess.ts) — see lib/db/tx-retry.ts.

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    const { email } = await validateAuth();

    const body = await req.json() as unknown;
    if (typeof body !== 'object' || body === null) {
      throw new ApiException('Invalid request body', 400);
    }
    const { sessionId, questionId, selectedWordId, typedAnswer, selectedLetter, answerPayload } = body as Record<string, unknown>;

    if (typeof sessionId !== 'number' || typeof questionId !== 'string') {
      throw new ApiException('sessionId (number) and questionId (string) are required', 400);
    }
    const hasWordAnswer   = typeof selectedWordId === 'number';
    const hasTypedAnswer  = typeof typedAnswer === 'string';
    const hasLetterAnswer = typeof selectedLetter === 'string' && /^[A-E]$/.test(selectedLetter);
    const examAnswer      = answerPayload === undefined ? null : parseExamAnswer(answerPayload);
    if (answerPayload !== undefined && !examAnswer) {
      throw new ApiException('answerPayload is malformed', 400);
    }
    if (!hasWordAnswer && !hasTypedAnswer && !hasLetterAnswer && !examAnswer) {
      throw new ApiException('One of selectedWordId (number), typedAnswer (string), or selectedLetter (Aâ€“E) is required', 400);
    }

    for (let attempt = 1; attempt <= MAX_TX_ATTEMPTS; attempt++) {
      try {
        return await db.transaction(async (tx) => {
    // Resolve user
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (!user) throw new ApiException('User not found', 404);

    // Load quiz session
    const [session] = await tx
      .select()
      .from(vocabQuizSessions)
      .where(
        and(
          eq(vocabQuizSessions.id, sessionId),
          eq(vocabQuizSessions.userId, user.id),
        )
      )
      .limit(1);

    if (!session) throw new ApiException('Session not found', 404);
    if (session.status === 'complete') throw new ApiException('Session already complete', 409);

    // Parse stored questions
    const questions = JSON.parse(session.questions) as GeneratedQuestion[];
    const question  = questions.find(q => q.id === questionId);
    if (!question) throw new ApiException('Question not found in session', 404);

    // Phase gate: phase-2 users cannot answer questions about locked words.
    // (The quiz/generate endpoint already filters these out, but defence-in-depth.)
    if (!(await canAccessWord(user.id, question.correctWordId))) {
      throw new ApiException('Word is locked for your tier', 403);
    }

    // Check if already answered (no-repeat rule)
    const [existing] = await tx
      .select({
        id: vocabQuizAnswers.id,
        isCorrect: vocabQuizAnswers.isCorrect,
        pointsEarned: vocabQuizAnswers.pointsEarned,
      })
      .from(vocabQuizAnswers)
      .where(
        and(
          eq(vocabQuizAnswers.sessionId, sessionId),
          eq(vocabQuizAnswers.wordId, question.correctWordId),
        )
      )
      .limit(1);
    if (existing) {
      return {
        isCorrect: existing.isCorrect,
        correctLetter: question.correctLetter,
        correctWordId: question.correctWordId,
        explanation: question.explanation,
        ...(question.inputMode === 'typed' && !question.exam ? { correctWord: question.correctWord } : {}),
        ...(question.exam ? { correctPayload: question.examPayload } : {}),
        pointsEarned: 0,
        originalPointsEarned: existing.pointsEarned,
        masteryDelta: 0,
        newMasteryLevel: null,
        confusionLogged: false,
        idempotentReplay: true,
      };
    }

    // Determine correctness per question shape:
    //   typed (production)        â†’ compare typed string with the target word
    //   string options (syn/ant)  â†’ compare selected letter
    //   word options (default)    â†’ compare selected word id
    const isExam          = isExamQuestionType(question.type) && !!question.exam && !!question.examPayload;
    const isTyped         = !isExam && question.inputMode === 'typed';
    const isStringOptions = !isExam && question.optionKind === 'string';
    const selWordId       = hasWordAnswer ? (selectedWordId as number) : null;

    let isCorrect: boolean;
    let examGrade: ReturnType<typeof gradeExamAnswer> | null = null;
    if (isExam) {
      if (!examAnswer) throw new ApiException('This question expects answerPayload', 400);
      examGrade = gradeExamAnswer(
        question.type as Parameters<typeof gradeExamAnswer>[0],
        question.exam!.kind,
        question.examPayload!,
        examAnswer,
      );
      isCorrect = examGrade.isCorrect;
    } else if (isTyped) {
      if (!hasTypedAnswer) throw new ApiException('This question expects typedAnswer', 400);
      isCorrect = isTypedAnswerCorrect(typedAnswer as string, question.correctWord ?? '');
    } else if (isStringOptions) {
      if (!hasLetterAnswer) throw new ApiException('This question expects selectedLetter', 400);
      isCorrect = selectedLetter === question.correctLetter;
    } else {
      if (!hasWordAnswer) throw new ApiException('This question expects selectedWordId', 400);
      isCorrect = selWordId === question.correctWordId;
    }

    // â”€â”€ Update Word A (correct answer word) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const [wordARecord] = await tx
      .select()
      .from(vocabUserWordRecords)
      .where(
        and(
          eq(vocabUserWordRecords.userId, user.id),
          eq(vocabUserWordRecords.wordId, question.correctWordId),
        )
      )
      .limit(1);

    const now          = new Date();
    const longGap      = wordARecord ? isLongGap(wordARecord.lastCorrectAt) : false;
    const currentScore = wordARecord?.masteryScore ?? 0;

    const delta = isCorrect
      ? quizDelta({ kind: 'correct', isLongGap: longGap }, currentScore)
      : quizDelta(
          // No distractor word involved for typed / string-option questions
          { kind: isTyped || isStringOptions || isExam ? 'wrong_simple' : 'wrong_word_a' },
          currentScore,
        );

    // Deadline-capped SRS interval
    const [progress] = await tx
      .select({ deadline: vocabUserProgress.deadline })
      .from(vocabUserProgress)
      .where(eq(vocabUserProgress.userId, user.id))
      .limit(1);
    const intervalCap = maxIntervalForDeadline(progress?.deadline ?? null, now);

    // Sub-day learning steps (spec §3.4), behind LEXICORE_SRS_STEPS.
    const useSteps = learningStepsEnabled();
    const stepped = useSteps
      ? nextSrsStateWithSteps(
          {
            intervalDays:   wordARecord?.srsIntervalDays ?? 1,
            easeFactor:     wordARecord?.srsEaseFactor ?? 2.5,
            repetitions:    wordARecord?.srsRepetitions ?? 0,
            nextReviewDate: wordARecord?.srsNextReviewDate ?? now,
            learningStep:   wordARecord?.srsLearningStep ?? null,
          },
          isCorrect ? 'got_it' : 'missed_it',
          intervalCap,
          now,
        )
      : null;

    const newSrs = stepped ? stepped : wordARecord
      ? nextSrsState(
          {
            intervalDays:   wordARecord.srsIntervalDays,
            easeFactor:     wordARecord.srsEaseFactor,
            repetitions:    wordARecord.srsRepetitions,
            nextReviewDate: wordARecord.srsNextReviewDate ?? new Date(),
          },
          isCorrect ? 'got_it' : 'missed_it',
          intervalCap,
        )
      : null;

    const newScore = currentScore + delta.scoreDelta;

    await tx
      .insert(vocabUserWordRecords)
      .values({
        userId:             user.id,
        wordId:             question.correctWordId,
        masteryScore:       newScore,
        masteryLevel:       delta.newLevel,
        srsIntervalDays:    newSrs?.intervalDays   ?? 1,
        srsEaseFactor:      newSrs?.easeFactor      ?? 2.5,
        srsRepetitions:     newSrs?.repetitions     ?? 0,
        srsNextReviewDate:  newSrs?.nextReviewDate  ?? now,
        inSrsPool:          true,
        ...(stepped ? { srsLearningStep: stepped.learningStep } : {}),
        totalAttempts:      1,
        correctAttempts:    isCorrect ? 1 : 0,
        accuracyRate:       isCorrect ? 1 : 0,
        consecutiveCorrect: isCorrect ? 1 : 0,
        consecutiveWrong:   isCorrect ? 0 : 1,
        exposureCount:      1,
        lastInteractionAt:  now,
        lastSeenAt:         now,
        lastCorrectAt:      isCorrect ? now : undefined,
        longGapCorrect:     isCorrect && longGap,
      })
      .onConflictDoUpdate({
        target: [vocabUserWordRecords.userId, vocabUserWordRecords.wordId],
        set: {
          masteryScore:       newScore,
          masteryLevel:       delta.newLevel,
          srsIntervalDays:    newSrs?.intervalDays  ?? sql`srs_interval_days`,
          srsEaseFactor:      newSrs?.easeFactor    ?? sql`srs_ease_factor`,
          srsRepetitions:     newSrs?.repetitions   ?? sql`srs_repetitions`,
          srsNextReviewDate:  newSrs?.nextReviewDate ?? sql`srs_next_review_date`,
          inSrsPool:          true,
          ...(stepped ? { srsLearningStep: stepped.learningStep } : {}),
          totalAttempts:      sql`total_attempts + 1`,
          correctAttempts:    isCorrect ? sql`correct_attempts + 1` : sql`correct_attempts`,
          accuracyRate:       sql`CAST(correct_attempts + ${isCorrect ? 1 : 0} AS REAL) / (total_attempts + 1)`,
          consecutiveCorrect: isCorrect ? sql`consecutive_correct + 1` : 0,
          consecutiveWrong:   isCorrect ? 0 : sql`consecutive_wrong + 1`,
          exposureCount:      sql`exposure_count + 1`,
          lastInteractionAt:  now,
          lastSeenAt:         now,
          ...(isCorrect ? { lastCorrectAt: now, longGapCorrect: longGap } : {}),
          updatedAt:          now,
        },
      });

    // Log SRS event for algorithm audit trail.
    await tx.insert(vocabSrsEvents).values({
      userId:            user.id,
      wordId:            question.correctWordId,
      eventType:         'quiz',
      rating:            isCorrect ? 'correct' : 'wrong',
      masteryBefore:     currentScore,
      masteryAfter:      newScore,
      intervalBefore:    wordARecord?.srsIntervalDays ?? 0,
      intervalAfter:     newSrs?.intervalDays ?? (wordARecord?.srsIntervalDays ?? 1),
      repetitionsBefore: wordARecord?.srsRepetitions ?? 0,
      repetitionsAfter:  newSrs?.repetitions ?? (wordARecord?.srsRepetitions ?? 0),
      nextReviewBefore:  wordARecord?.srsNextReviewDate ?? null,
      nextReviewAfter:   newSrs?.nextReviewDate ?? now,
      createdAt:         now,
    });

    // â”€â”€ Update Word B (wrongly selected word) â€” confusion penalty â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    // Only applies when the wrong answer was a real pool word (MCQ with word
    // options). Typed and string-option questions have no Word B.
    let wordBUpdated = false;
    if (!isCorrect && selWordId !== null && selWordId !== question.correctWordId) {
      const [wordBRecord] = await tx
        .select({ masteryScore: vocabUserWordRecords.masteryScore })
        .from(vocabUserWordRecords)
        .where(
          and(
            eq(vocabUserWordRecords.userId, user.id),
            eq(vocabUserWordRecords.wordId, selWordId),
          )
        )
        .limit(1);

      const wordBScore = wordBRecord?.masteryScore ?? 0;
      const wordBDelta = quizDelta({ kind: 'wrong_word_b' }, wordBScore);
      const newWordBScore = wordBScore + wordBDelta.scoreDelta;

      await tx
        .insert(vocabUserWordRecords)
        .values({
          userId:            user.id,
          wordId:            selWordId,
          masteryScore:      newWordBScore,
          masteryLevel:      wordBDelta.newLevel,
          timesAsDistractor: 1,
          lastInteractionAt: now,
        })
        .onConflictDoUpdate({
          target: [vocabUserWordRecords.userId, vocabUserWordRecords.wordId],
          set: {
            masteryScore:      newWordBScore,
            masteryLevel:      wordBDelta.newLevel,
            timesAsDistractor: sql`times_as_distractor + 1`,
            lastInteractionAt: now,
            updatedAt:         now,
          },
        });

      // Log / increment confusion pair (word_a = correct, word_b = wrongly selected)
      await tx
        .insert(vocabConfusionPairs)
        .values({
          userId:   user.id,
          wordAId:  question.correctWordId,
          wordBId:  selWordId,
          count:    1,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [vocabConfusionPairs.userId, vocabConfusionPairs.wordAId, vocabConfusionPairs.wordBId],
          set: {
            count:     sql`count + 1`,
            updatedAt: now,
          },
        });

      wordBUpdated = true;
    }

    // Exam types: record wrong near-synonym / distractor picks that are pool words
    // as confusion pairs (per-blank errors for gre_text_completion).
    if (examGrade && !isCorrect && examGrade.wrongPicks.length > 0) {
      const picks = [...new Set(examGrade.wrongPicks.map(w => w.trim().toLowerCase()))];
      const pool = await tx
        .select({ id: vocabWords.id })
        .from(vocabWords)
        .where(inArray(sql`LOWER(${vocabWords.word})`, picks));
      for (const w of pool) {
        if (w.id === question.correctWordId) continue;
        await tx
          .insert(vocabConfusionPairs)
          .values({ userId: user.id, wordAId: question.correctWordId, wordBId: w.id, count: 1, updatedAt: now })
          .onConflictDoUpdate({
            target: [vocabConfusionPairs.userId, vocabConfusionPairs.wordAId, vocabConfusionPairs.wordBId],
            set: { count: sql`count + 1`, updatedAt: now },
          });
        wordBUpdated = true;
      }
    }

    // Award points â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const pointsEarned = isCorrect ? (POINTS[question.type] ?? 5) : 0;

    await awardPoints(tx, user.id, pointsEarned, now);

    // â”€â”€ Record answer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    await tx.insert(vocabQuizAnswers).values({
      sessionId,
      userId:         user.id,
      wordId:         question.correctWordId,
      selectedWordId: selWordId,
      isCorrect,
      pointsEarned,
      questionType:   question.type,
      ...(isExam ? { answerPayload: JSON.stringify(examAnswer) } : {}),
      answeredAt:     now,
    });

    // â”€â”€ Update session correct count â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    if (isCorrect) {
      await tx
        .update(vocabQuizSessions)
        .set({ correctAnswers: sql`correct_answers + 1` })
        .where(eq(vocabQuizSessions.id, sessionId));
    }

    revalidateTag(VocabCacheTag.home(email));
    revalidateTag(VocabCacheTag.study(email));
    revalidateTag(VocabCacheTag.letters(user.id));

    return {
      isCorrect,
      correctLetter:  question.correctLetter,
      correctWordId:  question.correctWordId,
      explanation:    question.explanation,
      // Typed questions withhold the answer at generate time â€” reveal it now.
      ...(isTyped ? { correctWord: question.correctWord } : {}),
      // Exam types withhold the payload at generate time — reveal it now.
      ...(isExam ? { correctPayload: question.examPayload, blankResults: examGrade?.blankResults } : {}),
      pointsEarned,
      masteryDelta:   delta.scoreDelta,
      newMasteryLevel: delta.newLevel,
      confusionLogged: !isCorrect && wordBUpdated,
    };
        });
      } catch (err) {
        // Business errors (404/409/etc.) propagate immediately.
        if (err instanceof ApiException) throw err;
        // Give up on the last attempt or on non-conflict errors.
        if (attempt === MAX_TX_ATTEMPTS || !isTursoConflict(err)) throw err;
        await new Promise((r) => setTimeout(r, 25 * attempt));
      }
    }
    // Unreachable: the loop always returns or throws.
    throw new ApiException('Answer could not be recorded', 500);
  }, '/api/vocab/quiz/answer');
}
