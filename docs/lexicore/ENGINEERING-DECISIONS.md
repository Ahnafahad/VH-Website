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
