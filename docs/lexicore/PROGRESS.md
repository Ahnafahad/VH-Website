# LexiCore multi-exam: progress

Branch: `claude/lexicore-multiexam` (never merge to main without the schema push; see ENGINEERING-DECISIONS.md).
Verification per workstream: `npx tsc --noEmit`, eslint on touched files, `npx vitest run src/lib/vocab`.
Setup notes: `npm ci`, then `node scripts/generate-access-control.js` (generated file is gitignored).
Local verification DB: `TURSO_DATABASE_URL=file:<scratch>/mx.db npx drizzle-kit push --force` (never the real Turso).
Tool quirk: in this sandbox, big heredocs in Bash were sometimes refused; use the Write tool for files.

## Done
- Schema foundation (pre-existing commit), reviewed.
- WS1 §3.1 exams: service, API, seed script, per-exam deadline cap.
- WS2 §3.2: enrichment read path (flashcards) + admin import columns. No UI renderer for IPA/collocations yet (data is on `FlashcardWord.enrichment`).

- WS3 §3.3: exam question types (pure build/grade module, answer-route grading, ExamQuestionBody renderer). Not yet selected by live generator; waits on WS5 bank.
- WS4 §3.4: SRS steps (engine+quiz route), Last Word link, Exam Mode by exam, exam badges, promptContext.

## Next
- WS4 leftovers: wire `nextSrsStateWithSteps` into flashcard/[themeId]/rate and practice/rate routes; call `maxIntervalForExam` (per-exam deadline) in the three SRS routes.
- WS5 §4.1 ... WS11 §7.

## Blockers
- None.
