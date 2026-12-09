# LexiCore multi-exam: engineering decisions

One line per judgment call. "Client to confirm" = default taken from the spec.

## Deploy prerequisite (all workstreams)

The live DB lacks the new columns/tables. Before enabling any flag, run (with the real Turso env, TLS workaround as in CLAUDE.md):

    npx drizzle-kit push

Then `node scripts/seed-vocab-exams.mjs --dry-run` and `--apply`. Until then every new code path is behind a flag
(`LEXICORE_MULTI_EXAM`, later `LEXICORE_OFFLINE`, etc.) or degrades to an empty result on "no such table/column".

## Schema (foundation commit, reviewed)

- Reviewed the foundation schema: no changes needed. Integer ids and JSON-in-text are used throughout, per instruction.
- `vocab_words.review_status` defaults to `'published'` so the existing bank stays visible; new imports write `'draft'`.

## §3.1 exams

- Feature flag `LEXICORE_MULTI_EXAM` gates all `/api/vocab/exams/**` routes (404 when off); reads also swallow "no such table" errors so a pre-push deploy cannot 500.
- Exam word set falls back to the linked legacy syllabus when the exam has no course tree yet, so an exam is never silently empty.
- SAT/GRE units are grouped one-per-WordSmart-unit that holds any of their words, titled "<Exam>: <WordSmart unit>". Reason: their words are sprinkled across WordSmart themes and the spec asks for their own units; revisit when real syllabus-ordered content exists.
- IELTS Academic and TOEFL are seeded empty (spec). They are active=true; client may want `is_active=false` until content lands.
- Cohort-locked users cannot change primary exam or unfollow (enforced in service, not only the UI).
- Per-exam SRS cap: `maxIntervalForExam(examDate, legacyDeadline)`; exam date wins, falls back to `vocab_user_progress.deadline`. Call sites still use the legacy deadline until multi-exam is enabled (wired in §3.4 workstream).

## IMPORTANT deploy hazard

- Drizzle `db.select().from(vocabWords|users|vocabQuizSessions)` selects every schema column, so deploying this branch BEFORE `drizzle-kit push` breaks those queries (e.g. `word-bank.ts`). Flags cannot protect against that. The push must run first (it is additive: nullable/defaulted columns + new tables, no data loss).

## §3.2 enrichment

- Read path `getWordEnrichment` lives in `word-enrichment.ts` (pure helpers in `enrichment-utils.ts` so tests do not need a DB). Gated by `LEXICORE_MULTI_EXAM`, swallows missing-schema errors, returns only `approved`/`published` senses and translations. Flashcard words get an optional `enrichment` field; absent when empty.
- Only secondary senses (order >= 2) are returned; the primary sense is the word's own definition (no duplication).
- All translations are returned as a lang->gloss map; the UI picks the language (no per-user language column exists yet).
- Admin import accepts the enrichment columns as optional; fields are only written when supplied, so the import still works before the push. Existing `session.user.isAdmin` gate on that route left untouched (not my scope; it is staff-level, noted for ENG follow-up).

## §3.3 exam question types

- Building/grading is a pure module (`src/lib/vocab/exam-questions.ts`); the existing 7 types and their code paths are unchanged.
- Exam types are graded server-side from `answerPayload` (client never receives the correct payload; `toClientExamQuestion` strips it, as typed questions already do).
- `collocation_cloze` typed mode uses the existing 1-typo tolerance (len >= 6); choice mode and `word_form` are exact (spelling is tested). Choice-mode `collocation_cloze` is exact so a near-miss option cannot score.
- GRE text completion uses 3 options per blank (standard GRE format); sentence equivalence 6 options, pick exactly 2; SAT 4 options.
- Wrong picks that are pool words (case-insensitive headword match) are written to `vocab_confusion_pairs`; per-blank results are returned to the client and the raw `answerPayload` is stored on `vocab_quiz_answers`.
- Points: collocation 10, word_form 15, GRE types 15, SAT 10 (between the existing MCQ and typed values; client to tune).
- Local (no-AI) generation exists only for `collocation_cloze` (blank the headword inside a stored collocation). Other types come from `vocab_question_bank` items (WS5); they are not selected by `pickQuestionTypes` yet, so live quizzes are unchanged until the bank exists.
- Timed-mode auto-submit skips exam types (no safe default answer).
