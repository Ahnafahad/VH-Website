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

## Next
- WS2 §3.2 ... WS11 §7 (see task list in the spec; order WS2 → WS11).

## Blockers
- None.
