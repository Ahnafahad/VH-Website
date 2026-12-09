# LexiCore: Screen inventory for UX re-plan

Scope: every user-facing screen, sheet, modal and overlay in `src/app/vocab/**`, `src/app/lexicore/**`, `src/components/vocab/**`, `src/features/last-word/**`. Read 2026-12-09. Describes what exists and what each screen must do, not how it looks. Paths in brackets are relative to `src/`. "unverified" means inferred, not confirmed in running product.

Conventions: Dhaka calendar day is the "day" for streaks, daily quotas, Word Hunt and the Last Word cap. "Free" = no unlimited plan. "Unlimited" = `isUnlimited` (staff role, phase 1, active IBA/FBS course, or live paid claim) [lib/vocab/plan.ts]. Paid access ended 5 Dec 2026 and new claims are closed (`submitClaim` throws "Upgrades are closed") so the upgrade screen is effectively dead end today.

---

## 0. Facts the planner needs first

- Product is dark-first, mobile-first (max content width 430px on phones; desktop gets a 220px sidebar and a wider content column). Light theme exists (`lx-theme` in localStorage).
- 5 bottom tabs: Home, Study, Practice, Board, Games. Profile and Help are not tabs.
- Content hierarchy for study is WordSmart's Unit > Theme > Word (805 words). SAT/GRE words (about 203) exist as syllabus tags; syllabus filter row appears on Study and Practice only when the user can choose (not locked) and more than 1 syllabus exists.
- Every word is open to every user. The free plan caps flashcard ratings (20/day) and quizzes (2/day). Phase-2 "locked theme" UI still exists in code (LockedUnitOverlay, theme `locked` flag) but the current free model does not lock content (unverified whether any user still gets `locked: true`).
- Orphaned (built, never mounted anywhere): `ReviewTab` [app/vocab/(shell)/study/ReviewTab.tsx], `BriefingCards` [components/vocab/BriefingCards.tsx], `AccessRequestSheet` [components/vocab/AccessRequestSheet.tsx], `StepWelcome` (only used in `/ui-preview`). Treat as dead for planning; they show earlier designs (Review tab inside Study, briefing cards, "request access" form with WhatsApp number).
- Copy contains Bangladesh/IBA assumptions in Help, demo slides, Exam Mode label ("IBA Style"), upgrade page (BDT, bKash). Word-count copy says "800".

---

## 1. Screen map (routes and links)

```
/lexicore                         signed-out funnel (WelcomeFlow) [app/lexicore/page.tsx]
  stages: thesis -> card -> diagnostic -> read -> auth(Google)
  signed-in + onboarded or staff -> redirect /vocab
/lexicore/upgrade                 bKash claim form [app/lexicore/upgrade/]
  <- Home "Unlock", UpgradeModal "Upgrade", LockedUnitOverlay "Upgrade"

/vocab                            index, no UI: signed out -> /lexicore;
                                   onboarding incomplete -> /vocab/onboarding; else -> /vocab/home
/vocab/onboarding                 post-signup flow (no tab bar) [OnboardingFlow]
  stages: study(repair words) -> quiz -> result -> tracks(syllabus) -> pace(deadline) -> /vocab/home?activated=1
  staff: auto-complete, skip to home

SHELL (tab bar + sidebar) [app/vocab/(shell)/layout.tsx]
/vocab/home                       Home
  -> recommendation.href (varies, see 3.1)
  -> /vocab/review              (Due stat, only when due > 0)
  -> /vocab/profile             (name/avatar button)
  -> /lexicore/upgrade          (free users: "Unlock")
/vocab/study                      Study library (tabs: By Theme | By Letter)
  -> /vocab/study/[themeId]            flashcards for a theme
       -> /vocab/study/[themeId]/quiz  theme quiz (config sheet, runner, summary)
  -> /vocab/study/letter/[letter]      letter list -> flashcards -> config -> quiz (all in-page phases)
  -> /vocab/study/review?wordIds=..    letter-screen reused as "Review" word set (redirects to /vocab/study if empty)
/vocab/practice                   Practice builder (header "Select Units"/"Select Letters")
  -> /vocab/practice/quiz?themes=..           theme practice
  -> /vocab/practice/quiz?wordIds=..          letter practice
  -> /vocab/practice/quiz?mode=exam           Exam Mode (needs Advanced level)
  -> /vocab/practice/quiz?mode=briefing&wordIds=..  recommendation quiz
/vocab/review                     SRS due flashcards (up to 30)
/vocab/review/quiz                review quiz (QuizConfigSheet + QuizScreen) [ReviewQuizClient]
/vocab/leaderboard                Board (tabs: This Week | All-Time | Hall of Fame)
  -> PublicProfileSheet (tap a row)
/vocab/games                      Games hub
  -> /vocab/games/last-word       (no tab bar)
  -> /vocab/games/word-hunt[?date=YYYY-MM-DD]
  -> /vocab/games/word-charge     (no tab bar)
/vocab/profile[?tab=settings]     Profile | Settings tabs
/vocab/help                       Help centre -> DemoModal (9-slide tour)

Not tabs, reachable only by link: Profile (Home name button, desktop sidebar footer), Help (Profile Settings "Links"), Review (Home Due stat or recommendation).
Global overlays render over every shell route (section 5). Legacy outside scope: /games/vocab-quiz.
```

Redirect rules:
- Server pages redirect signed-out users to `/auth/signin?callbackUrl=...` (Study, Profile, flashcard) or `/registration/games?next=...` (Home, Word Hunt, Last Word) or `/lexicore` (root layout). Inconsistent sign-in targets (see pain points).
- `/vocab/home` with no progress row -> `/vocab/onboarding`.

---

## 2. Navigation model (current)

Mobile (< md):
- Fixed bottom bar, 5 tabs, icon + label: Home, Study, Practice, Board, Games [components/vocab/BottomNav.tsx]. Active tab = pathname prefix match; `/vocab/review*` highlights Study. A 2px indicator slides between tabs.
- Bar is hidden on: any `/quiz` route, theme flashcard sessions (`/vocab/study/[themeId]`, not `/study/review`), Word Charge, Last Word. It stays visible on Word Hunt, Review (flashcards), Letter list, Practice, Profile, Help, Onboarding is outside the shell (no bar).
- Back stack: no in-app back bar on tab pages. Sub-screens use `router.back()` (flashcards, review, letter, Last Word uses a Link to /vocab/games, Word Hunt navigates to /vocab/games). Quiz exit routes to a fixed hub by session type (practice/exam/briefing -> /vocab/practice, others -> /vocab/study). Quiz summary "Continue" always goes to /vocab/study, even for practice/exam/review quizzes.
- Navigation uses a safe-navigate watchdog that falls back to hard navigation if a soft navigation stalls (a few seconds).

Desktop (>= md):
- Fixed 220px left sidebar with the same 5 items (label "Leaderboard" instead of "Board"), a "VH Website" link back to the main site, and a user footer (avatar + name) that opens Profile [components/vocab/DesktopSidebar.tsx]. Bottom bar is hidden.
- Sidebar stays on every shell route including fullscreen games (unverified whether games hide it).

Entry points to Profile: Home name button; sidebar footer. No Profile entry on Study/Practice/Board/Games headers.
Entry to Help: Profile > Settings > Links only.
Entry to Review: Home "Due" stat (when > 0) and the recommendation when kind involves due words (see 3.1); no tab.
Entry to Upgrade: Home footer "Unlock" (free), UpgradeModal, LockedUnitOverlay.

Page transitions: shared `PageTransition` wrapper on content; each route has a `loading.tsx` skeleton (Home, Study, Practice, Games, Leaderboard, Profile, Review, flashcard, quiz).
Error boundaries: `(shell)/error.tsx` and `study/error.tsx` render `VocabErrorState` ("This page didn't load" / "Your study units didn't load", retry button, "Return home" link).

---

## 3. Screens

### 3.1 Home `/vocab/home`
- Purpose: show the one recommended next action, streak, due count, daily goal and mastery.
- Entry: bottom tab, post-onboarding redirect (`?activated=1`), `/vocab` redirect, sign-in redirect, "Continue studying" from review complete, quiz error exits.
- Data shown (in order, mobile):
  1. Header: first name (italic display, button to Profile, with avatar glyph) and total points ("N pts", gold, animated number).
  2. Recommended-next card: eyebrow "Recommended next", est. minutes ("About N min"), illustration (by kind), title, reason sentence, primary button (label = `recommendation.action`).
  3. Deadline banner (only if target date passed): "Your target date has passed." / "Update your deadline to get back on track." / "Update deadline".
  4. Stat pair: Streak (days; ember icon when > 0; one-time celebration when streak rose since last seen on this device) | Due (words; tappable when > 0; green when 0).
  5. Goal card: progress ring (goalProgress %), "Today's goal", daily target number + "words", status line ("Nothing reviewed yet today" / "N% complete" / "Goal complete"); divider; Word mastery segmented bar (Mastered/Strong/Familiar/Learning/New with counts) and "total / pool" count. Pool constant = 104 (free) or 805 (paid), stale vs real library.
  6. Weekly recall line: "This week: recall N words" with "x / N" or "Done" and a hairline bar.
  7. Free plan line (free only): lock icon, "Free plan: 20 cards + 2 quizzes a day", "Unlock" button.
- Fields in `HomeData` but NOT shown now: weeklyPoints, lastStudyUnit, sessions, phase, nextDueIso (used for notifications only).
- Recommendation kinds [lib/vocab/home-data.ts]:
  - `resume` -> active quiz href, action "Resume quiz", title "Finish your N-question recall check".
  - `repeat_offenders` -> `/vocab/practice/quiz?mode=briefing&wordIds=...` (priority > 40, at least 5 words).
  - `deadline_file` -> `/vocab/practice`, action "Work the file" (has deadline).
  - `fresh` -> theme quiz ("Test your recall"), theme flashcards, or `/vocab/study` ("Start learning").
- Actions: name button -> Profile; recommendation button -> href (also fires retention event); Due stat -> `/vocab/review`; Unlock -> `/lexicore/upgrade`; deadline banner button -> opens deadline editing (see 3.15).
- States:
  - loading: `home/loading.tsx` skeleton.
  - first-time: after onboarding, full-screen "Welcome in, {name}." overlay with L mark, "Everything you just set up is ready. This is where the list lives now.", button "Let's go". Also shows free-plan line.
  - empty/new user: goal 0, "Nothing reviewed yet today", mastery bar empty.
  - completed: "Goal complete" in green; Due 0 shown green with no icon.
  - error: route error boundary; no offline-specific state on the page (global ConnectionStatus covers it).
  - locked/free-limit: no on-page lock; free line only.
- Overlays that can appear on Home (stack, see section 5): FullAccessDeadlineModal, NewSyllabusesModal, ReducedOnboardingModal, ActivationWelcome, DailyBrief/Dossier, BadgeCelebration, InstallPrompt, ConnectionStatus.
- Roles: free sees plan line; unlimited/staff do not (`hasPaidAccess`). Staff never see onboarding.
- Copy that must exist: "Recommended next", "About N min", "Streak", "Due", "Today's goal", "Word mastery", "This week: recall N words", "Free plan: 20 cards + 2 quizzes a day", "Unlock".
- Dependencies: server `getHomeData` (no client API on load); `/api/vocab/daily-login` and `/api/vocab/daily-message` from the shell; warms study + practice caches after response.

### 3.2 Study library `/vocab/study`
- Purpose: choose a theme (or letter) to study with flashcards then quiz.
- Entry: tab; Home recommendation; quiz "Continue".
- Data: title "Study"; syllabus filter row (only if not locked and > 1 syllabus; label "Filter by syllabus", checkbox chips; selection saved to server); tab switch "By Theme" | "By Letter".
  - By Theme: unit accordions (first open by default). Unit header: marker icon, unit name, "{completePct}% complete . {n} themes", progress bar, chevron. Theme row: name, "{n} words", "Resume ->" on the resume theme, status chip (Not Started / Cards Done / Quiz Pending / Complete), lock icon if locked.
  - By Letter: grid of letter cards (letter, studied/mastered/total counts, mastery bar).
- Actions: expand/collapse unit; tap theme -> `/vocab/study/[themeId]`; tap letter -> `/vocab/study/letter/[letter]`; filter chips; tabs. Locked themes are inert (opacity 0.3).
- States: loading skeleton (`study/loading.tsx`); empty units: "No units available yet. Check back soon."; empty letters: "Library empty / No words in the library yet."; error: "Your study units didn't load" with "Load study plan"; completed: when every unlocked theme is complete AND the syllabus filter is not narrowed, whole screen is replaced by AllWordsReviewedScreen (see 3.14) with a "Review Card Decks" escape; locked unit (all themes locked) renders LockedUnitOverlay in place of the accordion.
- Roles: no difference in the screen; free limits hit later inside flashcards/quiz.
- Copy: "Study", "By Theme", "By Letter", status chip labels, "Resume ->".
- Dependencies: `getStudyData`, `getLetterIndex`, `PATCH /api/vocab/syllabuses`.
- Note: resume card, briefing cards and Review tab described in older docs are no longer rendered.

### 3.3 Theme flashcards `/vocab/study/[themeId]`
- Purpose: flip and self-rate every word in a theme.
- Entry: Study theme row; Home recommendation; "Review Again"; quiz exit for study quizzes returns to /vocab/study.
- Tab bar hidden (focused flow).
- Data: back button, theme name, "{i} / {n}", progress bar, the living flashcard (word, part of speech; on flip: definition (standard or short variant), example, synonyms, connotation tag, "don't confuse with" contrast note, depending on user's card prefs), speaker button ("Hear {word} pronounced"), flip-back control, prompt "Tap the card to reveal — then rate yourself".
- Actions: tap card = flip; drag/swipe card = rate (swipe is got-it/missed only); three buttons after flip: Missed, Unsure, Got It (fixed at bottom); speaker = browser speech; back = `router.back()`.
- Resumable: session is saved per user and theme; ratings restored.
- States:
  - save failure: banner "Couldn't save N rating(s)." with "Retry" / "Retrying..." (ratings stay local until retried).
  - free-limit (20 ratings/day): UpgradeModal kind=cards on a 402; close sends user to Home.
  - completed: "Deck Complete" screen: theme name, score ring (% got it), three counts (Got It / Unsure / Missed), primary "Take the Quiz ->", secondary "Review Again" (resets local session).
  - offline: ConnectionStatus overlay; saves queue as unsaved.
  - loading: skeleton; invalid id redirects to /vocab/study.
- Overlays: BadgeCelebration (first_step, review_regular, speed_demon etc.), UpgradeModal.
- Roles: free capped at 20 ratings/day; unlimited uncapped.
- Dependencies: `getFlashcardSession`, `POST /api/vocab/flashcard/[themeId]/rate`, `/api/vocab/practice/rate` (for review words).

### 3.4 Quiz flow (shared runner) `QuizScreen`
Used by theme quiz (`/vocab/study/[themeId]/quiz`, type study), practice, exam, briefing, letter, review quizzes. Tab bar hidden on every `/quiz` route.
Phases:
1. Config sheet (bottom sheet over blank page): "Configure Quiz", Questions 10/15/20, "Timed Mode" toggle, "Per Question" 15s/30s/45s/1m (shown when timed), Start button. Settings persist in localStorage. Cancel = back. Quiz generation is prefetched while this sheet is open.
2. Generating: "Generating your quiz...", rotating word hints, "Powered by AI", "Cancel". After 15 s a "slow" state appears (unverified copy).
3. Question screen: exit (X, "Exit quiz"), question type label (Fill in the blank, Analogy, Correct usage, Synonym, Antonym, Type the word, Type the missing word), "Q i / n", "in a row" chip from 3 correct in a row, live "+N" points chip with float animation, progress bar, optional timer bar (timed mode, urgent state near 0), question text, options A-E (keyboard 1-5) or typed answer field ("Type your answer..."), buttons "Submit Answer" -> "Confirm" (two-step) / "Checking..." / "Retrying...". After answer: "Correct." / "Incorrect." with explanation, auto-advance (timed mode auto-submits at 0).
4. Summary: score ring with %, optional seal artwork (80%+), "Passed!" or "Keep going!", "{k} of {n} correct . pass threshold {t}%", "+N bonus points" pill, buttons: Continue (always to /vocab/study), "Review N weak words" (to /vocab/practice, only if any wrong), "Share this milestone" (native/web share text "I recalled k of n words in LexiCore today."), then a per-question review list ("Review . tap any row to see breakdown", expand shows Explanation and Options with correct/chosen marked).
- States: error "Quiz unavailable" + reason + "Try again" + back; free-limit: UpgradeModal kind=quizzes (full replacement of the screen), close -> Home; summary load failure -> error with "Couldn't load your quiz results."; offline: unsent answers retained and flushed.
- Overlays: BadgeCelebration after summary, Celebration confetti on pass below 80%, Burst at 80%+.
- Roles: free 2 quizzes/day; generation anti-abuse caps apply to all (hourly/daily/weekly; copy shown through reason text, unverified).
- Dependencies: `/api/vocab/quiz/generate`, `/quiz/answer`, `/quiz/summary/[sessionId]`.
- Gaps: no pause/resume mid-quiz UI besides exit; exit confirmation not found (unverified).

### 3.5 Letter study `/vocab/study/letter/[letter]` (also `/vocab/study/review?wordIds=`)
- Purpose: list one letter's words, then flashcards and quiz over them. Same screen is reused for "Review" word sets with the title "Review".
- Entry: Study > By Letter; Practice letter tab (goes to practice quiz instead); review links.
- Data: back, big letter, "{n} words", mastery progress bar "{pct}% complete . {learned} of {total} learned", word rows with level; UnlockAllWordsBanner ("Unlock all words") for locked subsets.
- Actions: "Start Flashcards" -> in-page flashcard phase (uses FlashcardScreen); "Practice Quiz" -> QuizConfigSheet -> QuizScreen type letter (in-page phases, no URL change).
- States: empty (no unlocked words) hides actions; in-page phases hide the tab bar only if URL matches (it does not, so tab bar remains visible during letter flashcards: unverified).
- Dependencies: `letter-data`, card prefs, same rating APIs.

### 3.6 Practice builder `/vocab/practice`
- Purpose: build a custom quiz from units/themes or letters, or start Exam Mode.
- Entry: tab; recommendation (deadline_file); quiz summary "Review N weak words"; quiz exit.
- Data: title "Select Units" / "Select Letters" (follows tab); syllabus filter row (as Study); Exam Mode card ("Exam Mode", tag "IBA Style", description "Synonyms, antonyms, analogies & sentence completion — real test format" or locked text "Unlocks at Advanced level — complete 70% of all themes to qualify"); tabs "By Unit" | "By Letter"; global "{n} units . {m} themes" with "Select all"/"Deselect all"; unit accordions with tri-state selection and per-unit "Select all themes in this unit"; or letter grid with chips STD (studied), MSTR (mastered), TOT (total) and mastery bar.
- Actions: toggle themes/letters; Exam Mode card (enabled only at Advanced level) -> `/vocab/practice/quiz?mode=exam`; floating "Start Practice" button appears once something is selected: "{n} themes selected . up to {min(words,20)} questions" -> `/vocab/practice/quiz?themes=...` or `?wordIds=...`.
- States: loading skeleton; empty "No units yet / Units will appear here once the word bank is loaded."; letters empty "No words in the library yet."; exam locked (greyed icon, not tappable); no selection hides the Start button.
- Roles: none; free quiz cap applies at the quiz.
- Copy: "Start Practice", "Exam Mode", "IBA Style", "Select all", "STD / MSTR / TOT".
- Dependencies: `getPracticePageData`, `PATCH /api/vocab/syllabuses`.
- Note: this page and Study overlap (both list units/themes and letters with the same filter).

### 3.7 Review (SRS) `/vocab/review`
- Purpose: rate words that are due today.
- Entry: Home Due stat; recommendation text mentions; `/vocab/review/quiz` offers a quiz over the same set.
- Data: back "Review", "i / n", progress bar, flashcard front (word, part of speech, level) and back (definition, example), rating buttons Missed / Unsure / Got It.
- Actions: tap to flip ("Tap to reveal definition" / "Card revealed"), rate -> advances after save; back.
- States: empty "All caught up / No words due for review right now." with "<- Go back"; complete "Caught up!", "{n} words reviewed", KNOWN and MISSED counts, "Back to Home", "Continue studying ->"; save failure keeps the card and retries on next tap (no banner here); free-limit -> UpgradeModal kind=cards, close -> Home.
- Limits: up to 30 due words (`REVIEW_WORD_LIMIT`). Re-rating a not-yet-due word earns 0 points.
- Overlays: Celebration confetti on complete; BadgeCelebration.
- Dependencies: server query in `review/page.tsx`; `POST /api/vocab/practice/rate`.
- Note: "Weak words" list exists only in orphaned ReviewTab.

### 3.8 Leaderboard `/vocab/leaderboard`
- Purpose: compare weekly/all-time points; view past winners.
- Entry: tab "Board".
- Data: title "Leaderboard", tabs "This Week" | "All-Time" | "Hall of Fame"; "Your rank . {tab}" banner with "#rank" and points; top 3 podium (Gold/Silver/Bronze labels), divider "Ranking", rows rank 4 to 20 (rank, display name, points, "pts"; own row highlighted and scrolled into view); Hall of Fame: last 12 weekly top-3 entries.
- Actions: tap any row -> PublicProfileSheet; tab switch; Hall of Fame empty text.
- States: loading skeleton; empty "No rankings yet. Be the first!"; Hall of Fame empty "No champions yet." / "Complete a full week to claim your place in history."; error (unverified, no explicit copy found).
- Notes: shows real Google names (no nickname). Weekly resets Sunday 00:00 Dhaka.
- Dependencies: `leaderboard-data` (server), `/api/vocab/leaderboard/{weekly,alltime}`.

### 3.9 Public profile sheet (overlay on Leaderboard)
- Purpose: show another learner's summary.
- Data: name, member since, Total Points, Words Mastered, Best Streak (with "d"), "Distinctions" (earned badges grid) or "No distinctions yet".
- Actions: Close; retry on error ("Something went wrong. Please try again." / "Retry").
- Dependencies: `public-profile` API.

### 3.10 Games hub `/vocab/games`
- Purpose: pick a game and see today's state.
- Entry: tab "Games"; game exits.
- Data: eyebrow "Games", title "Word games". Cards in order: Last Word ("Meaning in context", "Follow the context and pick the word that fits now. Every choice is judged and earns LexiCore points.", shows saved/due summary, button Continue/Play); Word Hunt hero (tag "Daily Challenge", state line: "Not started" / "Attempt N of 6" / "Round over", button "Play today's round" / "Continue" / "Review round"); "Quick play" section with Word Charge card (tag "Quick Play", "Positive or negative? 30 seconds.", personal best, "Play"); "Past rounds" list (date, status "Not solved"/"In progress"/solved, "Catch up . 1/4 points"; first 7 shown then "Show all N rounds").
- States: loading skeleton hero; load error "Couldn't load today's round. Check your connection and try again."; empty past rounds "Your first round starts today — come back tomorrow for more."; no round for the date -> game screen error.
- Actions: Play per card; past round row -> `/vocab/games/word-hunt?date=`.
- Dependencies: `/api/vocab/game/*` (state, archive), `/api/vocab/games/leaderboard`, `/api/vocab/word-charge/*`, `/api/last-word/progress`.

### 3.11 Word Hunt `/vocab/games/word-hunt[?date=]`
- Purpose: daily 6-guess word puzzle; each guess requires a sentence judged by AI.
- Entry: Games hub hero; archive rows (catch-up, quarter points).
- Tab bar visible.
- Data: header (back, "Word Hunt", optional "Catch-up round . 1/4 points"); attempt tracker "Attempt N of 6"; clue dossier (Topic, Word type, Letters, Tone: Positive/Negative/Neutral); clue feed unlocking per wrong guess (What sets it apart, Characteristics, In context, First letter, "Pick a candidate" multiple choice); guess history ("Your guesses", chips: Clear/Basic/Revised sentence ratings; relation labels Correct!/Very close/Related/Same topic/Opposite/Unrelated); sticky input bar: word input ("Your guess"), sentence input ("Use it in a sentence"), submit button "Submit guess" / "Evaluating your sentence..." / "Revise sentence".
- Actions: type or pick a candidate; submit; revise a rejected sentence (does not use an attempt); back to games.
- States: loading; error "Round unavailable" with "There's no round for this date yet." / "This round isn't available yet — check back on the day." / "Something went wrong loading this round."; submit error "Could not evaluate — try again" (AI judge down, attempt not consumed) or "Network error — please try again."; reject feedback inline; finished: RevealCard ("Round complete", "What happened", Word points, Sentence points, catch-up note, "Round total", "Your balance") plus MiniLeaderboard ("Top Run" / "Lifetime").
- Overlays: BadgeCelebration (vocab_game_*).
- Roles: same for all; content ends 1 Jan 2027 (hand-authored).
- Dependencies: `/api/vocab/game/{state,guess,revise,archive}`.

### 3.12 Word Charge `/vocab/games/word-charge`
- Purpose: 30-second swipe sprint, classify words positive/negative, 3 lives.
- Entry: Games hub. Tab bar hidden.
- Phases: loading, error, intro (first time only: "Words carry a charge.", sample words Confident "+ Positive" and Arrogant "- Negative", "Wrong answers pause the timer and teach you the word — but cost a life. Three wrong ends the round."), 3-2-1 countdown, playing, explain (wrong-answer sheet, timer paused: word, positive/negative, definition, speaker, "Continue ->"), help sheet ("Not sure?" reveals meaning; choose or "Skip word"), paused (Paused / Resume / Exit), finishing, results.
- Playing data: timer, lives, charge streak, card with word, swipe left = Negative, swipe right = Positive (buttons and arrow keys), "Pause game", "How to play" link.
- Results: headline by performance (Perfect round / Excellent / Good round / Keep charging), "Points earned", Correct / Wrong / Skipped / Streak, accuracy, "Words to review" list (speaker per word), MiniLeaderboard, "Play again ->", "Back to games".
- States: save error with "Retry" on results; time up flash "Time!"; tab hidden = auto pause; reduced motion honoured.
- Dependencies: `/api/vocab/word-charge/{round,finish}`.

### 3.13 Last Word `/vocab/games/last-word[?preview=set_id]`
- Purpose: read a situation revealed beat by beat and choose the best of 2-5 near-synonyms as details change.
- Entry: Games hub (first card). Own full-screen layout, tab bar hidden, own header with back link to /vocab/games, settings gear, session points.
- Screens/phases (state machine): Home (launch), Round (beats), Feedback, Card (tutorial/contrast messages between rounds), Recap, Mastery Map, Paused, Settings panel.
  - Home: eyebrow "THE SEMANTIC CHAMBER", "Meaning moves. Move with it.", lede, optional resume panel ("Pick up where you left off", "N choices so far . N pts", "Resume", "Save and stop"), primary "Enter the chamber" / "Continue", secondary "Quick Run" (disabled until progress), "Review . N" (disabled if none due), "Map", footer "Play as long as you like. Progress saves as you go." No content: "No distinctions are published yet. / Check back soon."
  - Round: beat dots, role label (LEARN THE FEEL / REVISION / ANOTHER LOOK), context label (READ THE SITUATION / NEW EVIDENCE / THE TURNING POINT / PAUSED), situation text, expandable earlier beats, word choices (tap, swipe, keys 1-5 or arrows), hint button (up to 3 levels), lock button ("Have the last word" on final beat), hint line; per-beat verdict status line.
  - Feedback: verdict ("{word} fits." / "You held your ground."), picks marked BEST FIT / YOUR PICK, points line, short feedback, contrast rule, "Why?" disclosure (decisive clue, deep feedback, counterfactual, per-beat list), "Finish", "Continue".
  - Card: "LEARN THE FEEL" messages and "THE BOUNDARY" 2-word contrast.
  - Recap: "TODAY YOU SHARPENED / A little more precise.", per-pair rows with status (NEW, GETTING IT, RELIABLE, FLUENT, MASTERED, REVIEW DUE), lines for points earned, daily cap reached ("You reached today's Last Word limit..."), misconceptions corrected, next review ("later today" / "tomorrow" / "in N days"), save status, "Retry saving"; buttons Continue, "Chamber", Map.
  - Mastery Map: words on a ring, lines = distinctions, word buttons filter, list of distinctions with boundary rule and status; "Close".
  - Settings panel: Presentation (Automatic/Full 3D/Standard/Lite), Reduced motion, Sound effects, Ambient music, Haptics, "Self-paced: no timers. You can change your mind until you lock.", Pause, Finish session, Done.
- States: loading "Opening the chamber..."; failed "The chamber could not load. Check your connection and refresh."; progress save states ("Progress saves to your account." / "Progress stays on this browser. Sign in to keep it everywhere." / "Progress could not load. You can still play; saving can be retried." / "Your last round has not saved yet. It will retry." / "Save failed. Your session is kept on this device." / "Saving your distinctions..." / "Saved to your account." / "Saved on this browser."); restored session ("RESTORE" status text).
- Roles: staff can add `?preview=<set_id>` to play an unapproved set; players cannot. Daily cap 520 points.
- Dependencies: `GET/POST /api/last-word/progress`; content JSON cached by the service worker (7 days, stale-while-revalidate); 3D chamber (WebGL) falls back to Lite tier.
- Note: separate visual language (own CSS `last-word.css`, own icons, own buttons).

### 3.14 All words reviewed (replaces Study when finished) [components/vocab/AllWordsReviewedScreen.tsx]
- Purpose: end-of-library celebration.
- Data: "Lexicon Complete", "All Words Reviewed", counts: Words, Points, Total.
- Actions: "Review Card Decks" (returns to Study list), "Practice Mode" (-> Practice), "View Profile".
- Trigger: every unlocked theme complete and syllabus filter not narrowed.

### 3.15 Profile `/vocab/profile[?tab=settings]`
Two tabs: Profile | Settings (URL updates without navigation).
Profile tab:
- Header: hex avatar with initials (Google photo not used here), name with edit control ("Edit name", "Save name", "Cancel"), member since, streak ember artwork by milestone (3/7/30/100).
- "Statistics": Total Points, Streak, Best Streak.
- "Word Progress": "{mastered} / {total} mastered", bar, per-level counts (New, Learning, Familiar, Strong, Mastered).
- "Distinctions" (badges): grid of earned badges (shelf shows a subset; "Show all N" / "Show fewer"); empty "No distinctions yet. / Complete study sessions and quizzes to earn your first badge."; tap badge -> badge detail bottom sheet (name, description, category, earned date, progress for unearned: unverified). Ultimate badges hidden unless staff enabled.
- "The Lexicon": button "Browse all N words" -> search box "Search words..." with clear, virtualized list (word, part of speech, mastery colour dot), "No words found".
Settings tab ("Preferences", "Calibrate your study environment"):
- "Your Card": live card preview with toggles for what the card shows (definition style, example, synonyms, connotation, contrast). Error: "That change did not save. Try again."
- "Study Deadline": large date, days remaining, "Due today", "Daily N words", "No deadline set", buttons "Edit Deadline" / "Set Deadline", "Clear"; opens a bottom sheet "Set Study Deadline" ("Deadline Date", "Estimated daily target: N words/day", "Cancel", "Confirm Deadline"/"Saving...").
- "Appearance": Dark Mode toggle ("The vault is sealed in shadow" / "The archive opens to light").
- "Notifications": Push Notifications (states: "Not supported on this device", "Permission denied — enable in browser settings", "Updating..."), "Daily Reminder" (19:30, native Android only), Sound Effects, Haptic Feedback.
- "Accessibility": Reduce Motion, Larger Text.
- "Email Summary": Weekly Summary toggle.
- "Links": "<- VH Website / Return to main site", "? Help / Guides, SRS, badges & more".
- "Danger Zone": "Sign Out of LexiCore" -> confirm dialog "Sign out?" / "Your progress is saved in the vault." / "Stay" / "Sign Out".
- Not found in Profile/Settings: syllabus selection (only a filter row on Study/Practice, hidden when locked), account deletion, language, payment/plan status.
- States: loading skeleton; save errors per control; roles: none visible except ultimate badges.
- Dependencies: server `ProfileData`; APIs for name, card prefs, deadline, notifications, email summary, push subscribe.

### 3.16 Help `/vocab/help`
- Purpose: static FAQ and tour launcher.
- Data: title "How LexiCore works", sub "Everything you need to know about flashcards, quizzes, SRS, and badges.", "New here? See the app walkthrough." with "Take the tour" (opens DemoModal with 9 slides: Home, Themes, Letters, Flashcards, Review, Sessions, Scoring, Points & Streaks, Completion). Accordion topics: What is LexiCore?, Points & Streaks, Mastery Levels, Flashcards & SRS, Flashcard Flow, Themes & Units, Letters (A-Z), Quizzes, Points earned per action, Badges & Achievements, Free plan and unlimited access. Footer "Still confused? Reach out via Facebook or WhatsApp — we reply fast."
- Actions: expand/collapse, "Back", "Take the tour".
- Copy issues: "800 curated words", "Bangladesh university admissions — IBA DU, BUP, and DU FBS"; tour slide copy "your IBA/BUP exam". Tour describes Home/Study layouts that no longer match.

### 3.17 Upgrade `/lexicore/upgrade` [app/lexicore/upgrade/UpgradeClient.tsx]
- Purpose: pay by bKash and claim unlimited access.
- Entry: Home "Unlock", UpgradeModal, LockedUnitOverlay.
- States: signed out ("Upgrade LexiCore", "Sign in first so we can attach the upgrade to your account.", "Continue with Google"); loading "Loading..."; load error "Something went wrong" + "Back to LexiCore"; already unlimited "You already have unlimited LexiCore" + "Go to LexiCore"; claim active "You now have unlimited access / Unlimited flashcards and quizzes until {date}." ; claim held "We got your claim / Access opens once we confirm the payment."; previous rejection notice "Your last claim was not accepted. / You can send a new claim below."; form: "Upgrade", "Have a code?" "Enter code" "Apply" (invalid: "That code is not valid."), "Send money by bKash to" (number + copy), "Transaction ID" (e.g. 9H7K2LM4QX), "bKash number you sent from (optional)", "Payment screenshot (optional, JPG/PNG/WebP, max 5 MB)", "Submit payment" / "Sending..."; errors "Could not submit your claim", screenshot errors.
- Actual current behaviour: submission is closed server-side after 5 Dec 2026 (error surfaces as "Could not submit your claim" or the server message; unverified exact copy).
- Currency BDT only.

### 3.18 Signed-out funnel `/lexicore` [app/lexicore/WelcomeFlow.tsx]
No shell, no tab bar. Stages (single screen swapping content):
1. thesis: the product claim (headline fragment "isn't knowing ..."), button "Show me".
2. card: build your own flashcard on a demo word (toggles for what it shows), prompt "Your card. Keep what helps you, drop what doesn't." / "Tap the card.", button "This is my card".
3. diagnostic: "Let's find out what you already know." "Start"; then swipe diagnostic: "does this word feel good or bad?" with Bad / Good, 30-60 s adaptive, "One moment." while loading; items from the public diagnostic API (60/h/IP).
4. read: L's verdict. Outcomes: "We ran out of time before you ran out of words." / "Nothing broke — you cleared {tier}. We'll start where it does." / "You held up against {tier}, then {n} words..." with tested/instinctive/worth a closer look counts, "in a sentence, not a definition.", button "Keep going".
5. auth: "Sign in and I'll pick those words back up where they fell." or "Sign in and we'll start at the edge of what you know.", "Continue with Google" / "Opening Google...", "Save your progress and card preferences."; "Start over" link. In-app browser (Instagram/Facebook): explanatory message ("Google doesn't allow sign-in inside the {app} app. Open this page in Chrome/Safari. Your result comes with you."), "Link copied. Paste it in your browser." / "Or copy the link", "Try Google here anyway".
- State persisted in localStorage `lexicore.onboarding.v1` (and in `?d=` for in-app handoff).
- Roles: signed-in and onboarded, or staff -> redirected to /vocab.
- Dependencies: public diagnostic API, NextAuth Google (only @gmail.com accepted; others fail at sign-in).
- Also in code: page metadata "LexiCore — learn words you can actually use".

### 3.19 Post-signup onboarding `/vocab/onboarding` [app/vocab/onboarding/OnboardingFlow.tsx]
- Purpose: repair missed diagnostic words, set exam focus, pace and date.
- Stages: study ("This is the word" / "These are the N words", "Now test me" / "Next word"), quiz ("Writing your sentences..." / "Writing you a sentence for each one."), result ("Nothing broke, {name} — so we start at the edge instead." / "That word" / "All N"; "They have not stuck yet. That is what review is for — you will see them again tomorrow."; "back in context" / "into review"; "same loop, on a longer list."; button "Set up my list"), tracks ("What are you actually studying for? Pick as many as apply." "Continue" / "Continue with N"), pace ("How hard are you going at this?" options Steady (3 words a day), Serious (6 words a day), Deadline (12 words a day); "Promise"; "Exam date, if you have one"; submit "Setting up..."; errors "Your setup could not be saved. Try again.").
- Blocked overlays: LexiWrap does not open here.
- Roles: staff skip.

---

## 4. Sheets, modals, banners (component-level)

| Component | Triggered by | Content | Dismiss |
|---|---|---|---|
| UpgradeModal [UpgradeModal.tsx] | 402 from flashcard rate or quiz generate; kind cards or quizzes | Title "You've used today's free flashcards (20/day)" / "...quizzes (2/day)" or "Get unlimited LexiCore"; "Free plan"; "Upgrade for ৳200 — unlimited flashcards and quizzes until 5 Dec." (expired date); buttons "Upgrade for ৳200", "Come back tomorrow", Close | close routes to Home from the callers |
| QuizConfigSheet | Entering any quiz route | See 3.4 | Cancel/back |
| FullAccessDeadlineModal | Home, when `promptFullAccessDeadline` (user newly got full access) | "You now have full access", "You've been upgraded to all 805+ words. When do you want to finish the entire list by?", date picker (min +7 days), "~N words to review per day", "Lock in my target date" | no cancel found |
| NewSyllabusesModal | Home, when syllabus set changed since last seen | "New syllabuses are here", "Pick any you want to study for — you can change this later from Study or Practice.", list with checkboxes, "Add syllabuses"/"Add N syllabus(es)", "Not now", error "Couldn't save that — check your connection and try again." | Not now (marks seen) |
| ReducedOnboardingModal | Home, for old syllabus-locked users | Stage 1 "Set up your card" ("Keep what helps you, drop what doesn't. Tap the card to flip it.", "This is my card"); stage 2 "What are you studying for?" ("Pick one or more — this decides which words you'll see.", "Confirm and continue", "Saving...") | none |
| DeadlineBanner | Home, target date passed | "Your target date has passed. Update your deadline to get back on track." "Update deadline" / "Update" | inline only |
| LockedUnitOverlay | Study unit where every theme locked | "Requires full LexiCore access to unlock.", "Upgrade", aria "Request access to unlock {unit}" | n/a |
| UnlockAllWordsBanner | Letter study with locked words | "Unlock all words" | n/a |
| SyllabusFilterRow | Study, Practice | "Filter by syllabus", chips, save error text | n/a |
| PublicProfileSheet | Leaderboard row tap | See 3.9 | Close |
| Badge detail sheet | Profile badge tap | badge details | swipe down / scrim |
| Deadline sheet | Profile Settings | See 3.15 | Cancel / swipe |
| Sign-out confirm | Profile Settings | See 3.15 | Stay |
| ExplainSheet (Word Charge) | Wrong answer | See 3.12 | "Continue ->" |
| DemoModal | Help "Take the tour" | 9 slides | close |
| ConnectionStatus | Offline / slow API probe | Toast at top: "Your connection dropped" / "LexiCore is taking longer than usual" / "Checking your connection..." / "You're back online"; text "Stay on this screen. We'll keep your place while you reconnect." / "Saved answers are safe while we reconnect." / "Your learning session can continue."; button "Try again" | auto-hide 2.6 s after online |
| VocabErrorState | Route errors | "This page didn't load", "Your progress is safe. Check your connection and try again.", "Try again", "Return home" | n/a |
| Celebration (confetti) | Review complete, quiz pass under 80%, All-reviewed | non-text | auto |

Orphans (do not exist in any flow): AccessRequestSheet, BriefingCards, ReviewTab.

---

## 5. Global overlays and trigger priority

Mounted in `(shell)/layout.tsx` unless noted. z-index tokens [lib/vocab/ui.ts] `LX_Z`: sheet 60, modal 70, celebration 80, toast 90. Other fixed layers: InstallPrompt 45, DailyBrief 45, ConnectionStatus 80 (top), AppUpdatePrompt 100, DailyDossier 90 (toast level), LexiWrap button 60.

| # | Overlay | Trigger | Frequency/gate | Surface | Blocks input? |
|---|---|---|---|---|---|
| 1 | AppUpdatePrompt | Native Android app only; `/api/vocab/app-version` shows newer or minimum version | "Not now" stores skipped version unless required | Modal, z100: "A sharper LexiCore is ready.", "This update is required to keep sessions and progress working safely." / "Update for the latest learning improvements and Android refinements.", "Update LexiCore", "Not now" | Yes (required version cannot be dismissed) |
| 2 | ConnectionStatus | Browser offline event or failing probe | on change; auto-hide after back online | Top toast | No |
| 3 | BadgeCelebration (queued) | `earnedBadges` returned by daily-login, flashcard complete, quiz summary, game complete, leaderboard reset | FIFO queue, one at a time, tap to dismiss ("Collect"); duplicates by id removed | Full-screen z80: "Achievement Unlocked", badge art, name, description, category | Yes |
| 4 | Daily note from L | First `daily-login` of the Dhaka day returns `awarded:true` and `/api/vocab/daily-message` returns text | once per day per device (`lx-dossier-<date>`); first ever time opens expanded | Collapsed banner "Today's note from L" with "Read" and dismiss; expanded full-screen "dossier" ("Filed by L . Confidential", "Continue", auto-closes after 10 s) | Banner no; dossier yes |
| 5 | Streak celebration | Home mount, streak value higher than last stored value on this device (`lx-streak-seen`) | once per increase | Inline on Home stat (ember, rolling number, ring) | No |
| 6 | Home modals: FullAccessDeadlineModal, NewSyllabusesModal, ReducedOnboardingModal | Server flags in `HomeData` | until completed | Centered modals z70 | Yes |
| 7 | ActivationWelcome | `?activated=1` after onboarding | once | Full-screen card z60 | Yes |
| 8 | InstallPrompt | Mobile browser, not standalone; Android `beforeinstallprompt` or iOS Safari | only within 2 weeks of first sight; dismissal hides 2 weeks | Bottom card z45: "Add LexiCore to home screen", "Tap Share -> Add to Home Screen" (iOS), "Full-screen app, no browser chrome", Dismiss | No |
| 9 | UpgradeModal | 402 limit | on each hit | Bottom sheet z70 | Yes |
| 10 | LexiWrap | Date window 4 Dec 00:00 to 5 Dec 18:00 Dhaka 2026 (expired) or `?wrap=1` | once (`SEEN_KEY`); a floating "Your Wrap" button while live | Full-screen story, 7 screens: "Your words, wrapped.", guess ("Before we tell you..." "How many words do you think you've truly mastered?" "Lock it in"), "You've mastered N words.", flashcard stats, hardest/best word, "Your LexiCore type" (archetype), "A note from L", "Back to LexiCore" | Yes |
| 11 | Service worker auto-reload | New SW takes control | silent hard reload once | none | n/a |

Observed ordering/collision facts:
- No central priority queue. Modals 6 are all rendered from Home independently; several can be true at once (unverified frequency). Daily note, badge queue and InstallPrompt can all appear on first Home load of a day.
- Daily note is created from the shell, so it can appear on any route that is first opened that day (e.g. mid-flashcard if user deep-linked), not only Home.
- BadgeCelebration is global through the queue provider and can appear over a quiz summary or Word Hunt result.
- LexiWrap is mounted at the vocab root layout (also over onboarding exclusion check by pathname).

---

## 6. Role and state matrix

| Aspect | Free | Unlimited (paid, IBA/FBS, phase 1) | Staff (instructor/admin/super_admin) |
|---|---|---|---|
| Words visible | all | all | all |
| Flashcard ratings/day | 20 | no cap | no cap |
| Quizzes/day | 2 | no cap | no cap |
| Quiz generation anti-abuse caps | default (10/h, 20/day, 100/wk) | doubled until paid-until, IBA higher | same as unlimited (unverified) |
| Home free-plan line + Unlock | shown | hidden | hidden |
| Onboarding | required | required | skipped (auto-complete) |
| Last Word preview param | no | no | `?preview=set_id` |
| LexiWrap preview | no | no | `?wrap=1&userId=` (staff) |
| Ultimate badges | hidden | hidden | hidden until admin toggle |
| Admin screens | no | no | separate /admin routes (out of scope) |
| Syllabus filter | visible if not locked and > 1 syllabus | same | same |
| Syllabus lock cohort | filter hidden, no way to unlock in UI except ReducedOnboardingModal | same | same |

First-time vs returning: first-time path = /lexicore funnel -> Google -> /vocab/onboarding -> Home (ActivationWelcome). No empty-state coach marks inside Study/Practice for first visit were found.

---

## 7. Copy that must survive any redesign (functional strings)

- Limits: "20 flashcards/day", "2 quizzes/day", "Come back tomorrow".
- Plan: "Free plan", "Unlock", "Upgrade" (note expired dates and ৳ currency need an owner decision).
- Rating labels: Missed / Unsure / Got It (cards), KNOWN / MISSED (review summary).
- Mastery levels: New, Learning, Familiar, Strong, Mastered.
- Status chips: Not Started, Cards Done, Quiz Pending, Complete.
- Question types: Fill in the blank, Analogy, Correct usage, Synonym, Antonym, Type the word, Type the missing word.
- Quiz verdicts: "Passed!", "Keep going!", "pass threshold N%".
- Connection: "Your connection dropped", "Saved answers are safe while we reconnect."
- Empty states: "All caught up", "No rankings yet. Be the first!", "No distinctions yet."
- Badge term in UI is "Distinctions" (Profile) and "Achievement Unlocked" (celebration): two names for one thing.
- Persona: "L" (daily note, verdicts, wrap letter). IP risk noted in feature sweep.

---

## 8. Current pain points

### 8.1 What the client said (verbatim intent)
1. Home spends far too much space on points.
2. Menu is clunky and cluttered with too many options.
3. Screens feel overwhelming. They want a "Duolingo sections" feeling (path/sections you progress through, one clear next step, light screens).

### 8.2 Observed facts that relate to the client's points

Points visibility (factual count, not a judgement of the fix):
- Home shows points in: header total ("N pts"), Today's goal ring (word-count, not points), plus weekly line. Fields `weeklyPoints` not shown. Home's current layout has 7 blocks (header, recommendation, optional banner, streak/due pair, goal+mastery card, weekly line, free-plan line). It may already be slimmer than the client remembers; the code has a header comment "The one primary action" indicating a prior simplification pass.
- Points appear again on: quiz (live "+N" chip every question, "+N bonus points" pill), Word Hunt (word points, sentence points, round total, balance), Word Charge ("Points earned"), Last Word (session points in header, "You earned N Lexicore points" in recap), Profile (Statistics, Total Points), Leaderboard (every row), AllWordsReviewed ("Points"), PublicProfileSheet, Help ("Points & Streaks", "Points earned per action"), badge/dossier text.
- There is no ledger or "points" screen. Point values by source are explained only in Help.

Menu and navigation clutter:
- 5 tabs: Home, Study, Practice, Board, Games. Study and Practice are two ways into the same unit/theme/letter tree (both have By-theme/By-letter tabs and the same syllabus filter). Review is a separate flow with no tab. Profile is separate. Help is two levels deep (Profile > Settings > Links).
- Tab label differs between mobile ("Board") and desktop ("Leaderboard").
- Sign-in redirect targets differ by page (`/lexicore`, `/auth/signin`, `/registration/games`).
- Quiz summary "Continue" always goes to /vocab/study regardless of origin (practice, exam, review, briefing).
- Tab bar visibility varies by route (hidden on quiz, theme flashcards, two games; visible on Word Hunt, Review, Letter list, Profile).
- Back behaviour mixes `router.back()`, fixed hrefs and links.

Profile/Settings clutter:
- Settings tab has 8 groups: Your Card, Study Deadline, Appearance, Notifications (4 rows), Accessibility (2), Email Summary, Links, Danger Zone. Profile tab has 5 groups: header, Statistics, Word Progress, Distinctions, The Lexicon (searchable list of all words).
- Deadline editing exists in three places: Profile deadline sheet, Home DeadlineBanner, FullAccessDeadlineModal (and onboarding "pace").
- Syllabus selection appears in four places: onboarding tracks, NewSyllabusesModal, ReducedOnboardingModal, filter row on Study/Practice. None in Profile.
- Card style (what the flashcard shows) is set in funnel, onboarding/reduced onboarding and Profile.

Screen density (what each screen asks the user to process):
- Home: 7 blocks, 2 number-stat styles, 3 progress visuals (ring, segmented bar, hairline bar).
- Study: units with accordions; each unit header shows %, theme count, bar; each theme shows name, count, status chip, optional resume tag. Syllabus chips and 2 tabs above.
- Practice: header + syllabus filter + Exam Mode card + tabs + global select-all + accordions with tri-state selection + floating CTA. Theme/letter chips use abbreviations (STD, MSTR, TOT).
- Quiz summary: score ring, seal, verdict, bonus pill, three buttons, full per-question list on the same page.
- Games hub: 3 game cards in 3 different treatments (Last Word card, Word Hunt hero, Word Charge quick-play card) plus a past-rounds list.
- Profile: long single-column scroll, up to 5 groups and a virtualized word list.
- Last Word has its own launch screen with 5 actions (Enter, Quick Run, Review, Map, settings) and its own visual system.

Dead/unused UI that creates doc drift: ReviewTab, BriefingCards, AccessRequestSheet, StepWelcome, plus phase-2 locked-theme components. Help tour and Help text still describe an older Home/Study.

Sequencing facts relevant to a "sections" model (data, not recommendations):
- Content is already grouped: Unit > Theme, each theme has status not_started / flashcards_done / quiz_pending / complete and a resume theme id. Unit has completePct. No "unit test" or "checkpoint" screen exists.
- Theme completion path = flashcards then quiz then (first unit completion) +50 bonus. Review/SRS and games are not part of any sequence.
- Home recommendation is the only place where "what next" is computed. It can point at 8 different destinations.
- Syllabus structure (WordSmart units vs SAT/GRE tags) does not map onto Unit > Theme for the new words (SAT/GRE words are "sprinkled" into WordSmart themes).

Overlay load:
- Up to 11 distinct global overlays with no central scheduler (section 5). Three kinds of "welcome" (funnel, onboarding result, ActivationWelcome) plus daily note plus install prompt can hit a new user within the first sessions.

Missing states found while reading (not covered by any screen):
- No dedicated offline mode for study (pages require network); only a toast.
- No error copy for Leaderboard or Profile load failures beyond the generic route boundary (unverified).
- No pause/confirm on quiz exit.
- No account/plan status screen; no way to see remaining free quota except hitting the limit or the static Home line.
- No search or filter beyond the Profile Lexicon.
