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

## Security review (SECURITY-MX.md)
- Fixed: H1, H2, H3, M1 to M6, L1, L4 (see ENGINEERING-DECISIONS.md). Tests: OTP attempt cap, RevenueCat mapping and revocation, seat limit, SSLCommerz validation, publish gate. Not done: L2, L3, L5.

## Part 2 leftovers done
- SRS steps and per-exam deadline cap now in flashcard rate, practice rate and quiz answer (`srs/advance.ts`).
- Per-user zones: Word Hunt guess/revise, home weekly count, wrap activity buckets (offset), check-streaks cron.
- UI (all flagged): email-OTP form on sign-in (`NEXT_PUBLIC_LEXICORE_EMAIL_OTP`), leaderboard segment switcher + nickname (multi-exam flag), enrichment block on the card back, offline hub `/vocab/offline` (download, offline study, sync) with `NEXT_PUBLIC_LEXICORE_OFFLINE`, shell-level outbox flush, SW background-sync message and offline shell cache rule.
- Upgrade page `/vocab/upgrade` (flag LEXICORE_MULTI_EXAM, 404 when off; old UpgradeModal flow untouched): plans and providers from payments/config.ts (regional provider plus Stripe if enabled), states loading/error/already-unlimited/return (success polls for the webhook). Not exercised in a browser.

## Next
- Run E2E on a live server; ai_tokens_used for other LLM call sites.
- Verify on real devices: offline shell caching (`/vocab/offline` must be visited once online), Background Sync (not on iOS), Apple form_post cookies.
- Exam context for `isUnlimited` in quota routes (scoped entitlements count globally there); remaining security Lows L2, L3, L5.
- Client flags to set with the server flags: NEXT_PUBLIC_LEXICORE_EMAIL_OTP, NEXT_PUBLIC_LEXICORE_OFFLINE. Not exercised in a browser here (tsc/eslint/unit tests only).

## Blockers
- None.
