# LexiCore handoff 03: features, journeys, rules, content, personas, constraints

Audience: information architect re-planning LexiCore's UI from scratch. No visuals here, only what the product does and what the UI must respect.
Date of facts: 2026-12-09. Sources: sweep `FEATURE-SWEEP.md` [SWEEP §n], `design-lab/lexicore/PRODUCT-BRIEF.md` [BRIEF], `PRODUCT.md`, `design-lab/lexicore/DECISIONS.md` [DEC], and branch `origin/claude/lexicore-multiexam` docs `ENGINEERING-DECISIONS.md` [ENG] and `PROGRESS.md` [PROG].

## 0. How to read the tags

**Status**
- **LIVE**: shipped on main.
- **FLAG**: built on branch `claude/lexicore-multiexam`, behind an env flag, not merged; needs a DB push first [ENG "Deploy prerequisite"]. Flag names in brackets.
- **PLANNED**: not built, or backend only with no UI.
- **EXPIRED**: built for a dated campaign that ended.

**Priority for the learner**: **CORE** (daily loop, must be one tap from Home), **SUPP** (supporting, reachable, not promoted), **OCC** (occasional, can live in Profile or a menu).

**Platform facts**
- One Next.js app serves web, PWA and an Android remote-shell APK (loads the website). No iOS app. [SWEEP §8]
- Every learner action needs the backend except FLAG offline.
- Mobile-first, portrait. Dark-first with a light theme.
- Current nav (auto-picked, client away, B-N1): **five solid tabs, 11px labels** [DEC "B contact sheet"]. Tabs are Home, Study, Practice, Games, Profile; Review and Leaderboard sit inside Study/Home/Profile today. IA may change this.

**Open flags the IA must plan for**: `LEXICORE_MULTI_EXAM`, `LEXICORE_OFFLINE`, `LEXICORE_COHORTS`, `LEXICORE_EMAIL_OTP`, `LEXICORE_APPLE_SIGNIN`, `LEXICORE_SRS_STEPS`, `LEXICORE_QUESTION_BANK`, `LEXICORE_LASTWORD_LINK`. Client flags `NEXT_PUBLIC_LEXICORE_EMAIL_OTP`, `NEXT_PUBLIC_LEXICORE_OFFLINE`. Design for the flags-on state, but keep a flags-off path (single exam, Bangladesh admissions) working. [ENG, PROG]

---

## 1. Complete feature list

### 1.1 Learning engine (invisible machinery the UI must expose honestly)

| Feature | What it does for the learner | Rules and numbers | Status | Priority |
|---|---|---|---|---|
| Spaced repetition (SM-2 variant) | Schedules each word to come back just before forgetting. Feeds the Review queue. | Ratings: **got it** (ease +0.1, max 3.0; interval 1 day on first rep, else `ceil(interval*ease)`); **unsure** (ease -0.15, min 1.3; interval halved, min 1; reps unchanged); **missed it** (ease -0.2; reps reset; interval 1 day). Start: interval 1, ease 2.5. Each rating writes an audit event. [SWEEP §1.1] | LIVE | CORE (invisible) |
| Sub-day learning steps | New or missed words return in 10 min, then 4 h, then graduate at 1 day. Review shows "learning" words due within the hour. | Steps 10 min / 4 h / 1 day. Wired to quiz answer, flashcard rate and practice rate. [ENG §3.4, Part 2] | FLAG `LEXICORE_SRS_STEPS` | CORE when on |
| Exam-date interval cap | Reviews never get scheduled after the exam. | Cap = days to the primary exam's date; if no date, legacy deadline; deadline passed = 180 days; none = 365 days. Per-exam date wins. [SWEEP §1.1, ENG §3.1] | LIVE (single deadline); FLAG (per exam) | SUPP |
| Mastery score, 5 levels | Per-word progress: new / learning / familiar / strong / mastered. Drives "mastered words" everywhere. | Score bands: new <=20, learning <=60, familiar <=120, strong <=200, mastered >200. Quiz correct +10 (+15 more if 30+ days since last correct); wrong -4; wrong plus confusion -7 and -2 on the word wrongly picked. Flashcard got it +2, missed -1, unsure 0. Exposure +0.5/session, cap 10. Word Charge +2/-1/-0.5. **Decay**: after 7 idle days, x0.98 per daily run. [SWEEP §1.2] | LIVE | CORE (shown as levels, never raw score) |
| Confusion pairs | Remembers which word you mix up with which; those become your hardest wrong options. | Counted on wrong word-option answers. Becomes a distractor source after 10 answers. Learner-visible "words you mix up" list does not exist yet. [SWEEP §1.3, BRIEF] | LIVE (engine), PLANNED (learner UI) | SUPP |
| Distractor engine | Wrong options are plausible (same theme, overlapping synonyms, same part of speech/unit). | Tier 1/2/3; quality gate >=3 of 4 from tier 1-2. Letter quizzes restrict to same first letter. [SWEEP §1.4] | LIVE | invisible |
| Next-word priority | Picks what to practise: weakest, least recently seen, overdue. | Weights: days since seen 30% (saturates 14 d), low accuracy 30%, SRS overdue 20% (3 d), mastery 15%, low exposure 5%. [SWEEP §1.8] | LIVE | invisible |
| Adaptive quiz mix | Quiz gets harder as you progress. | Student level by completed-theme share: beginner <40%, intermediate <70%, advanced >=70%. Mix: beginner 100% fill-blank; intermediate 60/40 fill-blank/analogy; advanced 40/30/30 plus correct-usage. Words with mastery >60 swap ~50% of questions to typed. In-session difficulty adjuster exists but is not wired (dead). [SWEEP §1.8] | LIVE | invisible |
| Explanations | Every question has a 1-2 sentence "why" shown after the answer and expandable in the quiz summary. | Answers withheld from the client until submit. [SWEEP §1.9] | LIVE | CORE |
| Per-exam question bank | Reviewed, pre-written questions replace live AI where available; fewer loading waits. | Every third quiz slot is an exam-type item when the user has a primary exam and a published item exists. Live AI only where no published row. [ENG §4.1] | FLAG `LEXICORE_QUESTION_BANK` | invisible |

### 1.2 Study modes

| Feature | What it does | Rules and numbers | Status | Priority |
|---|---|---|---|---|
| Study library (theme path) | Units, then themes; each theme shows not started / flashcards done / quiz pending / complete. Resume card, A-Z index, briefing cards. | WordSmart unit/theme tree today; per-exam tree with `LEXICORE_MULTI_EXAM` (section 4). Syllabus filter row. [SWEEP §3.1] | LIVE | CORE |
| Flashcards | Flip card, 3 ratings (got it / unsure / missed it), speaker button, resumable per theme. | Session resumes per (user x theme). Learner chooses what the card shows (card style, section 1.9). Points in section 3. **Free: 20 ratings/day.** [SWEEP §3.2] | LIVE | CORE |
| Review (SRS queue) | The daily "due" list: due words rated the same 3 ways; plus weak words. | Due = in SRS pool and next review <= now, ordered by date, **limit 30** per session. Study-tab Review lists up to 50 due and up to 50 weak. Weak = >=3 attempts and (2 wrong in a row, or accuracy <60% with <3 right in a row). Re-rating a word that is not yet due earns 0 points. Review quiz exists. [SWEEP §3.4] | LIVE | CORE |
| Letter study (A-Z) | Words grouped by first letter, per-letter mastery tiles, letter-only quizzes. | Latin A-Z only. [SWEEP §3.3] | LIVE | OCC |
| Practice builder | Pick units, themes or letters; get a quiz weighted to your weakest words. | Default 20 Qs; options 10/15/20. Tabs "By Unit" (tri-state accordion) and "By Letter". Briefing cards. Syllabus filter. [SWEEP §3.5] | LIVE | CORE |
| Briefing cards | One-tap targeted drills: "Repeat Offenders" (words you keep missing), "Deadline File" (pace to your exam date). | Needs priority >40 and >=5 words; top 20. Deadline File sized to required pace. [SWEEP §1.8] | LIVE | SUPP |
| Exam Mode | A test-like section: no hints, harder items, exam-flavoured question mix. | **Today (IBA style):** unlocks at "Advanced" (>=70% of themes completed); cycle per 5 Qs synonym, sentence completion, analogy, antonym, sentence completion; counts 10/15/20 (default 15). **Multi-exam:** unlocks per exam when >=70% of that exam's CORE themes have every word reviewed (a word record exists); draws only from that exam's words. [SWEEP §1.11, ENG §3.4] | LIVE (single); FLAG (per exam) | SUPP |
| Quiz config sheet | Pick count and optional timer before starting. | Count 10/15/20; timer per question 15/30/45/60 s or off; remembered locally; theme quiz capped at 10 Qs; practice 20. Quiz is generated while the sheet is open (prefetch, 5 min TTL). [SWEEP §3.6] | LIVE | CORE |
| Syllabus / exam filter | Narrow all study and practice to chosen lists. | Empty selection = everything. Cohort-locked users cannot change it. Onboarding allows up to 10 syllabuses. [SWEEP §2.2] | LIVE | SUPP |
| Pronunciation | Speaker button on the card. | Today: browser speech en-US rate 0.82. With enrichment: UK and US IPA and audio URLs (section 4). [SWEEP §2.1, ENG §3.2] | LIVE (TTS); FLAG (IPA/audio data, no audio player UI) | SUPP |

### 1.3 Quiz and question types

Current 7 (all LIVE). Points are awarded per correct answer, computed server-side [SWEEP §1.7]:

| Type | Pts | Format | Typed? |
|---|---|---|---|
| fill_blank | 5 | Sentence with a gap; 5 word options | no |
| analogy | 10 | "A : B :: target : ___" | no |
| correct_usage | 15 | Pick which of 3 sentences uses the word correctly | no |
| synonym | 10 | "Most nearly SIMILAR"; 5 options | no |
| antonym | 10 | "Most nearly OPPOSITE"; 5 options | no |
| type_cloze | 15 | Type the missing word in a sentence | yes |
| type_word | 20 | Type the word from a paraphrased meaning | yes |

New 5 exam types (all FLAG `LEXICORE_MULTI_EXAM`; build/grade/render code exists, **not yet selected by the live generator** until the question bank has items) [ENG §3.3]:

| Type | Exam | Pts | Format and answer shape | Rules |
|---|---|---|---|---|
| collocation_cloze | IELTS | 10 | Blank a word inside a stored collocation. 4 options or typed. | Typed mode uses the 1-typo rule (len >= 6); choice mode exact. |
| word_form | IELTS | 15 | Given a root ("analyse"), type the right form for the sentence ("analysis"). Typed. | Exact, case-insensitive; spelling is tested. |
| gre_text_completion | GRE | 15 | Passage with 1 to 3 blanks; 3 options per blank. | **Every blank must be right** to score. |
| gre_sentence_equiv | GRE | 15 | Pick **exactly 2** of 6 words that give the sentence the same meaning. | Needs a multi-select UI with a pick counter. |
| sat_words_in_context | SAT | 10 | Short passage (40-80 words) plus 4 options. | Passage needs readable layout. |

Rules common to all exam types:
- The correct answer never reaches the client until submit.
- Per-blank results come back, so the UI can mark each blank right or wrong.
- Wrong picks that are bank words are recorded as confusion pairs.
- **Timed mode auto-submit skips exam types** (no safe default answer). The timer for these must be a soft nudge or a manual submit, never a silent forfeit. [ENG §3.3]
- IELTS and TOEFL start with no content (seeded empty); a screen for them needs an honest "content coming" state. [ENG §3.1]

### 1.4 Quiz runner behaviour (applies to all types)

- Loading screen shows rotating word hints while AI generates; falls back to template questions if AI fails. [SWEEP §3.6, §1.10]
- Per question: select/type, submit, immediate right/wrong with explanation, next.
- Timer (if on) auto-submits at 0 for standard types.
- Summary: score ring, pass/fail, per-question review with explanations.
- Completion bonuses and pass rule in section 3.
- A "quiz in a row" chip is approved UI (Game C2) but is a separate tile with no scoring change. [DEC "C picks"]
- Generation can fail with 402 `LEXICORE_LIMIT`: this is the **free-limit upgrade trigger**. It can also hit hourly/daily abuse caps (separate message, not an upsell). [SWEEP §7]

### 1.5 Games (hub: Games tab). Colour role: crimson = play. [DEC B0]

**Word Hunt** (daily, Wordle-style, AI-judged) [SWEEP §4.1] - LIVE, CORE for engaged users
- Goal: guess a hidden word in **6 guesses**. Each guess must come with **your own sentence using the guessed word**; AI judges the sentence (clear / basic / reject) and the relation of the guess to the answer (correct / very close / related / same topic / opposite / unrelated).
- Clues unlock per wrong guess: 1 wrong = a distinction; 2 = characteristics; 3 = note plus context sentence; 4 = first letter plus extra; 5 = 6 multiple-choice options.
- A rejected sentence **does not use up a guess**; learner revises. If the AI is down, the request fails and no guess is consumed.
- Word-family duplicates are blocked (a suffix variant of an earlier guess).
- One round per calendar day; past rounds playable as catch-up.
- Scoring: word points by winning guess 500 / 400 / 200 / 150 / 100 / 50; sentence points 20 (clear, first try), 10 (basic), 10 (accepted after revision). **Catch-up scores 1/4 (rounded up) per component.**
- Mini leaderboard: top 5 best run, top 5 cumulative.
- Constraint: **daily content runs out 1 Jan 2027** (167 hand-written rounds). The UI needs an "all caught up / no puzzle today" state. [BRIEF F1]
- Badges: `vocab_game_explorer`, `vocab_game_builder`, `vocab_game_master`.

**Word Charge** (swipe sprint) [SWEEP §4.2] - LIVE, SUPP
- Goal: classify words positive or negative (connotation) before the clock or lives run out.
- **30 s round, 3 lives**, 40 words queued. Drag/swipe or arrow keys. **Help** reveals the definition and example (a wrong answer after help costs a life and a small mastery penalty; skipping after help does not break the streak). Pauses when the tab is hidden.
- Scoring: **+1 per correct** (help also +1), **+3 bonus at every 5th consecutive correct**; wrong resets the run. Points are computed server-side.
- Mastery effect: +2 / -1 / -0.5 (help).
- Pool: 595 tone-tagged words. Binary tone has no IELTS analogue; for IELTS, plan a different game or hide it. [BRIEF]
- Combos (every 5 in a row) exist only here. [DEC "C, step 3"]

**Last Word** (context-flip near-synonym judgment) [SWEEP §4.3] - LIVE, headline game, SUPP
- Goal: a situation unfolds in 1 to 5 beats; pick which of 2 to 5 near-synonyms fits best, and re-judge as new details change the answer.
- Outcomes: **best**, **defensible** (fit >= 0.4), **incorrect**. After each answer: feedback short and deep, a contrast rule, and 3-level hints (attention / axis / contrast).
- Points: best **15** (+5 for a correct switch, or a correct hold on a false shift); defensible 8 (fit >= 0.7) or 5; incorrect 0; **hint = x0.75**; repeated scenario = 1/4; reaction <700 ms or tutorial = 0. **Daily cap 520 points.**
- Session: endless stream, tutorial first, a revision round every 10th, a missed pair returns after 3 rounds (max 2 retries), progress saved every 12 rounds, server cap 100 decisions/session.
- Own mastery model per word pair (Unseen, Exploring, Distinguishing, Reliable, Fluent, Mastered) and per-word (Unknown, Recognized, Known, Stable); own review ladder 7/21/60/120 days (miss = 1 day).
- Content: 200 sets, about 370 words, English only. Has audio effects and a 3D "chamber". Content file is cached 7 days.
- **Link to main word bank** (`LEXICORE_LASTWORD_LINK`): when on, results feed the word's SRS and mastery (rating map: best = got it, defensible = unsure, incorrect = missed it); tutorial rounds are excluded. Until then, Last Word play does not move word mastery. [ENG §3.4]
- Maps to GRE sentence equivalence and SAT in-context judgments.

Legacy `games/vocab-quiz` page and `vocab_scores` still exist; treat as dead unless confirmed. [SWEEP §4.4]

### 1.6 Motivation

**Points table** (all server-computed; counters only, no per-source ledger) [SWEEP §5.1]

| Source | Points |
|---|---|
| Daily login (first action of the user's day) | +5 |
| Flashcard got it | 10 (+5 if long gap since last correct) |
| Flashcard missed / unsure | 2 / 0 |
| Exposure (first looks at a word) | +1 each, cap 10 per word |
| Flashcard session complete | +10, first completion only |
| Quiz correct | 5 / 10 / 10 / 10 / 15 / 15 / 20 by type (table 1.3); exam types 10-15 |
| Quiz complete | study quiz **pass +25**, study non-pass +10, practice +10 |
| Unit complete | +50, once per unit |
| Word Hunt | 500..50 plus sentence 20/10/10; catch-up /4 |
| Word Charge | 1 per correct, +3 per 5-streak |
| Last Word | 15 (+5); partial 8/5; daily cap 520 |
| Review of a not-yet-due word | 0 |

**Streak** [SWEEP §5.2]
- Consecutive calendar days (user's time zone) with any study action. A missed day resets to 1; longest streak is kept.
- **No freeze or repair exists**; "streak freeze" is a brief recommendation, not built. The brand forbids shame copy.
- Daily cron zeroes broken streaks and sends an opt-in "streak lost" email.
- Home celebrates a streak increase once per device.
- Milestone badges at 3, 7, 14 and 90 days (section below).

**Badges: all 27** (`lib/vocab/badges/definitions.ts`) [SWEEP §5.3]. Tiers in art: bronze (short), silver (mid), gold (long), obsidian (ultimate); locked = matte graphite. [DEC "3D round 1"]

| # | Id | Tier | Criterion |
|---|---|---|---|
| 1 | first_step | short | First flashcard session |
| 2 | quiz_starter | short | First theme quiz |
| 3 | on_a_roll | short | 3-day streak |
| 4 | perfectionist | short | 100% on a quiz |
| 5 | week_warrior | mid | 7-day streak |
| 6 | sharp_shooter | mid | 50 correct in a row |
| 7 | unit_slayer | mid | All quizzes in the first full unit |
| 8 | analogy_apprentice | mid | 25 analogy answers correct |
| 9 | halfway_there | mid | Reviewed at least half of all words |
| 10 | streak_keeper | mid | 14-day streak |
| 11 | review_regular | mid | 30 flashcard sessions |
| 12 | speed_demon | mid | 5 flashcard sessions, each under 3 min |
| 13 | leaderboard_climber | mid | Top 10 weekly |
| 14 | vocab_explorer | mid | Flashcards in 8 units |
| 15 | vocab_game_explorer | mid | 10 Word Hunt rounds |
| 16 | the_800_club | long | Reviewed every word in the bank (progress vs total) |
| 17 | analogy_master | long | 200 analogy answers correct |
| 18 | unit_conqueror | long | All quizzes in every unit |
| 19 | review_legend | long | 200 flashcard sessions |
| 20 | completionist | long | Pass every quiz in every unit |
| 21 | leaderboard_legend | long | Top 3 weekly |
| 22 | vocab_game_builder | long | 25 Word Hunt words |
| 23 | vocab_game_master | long | 75 Word Hunt words, 15 within 3 guesses |
| 24 | question_machine | ultimate (hidden) | 10,000 correct answers |
| 25 | flawless_run | ultimate (hidden) | 100% on every quiz in a unit |
| 26 | word_sovereign | ultimate (hidden) | Mastery >= 151 on all words with long-gap recall |
| 27 | immortal | ultimate (hidden) | 90-day streak |

- Ultimate badges stay **hidden** until an admin turns the visibility setting on (then they are awarded retroactively). The UI must render a hidden state or omit them.
- Triggers: flashcard complete, quiz complete, streak update, leaderboard weekly reset, game complete. Awards queue into a celebration overlay (one at a time).
- **Multi-exam adds 20 badges** `exam_<slug>_<25|50|75|100>`: 25/50/75/100% of an exam's words reviewed, for 5 exams (bd-admissions, SAT, GRE, IELTS, TOEFL). Awarded only with `LEXICORE_MULTI_EXAM`. "Reviewed" = has a word record. [ENG §3.4] Total will be 47.
- Known mismatch: badges 7, 9, 14, 16, 18 assume the WordSmart unit tree and "800 words" copy; they are not exam-aware. No Last Word or Word Charge badges exist.

**Leaderboards** [SWEEP §5.4, ENG §6.1]
- Weekly: top 20 by weekly points, plus the caller's own rank. All-time: top 20. Hall of Fame: last 12 entries (top 3 of each past week). Mini boards on Home and per game. Public profile sheet (name, member since, points, streak, mastered words, badges).
- **Reset: Sunday 00:00 Dhaka time** (cron Saturday 18:00 UTC) for everyone. Top 3 saved to Hall of Fame (0-point weeks skipped), top-10 badge check, then all weekly points zeroed. Per-user-zone reset is not built: the UI must say "resets Sunday 00:00 Bangladesh time" or show a countdown from the server.
- **Public names today are real Google names** with no opt-out. FLAG: nickname (3-20 chars, unique ignoring case), public name = nickname, else "First L." (never full name). Country auto from IP, editable.
- FLAG segments: filter by **exam** and by **country** (`GET /leaderboard/segment`). UI switcher built behind `LEXICORE_MULTI_EXAM`.

**LexiWrap** [SWEEP §5.5] - EXPIRED. 7-screen year-in-review story: archetype (wordsmith, streakkeeper, sharpshooter, player, climber, nightowl) and a templated closing letter (no AI). Eligible at >=5 mastered or >=10 quiz answers. Auto-opened only 4 Dec 00:00 to 5 Dec 18:00 Dhaka 2026; staff can preview. Plan it as a recurring or exam-day moment; hard-coded dates today. Occasional, shareable.

**Daily note from "L"** [SWEEP §5.6] - LIVE, SUPP
- Once per day, on the first action of the day, a short personal message (AI from your stats, 15 template fallbacks): full-screen "dossier" that auto-dismisses after 10 s, plus a card on Home. Cached per day.
- Risk: persona is the *Death Note* character "L". The brief flags this as a brand/IP decision; the IA should not hard-wire the persona name into structure.
- Its "words remaining" and pace figures use stale pool constants (104 free / 805 paid) and will be wrong against about 1,000+ words. Pace/remaining figures need a per-exam source.

### 1.7 Onboarding and diagnostic [SWEEP §6]

| Feature | What it does | Rules | Status | Priority |
|---|---|---|---|---|
| Pre-signup funnel (`/lexicore`) | Learner **builds their own flashcard style** on a demo word, plays a **30-60 s adaptive swipe diagnostic**, reads a verdict, then signs in. Value before signup. | Stages thesis > card > diagnostic > read > auth. Diagnostic: base 30 s, extended up to 60 s until 5 wrong; items are positive/negative judgments, tiers 1-5 (10 words per tier from 563 tiered words); public endpoint 60/h/IP. Result stored in localStorage and survives the Google redirect; can ride in a URL param for Facebook in-app browser to external browser handoff. | LIVE | CORE |
| Post-signup onboarding | **Repair study** of words missed in the diagnostic, a repair quiz generated while studying, then **exam date, words per day (default 10), syllabus selection**. | `onboarding/complete` is idempotent; <=10 syllabuses; saves daily target, deadline, card prefs. `learning_goal` column exists but no goal-pick UI was found. | LIVE | CORE |
| Exam-specific onboarding | Pick exam, target score, exam date, words per day (default 15). | See 1.9. The diagnostic itself tests only positive/negative tone; exam-specific diagnostics are not built. | FLAG / PLANNED | CORE (multi-exam) |
| Reduced onboarding | Two-step modal (card style, then syllabus) for migrated, syllabus-locked users; lifts the lock. | Does not touch deadline or phase. | LIVE (legacy cohort) | OCC |
| Full-access deadline prompt | Users granted full access are asked for a fresh deadline. | One-time modal. | LIVE | OCC |
| Product tour | 9 slides: Home, Themes, Letters, Flashcards, Review, Sessions, Scoring, Points and Streaks, Completion. Opens from Help. | Copy hard-codes "IBA/BUP". Must become exam-neutral. | LIVE | OCC |
| Help centre | FAQ screen. Moves to Profile > Settings (client decision). | Copy says "800 words" and Bangladesh admissions. | LIVE | OCC |
| Activation welcome | First-run Home greeting. | After onboarding. | LIVE | SUPP |
| New-syllabus prompt | Existing users are offered newly added syllabuses once. | Triggered when the set of syllabus ids changes; modal lets them add or skip. | LIVE | OCC |

### 1.8 Access, plans, payments

**Free vs unlimited** [SWEEP §7, ENG §6.2]
- Everyone sees **all** words. Free plan limits **20 flashcard ratings and 2 quizzes per day** (usage day = the user's time zone; Dhaka when no zone set).
- Unlimited if any of: staff role; legacy phase 1; active IBA/FBS course; live bKash claim (EXPIRED); **live entitlement** (new, FLAG).
- Quiz-generation abuse caps are separate: default 10/hour, 20/day, 100/7 days (IBA 60/200/700; doubled for paid until the paid date). Show a different message than the upgrade one.

**Today (LIVE but EXPIRED)**
- Manual bKash flow: BDT 200 (promo codes give BDT 100); learner sends money, enters TrxID (8-20 alphanumeric), sender number and an optional screenshot; access granted immediately ("active") or "held" if a prior claim was rejected; staff approve or reject later.
- **Paid access ended 5 Dec 2026; the claim submit now throws "Upgrades are closed".** The current upgrade page cannot take money.
- Upgrade-interest probe (tutor / printing / notebook / nothing); access-request sheet needing a WhatsApp number (staff approve).

**Planned (FLAG, backend done, no upgrade-page UI yet)** [ENG §6.2, PROG "Next"]
- SKUs (all **client to confirm**): **90-day exam pass** (BDT 499; USD 14.99, INR 999, NGN 25,000) and **annual** (BDT 1,499; USD 39.99). Prices are in the config file in minor units.
- Provider by country: Bangladesh SSLCommerz (BDT), India Razorpay (INR), NG/GH/KE/ZA Paystack (NGN), everywhere else Stripe (USD). A provider appears only if its keys are configured; otherwise checkout 404s.
- RevenueCat (store billing) is a stub with an allowlist of product ids.
- Entitlements can be **scoped to one exam** (counts only for that exam) or unscoped (counts everywhere). Quota routes have no exam context yet, so a scoped pass currently counts globally there.
- Offline download needs a **paid** entitlement. [ENG §5.1]
- Payment screenshots are purged after 30 days (opt-in flag); claim rows are kept.
- The IA must plan an **upgrade page** (plan choice, region price, provider, success/failure return at `/vocab/upgrade`), a **receipt/expiry** view, and "pass expires on <date>" states. None exists.

**Sign-in** [SWEEP §7, ENG §6.1]
- Today: Google only, **only @gmail.com** addresses (work/school accounts refused). Android native Google sign-in.
- FLAG: **email one-time code** (6-digit style, 10 min, 5 attempts then burnt, one live code per address, 5 requests/h per email; the response never reveals whether an account exists). **Apple sign-in** (flag plus keys; its secret must be rotated at most every 6 months). Both create accounts as `student`; they bypass the Gmail rule.
- UI: OTP form built on the sign-in page behind `NEXT_PUBLIC_LEXICORE_EMAIL_OTP`.
- Required states: "code sent", "wrong code (n of 5 left)", "code burnt: ask again", "too many requests", "can't tell you whether the account exists".

### 1.9 Multi-exam (FLAG `LEXICORE_MULTI_EXAM`) [ENG §3.1, SWEEP §10.6]

- **Exams seeded**: Bangladesh University Admissions (WordSmart mirror, % scale), SAT (800), GRE (170), IELTS Academic (band 9, **empty**), TOEFL iBT (120, **empty**). Each has: display name, score scale, default pass mark (70), an AI-context line, an order, an active flag.
- **Course tree per exam**: exam > units (tier **core** or **advanced**) > themes > words; each word may carry an exam-frequency rank (1 = most common in that exam). SAT/GRE units are one per WordSmart unit that holds their words, titled "<Exam>: <unit>" (placeholder grouping; revisit with real syllabus-ordered content). If an exam has no tree, it falls back to its legacy syllabus word set so it is never blank.
- **Per-user exam record**: target score (free text such as "7.5" or "162"), **exam date**, words per day (default 15), **primary** flag, locked-by-cohort flag. A learner can **follow several exams**; **exactly one is primary** and drives Home, Study and Practice.
- **Cohort lock**: a cohort-locked learner cannot change primary exam or unfollow (enforced server-side). The UI must show *why* and *who set it*.
- **Per-exam goals and dates** feed the interval cap, the Deadline File pace, and the countdown on Home.
- **Per-exam progress** (e.g. "62% of GRE core reviewed") drives the exam badges and the Exam Mode unlock.
- **Per-exam everything**: leaderboard segment, question mix, AI context (the old Bangladesh wording stays only for that exam), pass mark, scale label.
- Score scale labels the UI must handle: `pct_100`, `sat_800`, `gre_170`, `band_9`, `toefl_120`.
- Empty exams (IELTS, TOEFL) are active but contentless today; consider `is_active=false` until content lands (client to decide). [ENG §3.1]
- Content-state rule: only words with review status **published** reach learners (new imports are `draft`; staff publish). Senses and translations show only if approved or published. [ENG §3.2]

### 1.10 Cohorts and teacher dashboard (FLAG `LEXICORE_COHORTS`) [ENG §6.3, security fixes]

- **Learner side**: enter an invite code, join a cohort. Code format `XXXX-XXXX-XXXX` (12 chars, unambiguous alphabet), single-use string shown once at creation. Redeeming: checks seat limit and expiry, creates the membership, **locks the primary exam**, and grants a **cohort entitlement** (paid access). Throttled to 10/h per user and 30/h per IP.
- Error states to design: invalid code, expired, **seats full**, already a member, rate-limited, and "your exam is now locked to <exam>".
- **Teacher dashboard** at `/org/cohorts/[id]`: visible to the cohort's teacher members and to admins; others get 404. (Admins see all; instructors only where they are a teacher member.) Page performs its own auth (outside the middleware matcher). Contents are not specified in the docs beyond member list and progress; **needs product definition** (progress, words mastered, streaks, last active, per-exam).
- **Cohort creation is admin-only** (it grants paid seats), not staff.
- There is no LexiCore cohort UI for learners beyond the redeem flow; existing IBA batch logic is separate and Bangladesh-specific.

### 1.11 Offline (FLAG `LEXICORE_OFFLINE`, client `NEXT_PUBLIC_LEXICORE_OFFLINE`) [ENG §5.1, PROG]

- **Offline hub** at `/vocab/offline`: **download an exam's word bundle**, study offline, sync.
- Bundle: gzipped JSON of published words for one exam; versioned by content hash (re-download only when changed; "already up to date" state). Rate limited to 6 downloads per minute.
- **Paid only** (cannot be used to dodge the free daily caps); free users see an upgrade prompt.
- Offline study = **flashcard / review ratings only**. Quizzes, games and Last Word are online-only (sync rejects them as "requires online").
- Ratings made offline are **queued** in the on-device store (IndexedDB), not lost. Queue flushes when: the browser goes online, the tab becomes visible, or the service worker signals a background sync (not on iOS).
- **Sync rules** (server authoritative): max 200 events per request, 30 requests/min; each event has an id so replays are safe; applied oldest first; updates schedule, attempt stats and mastery; **awards no points, no badges, no daily-login credit**; rejected if older than 7 days, more than 5 min in the future, on a locked word, or **superseded** by a newer online interaction. Rejections are final and the event leaves the queue.
- UI must therefore explain: "Points and badges arrive only for online study", queue count, last sync time, "N ratings could not be applied", and what happens to anything older than 7 days.
- The offline hub page must be **visited once online** so the shell is cached. While `navigator.onLine` is false, rating queues instead of showing a manual Retry.
- Today without the flag: pages are network-only; only static assets, images/fonts and Last Word content are cached. Connection states exist: online, degraded, offline, recovering with retry probe.

### 1.12 Notifications and reminders [SWEEP §5.7]

| Channel | Behaviour | Status |
|---|---|---|
| Android local | Daily streak reminder at **19:30 local**, plus a one-shot "reviews due" at the next due time, rescheduled on every app resume. Toggle: Profile "Daily Reminder". | LIVE (Android only) |
| Web push | Subscribe/unsubscribe works; **only staff can send** manually. No automatic triggers. | partial |
| Email | **Weekly summary** (Sundays 06:00 UTC, opt-out flag, default on) and **streak lost**. Known bug: summary rank is always empty and points likely ~0 (reads a table never written, runs after the weekly reset). | LIVE (buggy) |
| 19:30 reminder in user zone | Still uses Dhaka in some consumers; home data, wrap and the reminder not fully migrated. | PARTIAL |

Brand rule: reminders never shame or fake urgency. No permission-prompt-on-first-launch.

### 1.13 Settings and preferences

| Setting | Detail | Status |
|---|---|---|
| Card style | Definition variant (standard or short plain-language), example, synonyms, connotation (tone), contrast ("don't confuse with"). Set in onboarding, editable later. | LIVE |
| Theme | Dark (default) or light, `lx-theme`. | LIVE |
| Reduce Motion, Larger Text | Toggles; honour OS setting as default. | LIVE |
| Sound, Haptics | User toggles; sound is synthesised beeps unlocked on first gesture; haptics via vibration or native. | LIVE |
| Daily reminder | Android toggle. | LIVE |
| Weekly email | Opt-out. | LIVE |
| Words per day / exam date | Per exam with multi-exam; single deadline today. | LIVE / FLAG |
| Time zone, nickname, country | One endpoint stores them; zone defaults NULL = Dhaka. UI for editing not specified beyond the leaderboard nickname. | FLAG |
| Language of L1 gloss | Server returns all languages; **no per-user language column yet**. The UI picks the language (needs a setting). | PLANNED |
| Help, tour | Move to Profile > Settings. | LIVE |
| Install prompt, app-update prompt | PWA install nudge, Android update prompt. | LIVE |

### 1.14 Accessibility features (see also section 6)

Reduce Motion and Larger Text toggles, 44 px targets, light and dark, color-independent states, screen-reader and keyboard support, zoom. WCAG 2.2 AA is the target; no audit has been done. [PRODUCT.md, SWEEP §8]

### 1.15 Admin and staff (only what changes the learner UI)

| Staff capability | Effect on learner UI |
|---|---|
| Ultimate-badge visibility toggle | Shows or hides the 4 ultimate badges (and awards retroactively). |
| Quiz pass threshold setting | Default **0.70**; changes pass/fail everywhere. |
| Content review queue `/admin/content-review` (FLAG) | Words, senses, translations, contrasts and bank questions go draft > approved > published (or rejected). **Staff can set draft/approved/rejected; only admins can publish.** Learners only see published. Contrasts cannot be rejected, and only have draft and approved. |
| Words import | Admin tier; non-admin imports are forced to draft. |
| Payment claims, access requests, onboarding reset | Change a learner's access state; reset forces re-onboarding. |
| Cohort creation (admin) | Source of invite codes. |
| Push broadcast | API only. |
| Missing | No staff screen for short definitions, contrasts, syllabus membership, tone tags, Word Hunt rounds or Last Word content (CLI only). |

---

## 2. User journeys

Notation: **[D]** = decision point; **(!)** = state the UI must handle. Colour roles per section 3.

### 2.1 First visit to signup
1. Land on `/lexicore` from a social link (often Facebook/Instagram in-app browser). (!) in-app browser: handoff to the external browser carries state in a URL param.
2. **Thesis** screen (value claim). Continue.
3. **Build your card**: pick definition style, example, synonyms, tone, contrast on a demo word. Choices persist (localStorage `lexicore.onboarding.v1`).
4. **Diagnostic**: 30 s base swipe positive/negative on adaptive-tier words; extended to 60 s until 5 wrong. (!) endpoint rate limit (60/h/IP): show a retry.
5. **Verdict** screen reading the result.
6. **[D] Sign in**: Google (Gmail only today) / email code (FLAG) / Apple (FLAG).
   - (!) non-Gmail Google account refused today; say so plainly.
   - (!) email code: states in 1.8.
7. Post-signup **repair study** of missed words (short flashcard pass), then a **repair quiz** generated during study.
8. **Exam setup** (FLAG multi-exam): choose exam(s) > pick the **primary** > target score > exam date (skippable?) > words per day. Today: exam date, words per day, syllabus selection (max 10).
9. Land on Home with the activation welcome.
- Idempotent completion: re-entering onboarding does not duplicate.
- Drop-off is tracked per stage; do not add steps without a reason.

### 2.2 First study session
1. Home primary action = start/resume the next theme (Study = ivory action).
2. **[D]** Pick a theme (or resume card, or letter).
3. Flashcards: flip > rate got it / unsure / missed it. Each rating gives instant points; session resumes if abandoned.
4. After the last card: session-complete bonus (+10, first time) and a prompt to take the theme quiz.
5. **[D]** Quiz now or later. Config sheet (count, timer); quiz is prefetched.
6. Quiz > summary (pass at 70%: +25) > possible first badges (`first_step`, `quiz_starter`).
7. Daily login (+5) and the first streak day are awarded on the first action, with the daily note dossier on first open of the day.
- (!) free cap: 20 ratings/day, 2 quizzes/day; show remaining count before the user hits it.

### 2.3 Daily return loop
1. Open app; daily-login call fires: +5 points, streak updates, daily "L" dossier may show (10 s, dismissible).
2. Home leads with **the next action** (due reviews count, resume point, or deadline pace). No stat dashboard first.
3. **[D]** Do Review (due words) / continue theme / play a game.
4. Streak and points update; a streak increase celebrates once per device.
5. Close: nothing nags. Reminder (Android 19:30 local) next day if streak at risk.
- (!) First open after a gap: no shame copy; show a gentle "welcome back" and the shortest path to 5 words.
- (!) Missed day: streak reset to 1 happens silently with a neutral message.

### 2.4 Review due words
1. Entry: Home "Due" action or Study > Review tab.
2. Queue shows up to 30 due words (50 in the Study tab list), plus a **weak words** drill.
3. Per card: recall, flip, rate (got it / unsure / missed it). Learning-step words (FLAG) re-appear within the session after 10 min / 4 h.
4. Not-yet-due word: rating allowed but **0 points**; say so.
5. **[D]** Finish queue > optional review quiz.
6. Empty state: "Nothing due. Next review in <time>" with an alternative action (study new, play).
- (!) Offline: queue is local (FLAG); ratings stay queued.

### 2.5 Practice builder and Exam Mode
1. Practice tab: **[D]** By Unit (tri-state unit/theme selection) or By Letter, plus briefing cards and syllabus/exam filter.
2. Configure: question count 10/15/20; timer on/off and 15/30/45/60 s.
3. Quiz generated (priority-weighted toward weak words) > runner > summary > +10 completion points (no pass bonus on practice).
4. **Exam Mode card**: locked or unlocked.
   - Locked: show progress to the unlock (>=70% of core themes fully reviewed for the chosen exam; today Advanced level, 70% of themes complete) and what the gate measures.
   - Unlocked: choose count 10/15/20 > no hints > exam-flavoured items (types per exam) > summary.
5. (!) Exam types in timed mode: no auto-submit.
6. (!) Exam with no content (IELTS/TOEFL): explain, offer an alternative.

### 2.6 Quiz (timed and untimed, pass/fail)
1. Start from theme quiz (10 Qs fixed), practice, review quiz or Exam Mode.
2. Config sheet (skip for theme quiz if default is remembered). Loading screen with word hints while the quiz is generated (prefetch may already be done).
3. Per question: answer (choice, typed, multi-blank, pick-2) > feedback > explanation > next.
   - Timed: countdown per question; at 0 auto-submit for standard types (counts wrong). Amber for low time (colour never the only signal).
   - Untimed: no pressure UI.
4. Summary:
   - Score ring, **pass at >=70%** (admin-set; default 0.70), per-question explanations (expandable).
   - Points: pass +25 (study) / non-pass +10 / practice +10 / unit complete +50 once.
   - Fail is a neutral, diagnostic framing ("words to revisit") with a one-tap re-study of the missed words, never shame.
5. Badges triggered by the quiz queue after the summary (e.g. `perfectionist` at 100%).
- (!) Generation failure: template fallback; if everything fails, a recoverable error with retry.
- (!) 402 limit reached: go to 2.8.
- (!) A "quiz in a row" chip appears at streaks of correct answers (UI-only).

### 2.7 Each game
**Word Hunt**
1. Games hub > Word Hunt (today's round, or "archive").
2. Type a guess word > write a sentence using it > submit.
3. Sentence rejected: shown the reason; **guess not consumed**; revise (or change guess).
4. Sentence accepted: guess is judged (relation feedback); wrong guesses unlock the next clue.
5. Win or 6 wrong: reveal and score; share; link to the word's flashcard.
6. **[D]** Catch up on a past day (quarter points).
- (!) AI down: "can't judge right now", nothing consumed.
- (!) No puzzle today (content ends 2027-01-01).

**Word Charge**
1. Hub > Word Charge > start (30 s, 3 lives).
2. Swipe each word left/right (or arrow keys) for positive/negative. Tap Help for the definition (wrong after help costs a life).
3. Streak counter, +3 at every 5th. Round ends on time or 3 lives lost.
4. Result: score, words you got wrong (link to study), best run.
- (!) Pauses when the tab is hidden. (!) Reduced motion: swipe alternatives as buttons.

**Last Word**
1. Hub > Last Word (tutorial first time).
2. Beats reveal one at a time; choose a word; optionally take hints (x0.75).
3. After each decision: outcome (best / defensible / incorrect), short then deep feedback, contrast rule.
4. Continue as an endless stream; progress saves every 12 rounds; daily cap 520 points (then "daily points done; keep practising for mastery only").
5. (!) Revision rounds and missed-pair returns are part of the stream.
6. (!) Reaction under 700 ms scores 0; do not reward button mashing.

### 2.8 Hitting the free limit and upgrading
1. Trigger points: 21st flashcard rating of the day, 3rd quiz of the day (402 `LEXICORE_LIMIT`), or tapping Offline.
2. Message: what you did, what is capped (20 ratings / 2 quizzes), when it resets (user's local midnight), what unlimited gives. Free study continues in unaffected modes (Review of due words? **Review ratings also count toward the 20**; confirm with engineering before promising). Crimson is the upgrade colour.
3. **[D]** Not now (return to a still-useful action) / See plans.
4. Plans page (**needs building**): 90-day exam pass vs annual, price in the user's currency, which exam the pass covers (scoped or all), payment methods by region.
5. Checkout at the provider (provider by country) > return to `/vocab/upgrade` > success: "Unlimited until <date>", offline unlocked.
6. Failure states: payment pending, amount mismatch (nothing granted), provider not configured (404 > hide plan), webhook delay.
7. Today: **upgrades are closed** (expired window); route to a "coming soon / waitlist" state, not a dead bKash form.
- Never gate: the daily-login streak, viewing words, reading explanations.

### 2.9 Choosing or switching an exam
1. First time: onboarding step (2.1 step 8). Later: Profile > Exams or an exam selector on Home.
2. List of active exams with word count, progress, and whether content is ready (IELTS/TOEFL empty).
3. **[D]** Follow additional exam / change primary / unfollow.
4. Set target score and exam date per exam; words per day.
5. Primary exam changes Home, Study tree, Practice pool, Exam Mode and leaderboard default; confirm what changes.
6. (!) Cohort-locked: disabled with the reason ("Set by <cohort>").
7. (!) Switching with an unfinished session: resume stays tied to its exam.
8. (!) Exam with no content: honest state and a "notify me" option.

### 2.10 Joining a cohort with an invite code
1. Entry: Profile > Join a class or a link with the code pre-filled.
2. Type code (`XXXX-XXXX-XXXX`; case-insensitive, hyphens optional is unconfirmed).
3. Confirm screen: cohort name, teacher, exam it locks you to, what access you receive.
4. **[D]** Join / cancel (the lock is irreversible by the learner).
5. Success: primary exam set and locked; unlimited access via the cohort entitlement; land on Home for that exam.
6. Errors: invalid, expired, seats full, already joined, rate-limited.
- Teacher side: open `/org/cohorts/[id]` (404 for non-members).

### 2.11 Studying offline, then syncing
1. Online, paid: Offline hub > choose exam > **Download** (progress, size, version).
2. Later, no network: connection state shows offline; Home/Study route to Offline hub for downloaded exams; unreachable features are marked (quizzes, games need network).
3. Flashcard/Review ratings queue locally; queue count visible.
4. Back online: sync starts automatically (or manual "Sync now"); show applied, skipped, rejected (with reasons: too old, superseded, locked).
5. Reminder: points and badges are not awarded for offline study.
- (!) Bundle out of date: prompt to refresh. (!) Paid lapsed while offline: study works, sync may be limited (unspecified, confirm).
- (!) Hub not visited online first: not available offline.

### 2.12 Earning a badge or streak milestone
1. Trigger fires after the action completes (end of quiz summary, flashcard session, game).
2. If several, they **queue** and appear one at a time.
3. Celebration: badge art, name, how earned, and the next related badge; dismiss or view in Profile.
4. Streak milestones (3, 7, 14, 90 days) = badge plus streak chip update.
5. Rewards are earned by demonstrated retention (design principle); no loot boxes, no fake scarcity.
6. Hidden (ultimate) badges stay hidden until admin enables.
- (!) Do not interrupt a quiz mid-question; show after the summary. (!) Reduced motion: still, accessible announcement (live region).

### 2.13 Deadline passed
- Today: past-deadline banner; interval cap becomes 180 days; Deadline File card stops being meaningful.
- Multi-exam: per-exam date in the past: same behaviour for that exam.
1. Banner on Home: "Your <exam> date has passed" (neutral).
2. **[D]** Set a new date / keep studying without a date / follow another exam.
3. LexiWrap or exam-day recap is the natural moment for a retrospective (currently expired).
- Never lock content after a deadline.

---

## 3. Business rules the UI must respect

### 3.1 Numbers

| Rule | Value | Notes |
|---|---|---|
| Free flashcard ratings | **20 per day** | Counts ratings, not distinct cards |
| Free quizzes | **2 per day** | 402 `LEXICORE_LIMIT` at the limit |
| Usage day boundary | **user's time zone** | NULL or invalid zone = Asia/Dhaka (UTC+6); DST-safe; the capture endpoint stores zone, nickname, country |
| Streak day boundary | **user's time zone** (flag-on); Dhaka otherwise | Any study action counts; missed day resets to 1 |
| Daily login award | +5, first action of the day | Triggers the daily note |
| Pass threshold | **70%** | Admin setting `quiz_pass_threshold`; exam default pass mark 70 |
| Exam Mode unlock | **70%** | Today: of all themes complete (Advanced level). Multi-exam: of the exam's core themes with every word reviewed |
| Student level | beginner <40%, intermediate <70%, advanced >=70% | Of themes completed |
| Typed-answer tolerance | Lower-cased and trimmed; **1 typo allowed for words of 6+ letters** | Choice-mode `collocation_cloze` and `word_form` are exact |
| SRS ratings | got it / unsure / missed it | Section 1.1 |
| Review limits | 30 words per review session; lists up to 50 | |
| Weekly leaderboard reset | **Sunday 00:00 Bangladesh time** (Sat 18:00 UTC) | Same instant for everyone; Hall of Fame stores top 3; 0-point weeks skipped |
| Weekly email | Sunday 06:00 UTC | |
| Quiz abuse caps | 10/h, 20/day, 100/7 days (IBA 60/200/700) | Different message from the upgrade |
| Word Hunt | 6 guesses; 1 round/day; catch-up = 1/4 points | |
| Word Charge | 30 s, 3 lives | |
| Last Word cap | 520 points/day; 100 decisions/session | |
| Offline sync | 200 events/request; events older than 7 days rejected; no points | Paid only |
| Invite codes | 12 chars; 10 redemptions/h per user | |
| Email OTP | 10 min; 5 attempts; 5 requests/h per email | |
| Nicknames | 3-20 chars, unique ignoring case | Public name = nickname else "First L." |
| Payment screenshots | purged after 30 days | Opt-in flag |
| Syllabus selection | up to 10 | |
| Daily cap messaging | quotas reset at local midnight | The legacy quiz-cap text says "6 AM" (UTC rollover), which conflicts; show the actual reset time |

### 3.2 Colour roles (hard rule) [DEC "B0"]
- **Ivory** = study action (Start review, Continue, Study CTA). A client note said "Start review shouldn't be intimidating red."
- **Crimson** = **play and upgrade only** (games, upgrade CTA). Never for study, errors-as-shame, or decoration.
- **Gold** = **rewards only** (points gained, badges, celebrations). Never for generic emphasis.
- Feedback colours are muted earth; low-time timers are amber; focus rings are neutral. Mastery colours are quietened. No state is conveyed by colour alone.
- Picks: N1 warm ink neutrals, A1 crimson accent, F1 muted earth feedback, Btn-5 button system. [DEC]

### 3.3 Content and display rules
- Only **published** words and **approved** senses/translations show. [ENG §3.2]
- Contrasts ("don't confuse it with") are all AI-drafted; no read site filters on status, so drafts display today. Decide whether the UI should mark or hide them. [SWEEP §1.5]
- Words lacking an alt definition or contrast are dropped from some lists (inner joins on the landing demo and profile search). UI should never assume every field exists.
- Answers are never sent to the client before submit; the UI only renders what it is given.
- Points shown on screen are what the server returns, never client estimates.
- Leaderboards expose a public name only (see 1.6); do not show an email or full name.
- Persona/IP: the daily note character is a third-party IP risk; avoid structural dependence.
- Copy that is hard-coded to "800 words" / "IBA, BUP, FBS" must come from the exam record.

### 3.4 Anti-farming (explains behaviours that may look odd)
Server-only point computation; due-date gate on reviews (0 points); offline sync awards no points; Last Word daily cap and 700 ms floor; rate limits; exposure bonus capped.

---

## 4. Content model a screen can draw on

### 4.1 Word record
| Field | Notes |
|---|---|
| word, part of speech (required), definition, example sentence | Core |
| synonyms, antonyms | JSON lists |
| **alternate (short) definition** | Plain-language, avg 4.2 words ("cheerfully confident of success"); 805 words; learner toggles `standard` or `alt` |
| **general connotation** | Alt-definition companion note |
| **tone** (`connotation`) | positive / negative / inapplicable / none; 358 neg, 237 pos, 210 inapplicable of 805 |
| **contrast** | One look-alike word, gloss, type: paronym, overlapping, misuse; 888 rows, all draft |
| difficulty | `difficulty_base` effectively unused (most = 3); empirical tiers 1-5 exist for 563 words |
| theme, unit | WordSmart structure |
| review status | draft / approved / published / rejected |

### 4.2 Enrichment fields (FLAG; data on `FlashcardWord.enrichment`, a card-back block is built) [ENG §3.2]
| Field | Notes |
|---|---|
| IPA UK, IPA US | text |
| Audio UK, Audio US | URLs; **no audio player UI yet** |
| CEFR level | A2, B1, B2, C1, C2 |
| Register | academic, formal, neutral, informal |
| Word family | e.g. noun "analysis", verb "analyse" |
| Collocations | list of strings; also the source for local `collocation_cloze` |
| **Secondary senses** | sense order >=2 only (primary sense is the word's own definition): part of speech, definition, optional short definition, example. GRE tests second meanings |
| **L1 gloss** | per language code (bn, hi, ne, ur, vi, ...): short gloss plus optional usage note; all returned as a map, UI picks language |
| Source list | provenance/licence (e.g. WORDSMART, NAWL, ORIGINAL) |
| Exam frequency rank | per exam theme-word, 1 = most common |
| Not present | images, mnemonics, etymology, translations beyond L1 gloss |

Any field can be absent: every enrichment element needs a graceful "not available" state.

### 4.3 Tree
- Exam > Unit (tier core / advanced) > Theme > Word, with optional frequency rank and legacy back-pointers.
- Legacy: WordSmart Unit > Theme > Word (a word has exactly one). Syllabus (many-to-many) is the older grouping that seeds exams.
- Letters are a second, parallel index (A-Z, Latin only).
- Briefing lists (Repeat Offenders, Deadline File) are generated lists across the tree.
- Word counts: about 1,008 (805 WordSmart plus 203 SAT/GRE); IELTS/TOEFL empty. Exact count unconfirmed.

### 4.4 Question objects
- Common: type, stem, options or typed field, correct answer (server-side), explanation, source (bank, live AI, or mixed).
- Exam variants add: multi-blank list, pick-N, passage, root word.

---

## 5. Personas and contexts

### P1. Bangladeshi admission candidate (primary, launched Nov 2026) [BRIEF]
- Targets IBA DU, BUP, DU FBS. Often a coaching-centre student (cohort access). 17-19 years old.
- **Cheap Android phone**, intermittent mobile data, maybe the APK or PWA; arrives from Facebook, Instagram or WhatsApp links (in-app browser handoff).
- Pays BDT, mostly mobile wallets (bKash, SSLCommerz). Currency: BDT 499 per 90 days is the planned price.
- Has a fixed exam date; wants pace to deadline; needs short sessions around school, travel and tutoring.
- Tolerates English UI; would benefit from Bangla L1 gloss.
- Uses the Dhaka-time defaults.

### P2. Global IELTS or GRE learner (target)
- IELTS: South Asia, Africa, SE Asia; cheap phones; needs collocations, word forms, topic vocab, UK audio, CEFR/band cues.
- GRE: more affluent, laptop plus phone, wants second senses, sentence equivalence, text completion; pays USD.
- Own time zone; anywhere between UTC-8 and UTC+9; pays via Stripe, Razorpay, Paystack; needs email or Apple sign-in; may want to follow two exams (GRE and IELTS).
- Needs nickname privacy on leaderboards.

### P3. Coaching-centre teacher or admin
- Creates cohorts (admin) and shares invite codes; checks who is studying; wants to know progress per learner and per exam.
- Uses a phone or laptop; wants low effort. Cannot see anything for others' cohorts. Dashboard spec is thin.

### Usage contexts
| Context | Implication |
|---|---|
| **Short sessions** (2-5 min) | Home leads with one next action; quick entry to Review; sessions resumable; no long setup before study |
| **Commute / transit** | One hand, thumb reach, intermittent signal; bottom navigation; swipe or tap; audio optional (sound defaults muted or off? unconfirmed) |
| **Offline** | Paid offline hub; rating-only; clear queue and "no points offline" messaging |
| **Evening wind-down** | Dark theme default; reminder at 19:30 local (Android) |
| **Exam countdown** | Pace, Deadline File, Exam Mode, per-exam progress |
| **Classroom** | Cohort membership, locked exam |
| **Shared device** | Sign-out, no leaked names; nicknames |
| **In-app browser (Facebook)** | Cannot rely on third-party cookies; handoff step needed |

---

## 6. Hard constraints

### Performance (low-end Android, WebView)
- Target phones: Android minSdk 24, low RAM, Chrome/WebView. A strict motion and performance budget already exists (PERF.md, animation stall guard). Do not add runtime 3D beyond the 2-3 moments allowed [DEC "3D direction"]: assets ship as pre-rendered images by default; runtime 3D only lazy-loaded behind a device check with a still fallback.
- Loading must be perceptible and non-blocking: skeleton per route, quiz prefetch, word hints during quiz generation.
- Cached reads: word bank 1 h, study/home 120-300 s; screens must tolerate slightly stale data.
- Bundles for offline are gzipped JSON; keep download size visible.

### Motion
- **Transform and opacity only.** No animating layout, blur, or filters. Respect reduced motion fully (`useReducedMotion`; stills plus a live-region announcement).
- Approved direction "rise and settle": press < answer < points < streak/combo < celebrate (≤900 ms); **loops are cut**. [DEC "C, step 3", "C picks"]
- Picked: C1b physical press, C4b digit roll for points, C11a full badge celebration, Game C2 quiz in-a-row chip, Game C1, Game C3.
- No motion on high-frequency keyboard actions.

### Accessibility
- **WCAG 2.2 AA** for core journeys. 44 px minimum touch targets. Color-independent states (right/wrong, locked/unlocked, due, timer). Screen readers (live regions for points, badge, timer), keyboard navigation (Word Charge arrows, Last Word), zoom and Larger Text, reduced motion, user-controlled sound and haptics.
- Type floor 11 px, 8 type tokens, serif for words (Cormorant Garamond), Sora for UI. [DEC B-T1]
- Swipe interactions (Word Charge, diagnostic) need button alternatives.
- Timers: provide a way to extend or turn off (WCAG 2.2.1); today timed mode is optional.
- Offline queue and sync errors need text, not only icons.

### Brand anti-references [PRODUCT.md]
- **No Duolingo mascot imitation**; no mascot-led pressure; no large virtual economy.
- **No shame streaks**, no fake urgency, no guilt copy, no countdown manipulation.
- **No casino-like rewards**: no loot boxes, slot-machine reveals, variable-ratio gifts, or scarcity timers.
- Not a generic analytics dashboard made of repeated cards.
- No decorative luxury that slows study.
- Delight marks real progress; mistakes are diagnostic and emotionally safe; rewards follow demonstrated retention, not empty activity.
- Voice: scholarly, warm, quietly playful.

### Themes
- **Dark-first**, with a full light theme (stored in `lx-theme`); both must hold the colour roles and contrast. Dark base is warm ink. Badge and 3D art are designed per asset and checked at phone size on both themes.
- Assets: Brass & ink (AD1) medallions; obsidian for the 4 ultimates; locked = matte graphite.

### Platform and technical limits
- One codebase, no iOS app; Android is a remote shell; Background Sync not on iOS.
- English-only UI (no i18n layer yet); L1 gloss is content, not UI language.
- No Last Word, Word Hunt or Word Charge on exam-neutral content for IELTS yet.
- Time zone is per user; leaderboard reset is still Bangladesh time.

---

## 7. Gaps and decisions the IA must surface (not resolve)

| # | Item | Why it matters |
|---|---|---|
| 1 | No upgrade page for the new payment backend | Needed before any revenue; today upgrades are closed |
| 2 | Teacher dashboard contents undefined | The route exists with member data; its UI needs a spec |
| 3 | Offline hub covers ratings only | Quizzes and games are blocked offline; the IA must say so |
| 4 | Exam types are not served by the live generator | New question UIs exist but appear only after the question bank is filled |
| 5 | IELTS and TOEFL are empty | Empty-state design for exam choice |
| 6 | Badges 7, 9, 14, 16, 18 and the "800" copy are WordSmart-bound | Need per-exam versions or generic rewording |
| 7 | Leaderboard reset time vs user zone | Hard-coded Bangladesh time; an honest label is needed |
| 8 | Streak freeze/repair not built | Recommendation only; must not shame |
| 9 | No learner UI for confusion pairs ("words you mix up") | Strong feature idea, invisible today |
| 10 | Free-limit rules for Review (counts against 20 ratings) | Confirm before copy is written |
| 11 | Weekly email numbers are wrong | Do not design around its rank until fixed |
| 12 | Word Hunt content ends 1 Jan 2027 | Need a defined "no puzzle" state |
| 13 | Client-to-confirm items | Prices, provider per region, data retention window, offline paid-only gating, mix of exam-type slots, point values for exam types |
| 14 | Persona name risk | "L" naming is a brand decision; keep it replaceable |
| 15 | LexiWrap | Expired; hard-coded dates; plan as recurring |
| 16 | Some flagged UIs untested in a browser | Built and type-checked only; not exercised on real devices [PROG] |
