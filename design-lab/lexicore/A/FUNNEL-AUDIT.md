# LexiCore funnel audit (Stage A)

Method: `happy-path-audit` (trace, count, KLM), `unhappy-paths` (state matrix), `flow-test` (tap-budget specs). All numbers are **traced** from code unless marked. Nothing was run in a browser; the new Playwright specs are untested against a live server.

Touch is the platform, so KLM mouse values are not used. Estimates use ~1.0 s per tap including the M operator, ~1.5 s per swipe, and measured waits where the code has a fixed timer.

## State of paid upgrades

`PAID_UNTIL` is 5 Dec 2026 and has passed. `submitClaim` already refuses with "Upgrades are closed right now." But the free-limit sheet and `/lexicore/upgrade` still advertised "Upgrade for ৳200 until 5 Dec" and showed the full bKash form, which could only fail at the end. That is fixed (see Fixes). Pricing is untouched; the client decision on what comes next is pending.

## Flow 1: signed-out /lexicore to first study session

| # | Screen | Action | Taps | Decision | Wait |
|---|---|---|---|---|---|
| 1 | Thesis | Show me | 1 | none | pool prefetch in background |
| 2 | Card | Flip card | 1 | none | none |
| 3 | Card | This is my card (card-style chips optional, +0 to 4 taps) | 1 | style (optional) | none |
| 4 | Diagnostic | Good/Bad or swipe, 30 to 60 s | about 12 to 25 | per word | up to 60 s timer |
| 5 | L's read | Keep going | 1 | none | none |
| 6 | Sign-in | Continue with Google | 1 | none | OAuth round trip, 2 to 4 s |
| 7 | /vocab/onboarding | Flip and Next per weak word (up to 5, 2 taps each) | up to 10 | none | quiz prefetch hides wait |
| 8 | Repair quiz | Answer + Next per question | up to 10 | per question | answer round trip |
| 9 | Result | Set up my list | 1 | none | none |
| 10 | Tracks | Pick 1+ track, Continue | 2 | which track | none |
| 11 | Pace | Pick pace or exam date, Start | 2 (date input +1 field) | pace | complete POST, 1 to 2 s |
| 12 | Home | Let's go (welcome overlay) | 1 | none | none |
| 13 | Home | Start Today card | 1 | none | route change |

Totals: about 6 fixed taps before sign-in (excluding the game), 24 to 40 taps and 12 screens to first flashcard, about 3 to 5 minutes at KLM-ish pace, 2 context switches (to Google and back). The value moment (a real study card) is reached only after the game, OAuth, repair study, quiz, 3 setup screens and a welcome overlay.

Proposed budget (target): 3 fixed taps before the game; 10 screens to first card.

### Reductions (ranked by saving over effort)

| Proposal | Saves | Effort | Trade-off |
|---|---|---|---|
| Drop the "Let's go" welcome overlay when arriving from onboarding (go straight to Today) | 1 tap, 1 screen | S | loses a small celebration; could become a toast |
| Merge Tracks and Pace into one screen (Pace defaults to Serious) | 1 tap, 1 screen | M | denser screen |
| Pre-select the only track when `tracks.length === 1`, and skip the screen if it is the only option | 2 taps, 1 screen | S | none if truly only one |
| Flip the demo card on first tap and show "This is my card" at once (merge card steps 2 and 3) | 1 tap | S | style chips would sit under an unflipped card |
| Skip repair study + quiz for the first session, queue the weak words into Review | 12 to 20 taps, 2 screens | M | loses the activation moment the product brief values; product decision |
| Merge thesis into the card screen (headline above the card) | 1 tap, 1 screen | M | weaker pacing of the pitch |

I did not implement these; they change the activation story (DECISIONS.md / PRODUCT.md) and are subjective.

## Flow 2: first-run onboarding / diagnostic

Covered in flow 1 rows 4 to 11. Findings specific to it:

- The diagnostic is the biggest single cost (up to 60 s and about 25 taps) and is fully skippable only after this audit's fix (it was a dead end on a failed word-pool fetch).
- Staff skip onboarding entirely; non-staff with no draft in localStorage are bounced to `/lexicore` from `/vocab/onboarding` and replay the game (for example when localStorage is cleared after signing in).
- The main-site sign-in path (`/auth/signin`) never creates a draft, so a user who signs in there and opens LexiCore replays the game. Proposed: when there is no draft but the user is signed in, skip straight to Tracks.

## Flow 3: daily return loop

| # | Screen | Action | Taps | Wait |
|---|---|---|---|---|
| 1 | Open app, /vocab then /vocab/home | none (redirect chain: /vocab, onboarding check, /vocab/home) | 0 | 2 server redirects + SSR + daily-login call |
| 2 | Home | Daily brief overlay (once per day, if awarded) | 1 (dismiss) | brief fetch |
| 3 | Home | Start Today | 1 | route change |
| 4 | Flashcards | Flip + rate per card | 2 per card | none (rating is posted in the background) |
| 5 | Session complete | Take the quiz | 1 | quiz generation, prefetched |
| 6 | Quiz | Select + Confirm per question, +Next | about 2 to 3 per question | answer round trip |
| 7 | Summary | Continue | 1 | none |

Totals for an 8 card theme + 10 question quiz: about 1 + 16 + 1 + 25 + 1 = 44 taps on a good day, 1 tap to the first card. Budget kept in the spec: 1 tap Home to first session screen, at most 2 taps per card. Proposed quiz budget: 2 taps per question (tap to answer, which confirms for choice questions would cut 10 taps; product decision on mis-tap risk).

Reductions: auto-confirm on choice answers (saves about 10 taps per quiz, risk of mis-taps, add undo window); swipe-to-rate is already there (1 gesture per card instead of 2 taps, undocumented to the user beyond the hint); make `/vocab` redirect straight to `/vocab/home` from the PWA manifest start_url (saves two redirects).

## Flow 4: free limit, then /lexicore/upgrade

Limits: 20 flashcard ratings and 2 quizzes per Dhaka day (server enforces after the fact, returns 402 `LEXICORE_LIMIT`).

| # | Screen | What happens | Taps |
|---|---|---|---|
| 1 | Flashcards (card 21) or quiz start | 402 opens `UpgradeModal` over the screen | 0 |
| 2a | Modal | Upgrade (now closed message) | 1 |
| 2b | Modal | Come back tomorrow, goes Home | 1 |
| 3 | /lexicore/upgrade | Before fix: bKash steps, 3 fields, submit, error "Upgrades are closed". After fix: closed message with Back to LexiCore | 1 |

Before the fix the failing path cost about 4 taps, 2 to 3 fields and an upload and ended in a dead end error. After the fix the modal states the limit and when it resets, and the upgrade route is a one-screen explanation.

## Unhappy-path matrix

Status: H handled, W weak, M missing, D dead end. "Fixed" means fixed in this branch.

| Step | Offline | Server error | Expired session | Double submit | Back | Refresh |
|---|---|---|---|---|---|---|
| Welcome thesis/card | H (static) | n/a | W (no sign-in link for returning users; fixed) | n/a | W (leaves site; state is not in history) | H (restarts at thesis; draft kept after game) |
| Diagnostic pool fetch | D (spinner "One moment." forever; fixed) | D (same; fixed) | n/a | n/a | W | W (loses game progress, 60 s replay) |
| Diagnostic answers | H (local state) | n/a | n/a | H (card locked ref) | W | W |
| Auth stage | D (signIn rejection left the button disabled; fixed) | H (/auth/error) | n/a | H (busy) | H (pageshow resets busy) | H (draft restores to auth) |
| Auth error page (non-Gmail, AccessDenied) | n/a | W | n/a | n/a | n/a | n/a |
| Onboarding repair quiz answer | D (every option disabled, no result; fixed) | D (same; fixed) | D (same; fixed, now re-tappable) | H (picked guard) | W | H (restarts at study, draft kept) |
| Onboarding complete POST | H (error line, button re-enabled) | H | W (401 shows "Unauthorized") | H (busy + idempotent API) | W | H |
| Home | H (ConnectionStatus banner) | H (route error.tsx with retry) | W (page redirects go to `/registration/games` or `/auth/signin`, layout wins and sends to `/lexicore`) | n/a | H | H |
| Flashcards rating | H (unsaved banner + retry) | H | D (401 treated as a save failure, Retry loops; fixed with sign-in link) | H (submitting ref, server idempotent) | W (router.back, no confirm, server keeps ratings) | W (restarts from `currentIndex`; server dedups) |
| Quiz | H (recovery key in localStorage, error phase with retry) | H | W (answers fail into unsaved banner) | H | W | H (recovery) |
| Limit modal | H | n/a | n/a | H | H (close goes Home) | H (re-hits 402 on next rating) |
| /lexicore/upgrade | H (load error) | W (generic) | H (signed-out card) | H | H | H |

### Dead ends found

1. Diagnostic word pool fetch fails: "One moment." forever. Fixed: retry and skip.
2. `signIn('google')` rejects (offline): button stuck on "Opening Google…". Fixed: error line, re-enabled.
3. Onboarding repair quiz answer request fails: all options stay disabled, no Next button. Fixed: input re-enabled, error line.
4. Flashcard rating returns 401 (session expired mid-session): "Couldn't save N ratings, Retry" loops forever. Fixed: "You were signed out" with a sign-in link.
5. Limit modal and upgrade page after 5 Dec: advertise a closed offer, form can only fail. Fixed.
6. Returning, signed-out user (expired session, new device) had no sign-in affordance on /lexicore and had to play the whole game first. Fixed: "Already have an account? Sign in" on the first screen.

## Fixes applied

- `src/app/lexicore/WelcomeFlow.tsx`: sign-in link on first screen; diagnostic pool retry and skip; sign-in failure state; signed-in users who finish the game go straight to `/vocab/onboarding` instead of a second Google round trip; Gmail hint copy.
- `src/app/lexicore/page.tsx`: passes `signedIn`.
- `src/app/vocab/onboarding/OnboardingFlow.tsx`: repair quiz answer failure no longer locks the screen.
- `src/app/vocab/(shell)/study/[themeId]/FlashcardScreen.tsx`: 401 shows a sign-in link.
- `src/lib/vocab/plan-constants.ts` (new, client-safe), `plan.ts`, `plan-claims.ts`: `upgradesOpen` exposed on the plan status.
- `src/app/lexicore/upgrade/UpgradeClient.tsx`, `src/components/vocab/UpgradeModal.tsx`: closed-state copy; no payment form or Upgrade button once closed. Pricing and claim logic unchanged.

## Proposed, not done (product or larger)

- The tap reductions above (merge Tracks and Pace, drop welcome overlay, auto-confirm quiz answers, merge card steps).
- `/auth/error` is the light-theme main-site page and its "Try Again" goes to `/auth/signin` (callback lost, lands on `/`). A non-Gmail user sees "not authorized" instead of "use a Gmail account". Proposed: LexiCore-themed error with "Back to LexiCore" and a Gmail message; touches shared auth pages, so left.
- Inconsistent signed-out redirects in `(shell)` pages (`/registration/games?next=` for home and games, `/auth/signin?callbackUrl=` elsewhere). The vocab layout redirect to `/lexicore` currently shadows them. Unify on `/lexicore`.
- Refresh mid-diagnostic loses the game; persist answers in sessionStorage.
- Back from flashcards or quiz exits without confirmation (server state is safe).
- `UnlockAllWordsBanner` and `LockedUnitOverlay` still point at `/lexicore/upgrade` and use raw hex (`#C9A84C`); the banner uses gold for an upgrade CTA, which breaks the colour role (gold is rewards only, crimson play/upgrade).
- Free-limit sheet could show the user's own count ("20 of 20") and the reset time.

## Tap-budget specs

`playwright.lexicore.config.ts`, `tests/lexicore/{tap-budget.ts,welcome-funnel.spec.ts,daily-return.spec.ts}`. The repo's e2e folder is `tests/` (existing `tests/last-word`), so the specs sit in `tests/lexicore/`. Both refuse to run against the production host. Flow 3 needs `LX_SESSION_COOKIE` for a local test DB user and skips otherwise. Selectors for the card and flashcard flip are best guesses and have not been exercised; verify on first run.

Run: `LX_BASE_URL=http://localhost:6974 npx playwright test -c playwright.lexicore.config.ts`.

## Verification

`npx tsc --noEmit` shows only the pre-existing missing `generated-access-control` module errors. eslint on touched files is clean. `npx vitest run src/lib/vocab`: 106 tests passed.
