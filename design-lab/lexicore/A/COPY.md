# LexiCore copy pass (A-copy)

Scope: learner-facing strings in `src/app/vocab/**`, `src/app/lexicore/**`, `src/components/vocab/**`. Not touched: `(shell)/help/**`, onboarding tour/demo text, game rules text, API-returned error strings.

Voice: plain, calm, short British English. One verb per button. No hype, no shame, no "Something went wrong".

## Glossary

| Term | Use | Not |
|---|---|---|
| word | a vocabulary item | "term", "entry" |
| card / flashcard | only the flip-card UI and "Review flashcards" | "deck" in CTAs |
| review | spaced-repetition due words ("Review now") | "revise" |
| practice (noun) | the Practice segment and "Practice quiz" | "Practice Mode" |
| quiz | a quiz | "test" |
| study deadline | the user's target date | "target date", "goal date" |
| payment details | what a user sends on the upgrade page | "claim" |
| badge | earned awards | "achievement" |
| Try again | every retry button | "Retry", "Retrying" |
| Couldn't ... Check your connection and try again. | every save/load error | "Something went wrong", "Network error", "please" |
| Casing | sentence case; game names (Word Hunt, Last Word, Word Charge) and Exam Mode stay capitalised | Title Case buttons, arrows in CTAs |

## Before to after

| Where | Before | After |
|---|---|---|
| Review screen | Caught up! | All caught up |
| Review screen | Continue studying → | Continue studying |
| Review rating (aria) | Missed it | Missed |
| Home welcome | Welcome in, X. / Everything you just set up is ready. This is where the list lives now. | Welcome, X. / Your list is ready. |
| Practice | Start Practice | Start practice |
| Word Charge | Try it → / Continue → / Play again → | Try it / Continue / Play again |
| Word Charge | ⏸ Timer Paused | Timer paused |
| Word Charge results | ★ New personal best! | New personal best |
| Letter study | Start Flashcards / Practice Quiz | Start flashcards / Practice quiz |
| Quiz result | Passed! / Keep going! | Passed / Not passed yet |
| Quiz result | Share this milestone | Share result |
| Quiz result | tap any row to see breakdown | tap a row for details |
| Quiz | Submit Answer; Retry / Retrying… | Submit answer; Try again / Trying again… |
| Quiz errors | Couldn't save — check your connection and try again. | Couldn't save. Check your connection and try again. |
| Flashcards | Deck Complete; Got It; Review Again | Deck complete; Got it; Review again |
| Flashcards | Take the Quiz → | Start quiz |
| Flashcards | Tap the card to reveal — then rate yourself | Tap the card to see the definition, then rate it |
| Flashcards | Retry / Retrying… | Try again / Trying again… |
| Leaderboard | No rankings yet. Be the first! | No rankings yet. |
| Leaderboard (hall) | Complete a full week to claim your place in history. | Finish a full week to appear here. |
| Mini leaderboard | No scores yet. Be the first! / Leaderboard unavailable right now. | No scores yet. / Couldn't load the leaderboard. |
| Quiz setup sheet | Configure Quiz / Timed Mode / Per Question / Start Quiz | Set up quiz / Timed / Per question / Start quiz |
| Upgrade modal | You've used today's free flashcards (20/day) | You've used your 20 free flashcards for today |
| Upgrade modal | You've used today's free quizzes (2/day) | You've used your 2 free quizzes for today |
| Upgrade modal | Come back tomorrow | Not now |
| Access request | Request Sent / WhatsApp Number / Send Request | Request sent / WhatsApp number / Send request |
| Access request | Tell us a bit about yourself or your goals... | Tell us about your goals (optional) |
| Access request errors | Network error. Please check your connection and try again. | Couldn't connect. Check your connection and try again. |
| Badge celebration | Achievement Unlocked / Ultimate Achievement / Collect | Badge earned / Top badge / Continue |
| All words reviewed | Lexicon Complete / All Words Reviewed | Library complete / All words reviewed |
| All words reviewed | You've completed the entire vocabulary bank. | You've been through every word. |
| All words reviewed | Review Card Decks / Practice Mode / View Profile | Review flashcards / Practice / View profile |
| Public profile | Total Points / Words Mastered / Best Streak | Total points / Words mastered / Best streak |
| Public profile | Something went wrong. Please try again. / Retry | Check your connection and try again. / Try again |
| Deadline banner | Your target date has passed. / Update your deadline to get back on track. | Your study deadline has passed. / Choose a new date to reset your daily target. |
| Full access modal | Lock in my target date | Set my deadline |
| New syllabuses | New syllabuses are here | New syllabuses added |
| New syllabuses | ...change this later from Study or Practice. | ...change this later in Learn. |
| Install prompt | Full-screen app, no browser chrome | Opens full screen, like an app |
| App update | A sharper LexiCore is ready. | A new version is ready. |
| App update | This update is required to keep sessions and progress working safely. | You need this update to keep your progress saving. |
| App update | Update for the latest learning improvements and Android refinements. | Update for the latest fixes and improvements. |
| Locked unit | Requires full LexiCore access to unlock. | Needs full access. |
| Settings | A nudge at 19:30 to keep your streak | A reminder at 19:30 |
| Settings | Study reminders and streak alerts | Study reminders |
| Settings | Bigger interface text, layouts adapt | Bigger text across the app |
| Settings | Calm fades instead of flips and sweeps | Fades instead of flips and sweeps |
| Settings error | That change did not save. Try again. | Couldn't save that change. Try again. |
| Word Hunt | Network error — please try again. | Couldn't connect. Check your connection and try again. |
| Word Hunt | Something went wrong — please try again. | Couldn't submit that. Try again. |
| Word Hunt | Something went wrong loading this round. | Couldn't load this round. Try again. |
| Word Hunt | Could not evaluate — try again | Couldn't check that. Try again. |
| Word Hunt | ...isn't available yet — check back on the day. | ...isn't available yet. Check back on the day. |
| Games hub | 30 seconds, go fast | 30 seconds a round |
| Welcome | Let's get started | Get started |
| Welcome | Start with 100 words, completely free — upgrade anytime for the full 800+ library. | Start with 100 words, free. Upgrade any time for all 800+. |
| Onboarding errors | Your setup could not be saved. (Try again.) | Couldn't save your setup. (Try again.) |
| Metadata | Master 800+ words through smart flashcards, AI-powered quizzes, and daily practice. | Learn 800+ words with flashcards, quizzes and daily practice. |
| Upgrade page | Sign in first so we can attach the upgrade to your account. | Sign in so we can add the upgrade to your account. |
| Upgrade page | Something went wrong (title) | Couldn't load this page |
| Upgrade page | We got your claim | We have your payment details |
| Upgrade page | Could not load / Could not submit your claim | Couldn't load your plan. Try again. / Couldn't send your payment details. Try again. |
| Upgrade page | The screenshot did not upload, so we sent your claim without it. | The screenshot didn't upload, so we sent your details without it. |
| Upgrade page | Your last claim was not accepted. / You can send a new claim below. | We couldn't confirm your last payment. / Send the details again below. |
| Upgrade page | That code is not valid. / Submit payment | That code isn't valid. / Send payment details |

## Left as proposed (not changed)

- "Powered by AI" on the quiz loading screen: honest disclosure, kept. Decide whether it is needed.
- L-persona text (daily dossier, "L's read", Wrap "A note from L", "It beat you more than once. It didn't get to keep winning."): voice choice, not a defect.
- Help screens and tour: owned by another agent (new IA).
- Server error strings from `/api/**` shown via `body.error`: outside scope; audit separately for the same "Couldn't ... Try again." pattern.
- Welcome flow phrases such as "We ran out of time before you ran out of words." are cute but calm; left.
- "Day streak" labels carry no shaming wording; the only streak copy changed was reminder text that tied the reminder to keeping a streak.
- "Keep charging" (weak Word Charge round label): mild, consider "Round over".
