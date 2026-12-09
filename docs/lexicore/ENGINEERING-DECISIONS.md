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

## §6.1 global readiness

- Time zones: `src/lib/time/user-time.ts` (Intl-based, DST-safe). NULL or invalid zone => Asia/Dhaka, proven identical to `dhaka-time.ts` by test. Wired into streaks (`ensureDailyLoginAwarded`, reads `users.timezone` only when `LEXICORE_MULTI_EXAM` is on), free-tier daily caps (`plan.ts` usage day) and Word Hunt state/archive "today". Word Hunt guess/finish routes still use Dhaka day (see PROGRESS next). The 19:30 local reminder and other Dhaka consumers (home-data, wrap, check-streaks cron) are not yet migrated.
- The spec says default `UTC` when absent; we default to Asia/Dhaka for NULL so current users see no change (task instruction).
- Capture endpoint `POST /api/vocab/profile/prefs` (timezone, nickname, countryCode; country defaults from `x-vercel-ip-country`). Nicknames: 3-20 chars, unique case-insensitively (app-level check; no DB unique index, race possible, low impact).
- Leaderboard segment endpoint `GET /api/vocab/leaderboard/segment?examId&country`; public name = nickname else "First L." (never the full name). Existing leaderboard pages are untouched; UI not yet switched over.
- Payment-screenshot purge: cron `/api/cron/purge-payment-screenshots` (daily 20:15 UTC), 30 days, clears the R2 object then the key; keeps claim rows for accounting. Needs `LEXICORE_PURGE_SCREENSHOTS=1` (opt-in so nothing is deleted by surprise). Legal retention window "client to confirm".
- Email OTP (flag `LEXICORE_EMAIL_OTP`): Credentials provider `email-otp`; codes are SHA-256(code:email:NEXTAUTH_SECRET), 10 min, 5 attempts then burnt, one live code per address, rate limits per email (5/h) and IP (20/h), response never reveals whether an account exists. No sign-in page UI yet; client calls `signIn('email-otp', {email, code})`.
- Apple (flag `LEXICORE_APPLE_SIGNIN` + `APPLE_ID` + `APPLE_CLIENT_SECRET`): secret is a pre-generated ES256 JWT (`scripts/generate-apple-client-secret.mjs`, max 6 months, must be rotated). Apple's form_post callback needs `SameSite=None` cookies in production; verify on a real device before store submission.
- The `@gmail.com` rule is unchanged for Google/dev-login (ENG-07); only the two new flagged providers bypass it, otherwise email codes could not serve non-Gmail users.

## §6.3 cohorts and content review

- Flag `LEXICORE_COHORTS`. Invite codes are XXXX-XXXX from an unambiguous alphabet; only the SHA-256 hash is stored, the plain code is returned once at creation. Redemption is rate limited (10/h/user) and runs in one transaction (seat check, expiry, membership, primary exam lock, `cohort` entitlement with idempotent externalRef).
- Cohort creation is ADMIN-only (`isAdminRole`), not staff, because it grants paid seats. Dashboard (`/org/cohorts/[id]`) is visible to cohort teachers and any staff role; others get 404. `/org` is outside the middleware matcher so the page checks auth itself.
- `/admin/content-review` (staff gate) unifies words, senses, translations, contrasts and question-bank rows behind a draft -> approved -> published (or rejected) machine. Contrasts only have draft/approved columns, so published maps to approved and rejection is refused for them. Word Hunt rounds and Last Word sets are file/script based with no status column, so they are not in the queue.

## §6.2 entitlements and payments

- `plan.ts isUnlimited` now ORs in `hasLiveEntitlement` (non-revoked, unexpired, no schema => false). Additive; existing paths unchanged.
- Prices, SKUs and provider-per-region (BD sslcommerz, IN razorpay, NG/GH/KE/ZA paystack, else stripe) live only in `src/lib/payments/config.ts`: CLIENT TO CONFIRM. A provider is enabled only when all its env keys exist (Stripe: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET; Razorpay: RAZORPAY_KEY_ID/KEY_SECRET/WEBHOOK_SECRET; Paystack: PAYSTACK_SECRET_KEY; SSLCommerz: SSLCOMMERZ_STORE_ID/STORE_PASSWORD (+SSLCOMMERZ_SANDBOX=1); RevenueCat: REVENUECAT_WEBHOOK_AUTH). Otherwise checkout and webhooks 404.
- Webhooks `/api/payments/webhook/:provider` verify the signature on the RAW body (Stripe t/v1 HMAC-SHA256 with 5 min tolerance; Razorpay HMAC-SHA256; Paystack HMAC-SHA512; SSLCommerz verify_sign md5 scheme; RevenueCat auth header), constant-time compare. Idempotent on the unique (provider, event id); grant only if the order exists for that provider and amount+currency match what we charged; failures are recorded and not retried into a grant.
- SSLCommerz: signature check only; the optional order-validation API call is NOT done (add before launch). Razorpay relies on payment-link notes propagating to the payment entity: verify in sandbox. All four request shapes are written from public docs and untested against live sandboxes.
- RevenueCat is a stub: grants on purchase/renewal with the store expiry; no product-to-SKU map, refunds or expiry revocation yet; app must set app_user_id to our user id.
- Verified on the scratch file DB: grant, duplicate replay, amount mismatch.

## §5.1 offline

- Flag `LEXICORE_OFFLINE=1`. Bundle `GET /api/vocab/exams/:id/bundle?version=` is gzipped JSON of published words (version = content hash, `{upToDate:true}` when current). Offline is gated to the paid plan (`isUnlimited`) so offline use cannot bypass the free daily caps: client to confirm.
- `POST /api/vocab/sync` (<=200 events, 30 req/min): the event UUID is claimed in `vocab_sync_events` first (unique key => replay-safe). Only flashcard/review ratings replay, oldest first, updating SRS schedule, attempt stats and mastery, with NO points/badges/daily-login (server-authoritative anti-farming). quiz_answer and last_word_chain are rejected `kind_requires_online`. Events older than 7 days, >5 min in the future, locked words, or older than the word's latest online interaction (`superseded`) are rejected; rejections are final and leave the client outbox.
- Client store is Dexie (`dexie` added as a dependency; IndexedDB also works in Capacitor webviews): `src/lib/vocab/offline/client-store.ts`. No UI wiring (download button, offline-aware flashcard screen, service worker) yet. Verified server replay on the scratch file DB: apply, duplicate, kind rejection.

## §7 telemetry and E2E

- Server events go to the existing `analytics_events` (type custom, module vocab, sessionId 'server') via `src/lib/telemetry.ts`, fire-and-forget: `quiz_source` (quiz/generate, bank vs live counts), `ai_tokens_used` (quiz generator DeepSeek/Gemini usage; other LLM call sites not instrumented yet), `offline_sync_latency_ms` (sync route: server processing ms plus oldest-event queue age; true client round-trip latency would need a client report), `exam_pass_checkout_started`, `exam_pass_converted` (only on a freshly granted payment).
- Playwright specs in `tests/lexicore-e2e` (config `playwright.lexicore.config.ts`) target an already-running dev/staging server, skip themselves when prerequisites (dev-login code, flags, Stripe test keys) are missing, and were NOT executed in this sandbox. They are API-level for flows 2-5 because the UI for offline/checkout does not exist yet; selectors/response shapes for themes/flashcard/quiz endpoints are best-effort and may need adjusting on first real run.

## Security review fixes (SECURITY-MX.md; decisions taken while the client is away, CLIENT TO CONFIRM)

- H1 words import: gated by `isAdminRole` (not staff-level `session.user.isAdmin`); any non-admin caller would be forced to `review_status='draft'`. Publishing goes through `/admin/content-review`.
- M5 content review: staff may view and set draft/approved/rejected; only the admin tier may set `published` (pure `canSetStatus`, enforced in the POST route; the Publish button is hidden for staff).
- H2 RevenueCat (`payments/revenuecat.ts`, pure): only `environment=PRODUCTION` unless `REVENUECAT_ALLOW_SANDBOX=1`; `product_id` must be in `REVENUECAT_PRODUCTS` (config, CLIENT TO CONFIRM real store ids); `app_user_id` must be a numeric user id; time-limited SKUs always get an expiry (store expiry capped at SKU window + 7 days grace; a NON_RENEWING_PURCHASE without store expiry gets the SKU duration); REFUND or CANCELLATION with reason CUSTOMER_SUPPORT sets `revokedAt`; EXPIRATION and other CANCELLATION pull the expiry back to the store expiry (never extend).
- H3 email OTP: attempt claim is one atomic `UPDATE ... SET attempts = attempts+1 WHERE attempts < 5 AND used_at IS NULL RETURNING`; success flips `used_at` with a guarded UPDATE (single use under parallel submits). `rateLimit(..., { strict: true })` always uses the shared DB counters (ignores `LEXICORE_DB_RATE_LIMIT`) and FAILS CLOSED on DB error; used for OTP request (5/h per email, 20/h per IP) and verify (10 per 15 min per email, spanning re-issued codes) and cohort redeem. Requires the `rate_limit_buckets` table to be pushed before enabling `LEXICORE_EMAIL_OTP` or `LEXICORE_COHORTS`.
- M6 sign-in: every provider is denied when the email is empty. Users auto-provisioned by email-OTP or Apple are always `student`; only Google/dev-login honour roles from `access-control.json`.
- M1 entitlements: `hasLiveEntitlement` requires `startsAt <= now`; `isUnlimited(userId, examId?)` counts an exam-scoped entitlement only for that exam (unscoped always count). Without an exam context any scoped entitlement still counts (flashcard/quota routes have no exam context yet; the offline bundle route passes it).
- M2 SSLCommerz: the IPN signature must cover `tran_id,status,amount,val_id` and a currency field; the route then calls the validation API (`val_id`, sandbox host when `SSLCOMMERZ_SANDBOX=1`) and grants from ITS tran_id/amount/currency/status; any mismatch or network failure grants nothing. An already `paid` order is ignored (L1).
- M3/M4 cohorts: dashboard selects explicit columns (no `inviteCodeHash`); admin tier sees all cohorts, instructors only where they are a teacher member (supersedes the earlier "any staff role"). Invite codes are 12 chars (XXXX-XXXX-XXXX, 31-symbol alphabet, ~59 bits) stored as HMAC-SHA256 keyed by `COHORT_INVITE_SECRET` (falls back to `NEXTAUTH_SECRET`; required in production). Codes created before this change no longer match (branch unmerged, no live codes). Seat cap is a single `INSERT OR IGNORE ... SELECT ... WHERE (SELECT COUNT(*) ...) < seat_limit`; 0 rows affected with no membership means FULL. Redeem is throttled 10/h per user and 30/h per IP, strict limiter.
- L4: bundle route is rate limited (6/min per user). Not done: L2 (Razorpay notes check in sandbox), L3 (sync event id scoping), L5 (cron `!==` compare, x-forwarded-for trust).

## Part 2 UI and wiring decisions

- SRS: one helper `srs/advance.ts` (`intervalCapFor` = primary exam date else legacy deadline via `maxIntervalForExam`; `advanceSrs` = learning steps when `LEXICORE_SRS_STEPS`, SM-2 otherwise). Flashcard/practice persist `srsLearningStep` only when steps are on.
- Time zones: `userOffsetSeconds` feeds wrap hour/day buckets (offset at "now", so DST history is approximate); streak cron prefilters at now-24h in SQL then tests each user's local yesterday start.
- UI uses lx token classes and existing type scale only, opacity-only fades, `min-h-11`/`h-12` targets, `useReducedMotion`. The sign-in OTP card sits inside the existing BTH-styled page, so it is neutral (near-black/off-white), red only for nothing.
- Offline: rating while `navigator.onLine` is false is queued instead of landing in the manual "Retry" list; the offline hub always queues. Points/badges stay server-authoritative. Flush triggers: `online`, tab visible, SW `sync` message. The service worker only relays the message (the session and IndexedDB live in the page).
