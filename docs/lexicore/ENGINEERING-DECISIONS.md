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
