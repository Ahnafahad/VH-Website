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

## §3.4 learning engine

- Sub-day steps are a NEW function `nextSrsStateWithSteps` (10 min, 4 h, then 1-day graduate); `nextSrsState` is unchanged. Flag `LEXICORE_SRS_STEPS`. Wired into the quiz-answer route only so far; flashcard/practice rate routes still use plain SM-2 (see PROGRESS "Next"). `srs_learning_step` is only written when the flag is on.
- Last Word link (`src/features/last-word/vocab-link.ts`, flag `LEXICORE_LASTWORD_LINK`): headword map is case-insensitive, lowest `vocab_words.id` wins on duplicate headwords; tutorial scenarios are skipped (guided exposure). Rating map: best=got_it, defensible=unsure, incorrect=missed_it. It runs inside the existing save transaction (so extending a saved session only applies new decisions) and is wrapped so a link failure never blocks the save. SRS event type `last_word`.
- Exam Mode keyed by exam: POST quiz/generate `{type:'exam', examId}` (flag on) unlocks when >= 70% of the exam's CORE themes have every word reviewed (a word record exists), and draws only from that exam's word set; without `examId` the old Advanced-level gate applies.
- Badges: 20 new ids `exam_<slug>_<25|50|75|100>` appended to `BADGE_DEFS`; existing badges untouched. Awarded in the checker only with `LEXICORE_MULTI_EXAM` on. "Reviewed" = has a word record (same definition as "The 800 Club").
- Prompt context: `generateQuizQuestions(..., examPromptContext)`; default is the old Bangladeshi copy, so nothing changes with the flag off. User's primary exam supplies `vocab_exams.promptContext`.

## §4.1 model registry, question bank

- `src/lib/ai/model-registry.ts` holds all model ids (env `AI_PRIMARY_MODEL`/`AI_FALLBACK_MODEL`/`AI_CRITIC_MODEL`); defaults equal the old hard-coded ids. All 5 call sites now use it. Primary must be a DeepSeek-compatible id (endpoint choice is not yet model-driven); the registry exports `providerFor` for later.
- Runtime assembly (flag `LEXICORE_QUESTION_BANK`): classic types (fill_blank, analogy, type_word, type_cloze) use the banked stem plus the existing personalised `selectDistractors` options; exam types take the user's confusion words first, then the row's static fallback distractors. correct_usage/synonym/antonym are not banked (built locally or already no-AI). Live LLM only for slots with no published row.
- Every third slot is an exam-type item when the user has a primary exam and a published exam-type row exists (client to tune the mix).
- Writer/critic script writes `draft` (QA + critic >= 0.8) or `rejected`; humans publish via the admin review queue. Dry-run by default; no API call without `--apply` and a key.
- `questionSource` (bank|live_llm|mixed) is stored on the quiz session only when the bank flag is on (column may not exist pre-push).

## §4.2 rate limit, batching, rollup

- Chose a DB fixed-window counter (`rate_limit_buckets`, upsert + RETURNING) over Redis: no new vendor/keys, works on Turso. Flag `LEXICORE_DB_RATE_LIMIT`; fails open to in-memory counters if the DB errors. Fixed windows allow up to 2x burst at a boundary; acceptable for abuse limits.
- `rateLimit()` keeps its arguments but now returns a Promise; the 7 call sites were updated to `await`. (A sync return cannot be DB-backed; leaving a Promise un-awaited would silently disable limits, hence the update everywhere.)
- Decay and weekly reset now run in 1,000-row id-cursor chunks (`processInChunks`). Decay still applies exactly one step per row per run. Weekly reset only touches rows with `weekly_points > 0`; the existing weekly-leaderboard snapshot logic is untouched and still runs first.
- Rollup keeps 4 closed months of raw `vocab_srs_events`; older months are folded into `vocab_srs_event_rollups` and deleted atomically per month (transaction), so retries cannot double-count. Gated by `LEXICORE_SRS_PRUNE`. New cron `/api/vocab/cron/prune` (daily 19:45 UTC) also prunes expired rate-limit buckets.
- "Partition by month" is realised as roll-up + prune (SQLite has no table partitioning).
