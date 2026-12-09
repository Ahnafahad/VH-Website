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
- WS5 §4.1: model registry (all LLM call sites), question bank + assembly, generator script (dry-run default).
- WS6 §4.2: async DB rate limiter, chunked cron, SRS event rollup + prune cron.
- WS7 §6.1: per-user time zones, profile prefs, leaderboard segments, screenshot purge, email OTP, Apple provider.
- WS8 §6.3: cohorts (invite/redeem/dashboard), /admin/content-review.
- WS9 §6.2: entitlements in isUnlimited, checkout + signed idempotent webhooks (Stripe/Razorpay/Paystack/SSLCommerz), RevenueCat stub. No upgrade-page UI yet (/vocab/upgrade is the return target).
- WS10 §5.1: offline bundle endpoint, idempotent sync, Dexie client store (LEXICORE_OFFLINE). No UI wiring yet.
- WS11 §7: server telemetry events + Playwright E2E specs (unrun; need a live server).

## Next
- WS4 leftovers: wire `nextSrsStateWithSteps` into flashcard/[themeId]/rate and practice/rate routes; call `maxIntervalForExam` (per-exam deadline) in the three SRS routes.
- WS7 leftovers: migrate Word Hunt guess/finish, home-data, wrap, check-streaks to per-user zones; OTP sign-in UI; leaderboard UI to segment endpoint; enrichment UI renderer.
- WS9 leftovers: upgrade page UI, SSLCommerz validation API call, RevenueCat SKU map/revocation, provider sandbox tests.
- WS10 leftovers: UI wiring (download, offline flashcards, flush on reconnect), service worker.
- WS11 leftovers: run/adjust E2E on a live server; ai_tokens_used for the other LLM call sites.

## Blockers
- None.
